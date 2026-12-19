"""Melatih dan membandingkan model buatan sendiri (scikit-learn) untuk intent atau sentimen.

Jalankan dari akar repositori:
    python -m training.train --task intent
    python -m training.train --task sentiment

Alur: pembagian data berstrata per kelompok template (mencegah kebocoran) ->
validasi silang untuk memilih model dan hyperparameter -> uji akhir pada data uji
yang tidak dipakai untuk memilih apa pun.
"""
import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.naive_bayes import ComplementNB
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.svm import LinearSVC

from app.preprocess import normalize_text

TASKS = {
    "intent": {"csv": "data/intent.csv", "label": "intent"},
    "sentiment": {"csv": "data/sentiment.csv", "label": "sentiment"},
}
SEED = 42

# (nama, pembuat model, grid hyperparameter, konfigurasi bawaan sebagai pembanding)
FAMILIES = {
    "logreg": (
        lambda **p: LogisticRegression(max_iter=2000, class_weight="balanced", **p),
        [{"C": c} for c in (1, 10, 100)],
        {"C": 1},
    ),
    "linear_svc": (
        lambda **p: LinearSVC(class_weight="balanced", **p),
        [{"C": c} for c in (0.1, 0.5, 1, 2)],
        {"C": 1},
    ),
    "complement_nb": (
        lambda **p: ComplementNB(**p),
        [{"alpha": a} for a in (0.01, 0.1, 0.5, 1)],
        {"alpha": 1},
    ),
}


def build_pipeline(make, params):
    features = FeatureUnion(
        [
            ("word", TfidfVectorizer(preprocessor=normalize_text, ngram_range=(1, 2), sublinear_tf=True)),
            ("char", TfidfVectorizer(preprocessor=normalize_text, analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)),
        ]
    )
    return Pipeline([("tfidf", features), ("clf", make(**params))])


def cv_macro_f1(make, params, X, y, groups):
    cv = StratifiedGroupKFold(n_splits=4, shuffle=True, random_state=SEED)
    scores = []
    for tr, va in cv.split(X, y, groups):
        pipe = build_pipeline(make, params).fit(X.iloc[tr], y.iloc[tr])
        scores.append(f1_score(y.iloc[va], pipe.predict(X.iloc[va]), average="macro"))
    return float(np.mean(scores)), float(np.std(scores))


def main(task: str):
    cfg = TASKS[task]
    df = pd.read_csv(cfg["csv"])
    X, y, groups = df["text"], df[cfg["label"]], df["template_id"]

    counts = y.value_counts().to_dict()
    print("Jumlah per kelas:", counts)

    # 1 fold berstrata-per-kelompok dijadikan data uji (~20%)
    outer = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=SEED)
    dev_idx, test_idx = next(outer.split(X, y, groups))
    Xd, yd, gd = X.iloc[dev_idx].reset_index(drop=True), y.iloc[dev_idx].reset_index(drop=True), groups.iloc[dev_idx].reset_index(drop=True)
    Xt, yt = X.iloc[test_idx], y.iloc[test_idx]
    assert set(groups.iloc[dev_idx]).isdisjoint(set(groups.iloc[test_idx])), "kebocoran template"
    print(f"Data pengembangan: {len(Xd)} baris | Data uji: {len(Xt)} baris | kelas di uji: {yt.value_counts().to_dict()}")

    results, best_per_family = [], {}
    for name, (make, grid, default) in FAMILIES.items():
        default_cv, _ = cv_macro_f1(make, default, Xd, yd, gd)
        best = None
        for params in grid:
            mean, std = cv_macro_f1(make, params, Xd, yd, gd)
            if best is None or mean > best["cv_macro_f1"]:
                best = {"model": name, "params": params, "cv_macro_f1": mean, "cv_std": std, "default_cv_macro_f1": default_cv}
        best_per_family[name] = best
        print(f"{name}: terbaik {best['params']} CV macro-F1={best['cv_macro_f1']:.3f} (bawaan {default_cv:.3f})")

    # Evaluasi pada data uji: tiap keluarga dilatih ulang pada seluruh data pengembangan
    labels = sorted(y.unique())
    for name, b in best_per_family.items():
        make = FAMILIES[name][0]
        pipe = build_pipeline(make, b["params"]).fit(Xd, yd)
        b["test_macro_f1"] = float(f1_score(yt, pipe.predict(Xt), average="macro"))
        b["pipe"] = pipe
        results.append({k: v for k, v in b.items() if k != "pipe"})

    # Pemilihan model hanya berdasarkan CV (bukan data uji)
    chosen_name = max(best_per_family, key=lambda n: best_per_family[n]["cv_macro_f1"])
    chosen = best_per_family[chosen_name]
    pipe = chosen["pipe"]
    pred = pipe.predict(Xt)
    report = classification_report(yt, pred, labels=labels, output_dict=True, zero_division=0)
    cm = confusion_matrix(yt, pred, labels=labels).tolist()

    version = f"{task}-{chosen_name}-v1"
    Path("models").mkdir(exist_ok=True)
    final = build_pipeline(FAMILIES[chosen_name][0], chosen["params"]).fit(X, y)  # latih ulang pada semua data untuk layanan
    joblib.dump({"pipeline": final, "labels": labels, "version": version}, f"models/{task}.joblib")

    metrics = {
        "task": task, "version": version, "seed": SEED,
        "class_counts": counts, "n_dev": len(Xd), "n_test": len(Xt),
        "comparison": results, "chosen": chosen_name, "chosen_params": chosen["params"],
        "test_macro_f1": chosen["test_macro_f1"], "test_report": report, "labels": labels, "confusion_matrix": cm,
        "note": "Data dummy buatan tim; angka bukan performa pada customer nyata.",
    }
    Path(f"models/{task}_metrics.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False), encoding="utf-8")

    # Laporan markdown untuk README
    lines = [f"# Hasil model {task}", "",
             f"Seed {SEED}. Data pengembangan {len(Xd)} baris, data uji {len(Xt)} baris (pembagian per template_id, tanpa kebocoran).",
             f"Jumlah per kelas (seluruh data): {counts}", "",
             "| Model | Hyperparameter terbaik | CV macro-F1 (bawaan) | CV macro-F1 (setelah penyetelan) | Macro-F1 data uji |", "| --- | --- | --- | --- | --- |"]
    for r in results:
        lines.append(f"| {r['model']} | {r['params']} | {r['default_cv_macro_f1']:.3f} | {r['cv_macro_f1']:.3f} (std {r['cv_std']:.3f}) | {r['test_macro_f1']:.3f} |")
    lines += ["", f"Model dipilih: **{chosen_name}** {chosen['params']}, dipilih berdasarkan CV macro-F1 (bukan data uji).", "",
              "Laporan per kelas pada data uji:", "", "| Kelas | Precision | Recall | F1 | Support |", "| --- | --- | --- | --- | --- |"]
    for lab in labels:
        r = report[lab]
        lines.append(f"| {lab} | {r['precision']:.2f} | {r['recall']:.2f} | {r['f1-score']:.2f} | {int(r['support'])} |")
    lines += ["", "Catatan: dataset kecil, dummy, dan dibuat dari template; skor tinggi belum berarti model sama baik pada kalimat customer nyata."]
    Path("docs").mkdir(exist_ok=True)
    Path(f"docs/hasil-model-{task}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\nDipilih: {chosen_name} {chosen['params']} | macro-F1 uji = {chosen['test_macro_f1']:.3f}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--task", choices=TASKS, required=True)
    main(ap.parse_args().task)
