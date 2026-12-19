"""Melatih model intent & sentimen BUATAN SENDIRI (scikit-learn, tanpa AutoML/model siap pakai).
Jalankan dari root: python -m training.train"""
import json, random
from pathlib import Path
import joblib, pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, f1_score
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.svm import LinearSVC
from app.nlp import preprocess

ROOT = Path(__file__).resolve().parent.parent
random.seed(42)

def feats():
    return FeatureUnion([
        ("word", TfidfVectorizer(preprocessor=preprocess, ngram_range=(1, 2), sublinear_tf=True)),
        ("char", TfidfVectorizer(preprocessor=preprocess, analyzer="char_wb", ngram_range=(2, 4), sublinear_tf=True)),
    ])

def candidates(balanced):
    cw = "balanced" if balanced else None
    return {
        "MultinomialNB": (Pipeline([("f", feats()), ("c", MultinomialNB())]), {"c__alpha": [0.1, 0.5, 1.0]}),
        "LogisticRegression": (Pipeline([("f", feats()), ("c", LogisticRegression(max_iter=2000, class_weight=cw))]), {"c__C": [1, 5, 20]}),
        "LinearSVC_calibrated": (Pipeline([("f", feats()), ("c", CalibratedClassifierCV(LinearSVC(class_weight=cw), cv=3))]), {"c__estimator__C": [0.5, 1, 5]}),
    }

def augment(df, seed=42):
    """Augmentasi sederhana: hapus 1 kata acak pada kelas minoritas sampai mendekati kelas terbesar."""
    rnd = random.Random(seed); counts = df.label.value_counts(); top = counts.max(); extra = []
    for lab, n in counts.items():
        pool = df[df.label == lab].text.tolist()
        for _ in range(int((top - n) * 0.7)):
            w = rnd.choice(pool).split()
            if len(w) > 2: w.pop(rnd.randrange(len(w)))
            extra.append((" ".join(w), lab))
    return pd.concat([df, pd.DataFrame(extra, columns=["text", "label"])], ignore_index=True)

def run(name, csv_path, holdout_path, balanced_aware):
    df = pd.read_csv(csv_path).drop_duplicates("text")
    hold = pd.read_csv(holdout_path)
    tr, te = train_test_split(df, test_size=0.2, stratify=df.label, random_state=42)
    dist = df.label.value_counts().to_dict()
    report = {"task": name, "class_distribution": dist, "variants": {}}
    best = None
    for variant in (["baseline (tanpa penanganan imbalance)", "class_weight + augmentasi"] if balanced_aware else ["standar"]):
        use = variant != "baseline (tanpa penanganan imbalance)"
        trn = augment(tr) if (use and balanced_aware) else tr
        rows = []
        for mname, (pipe, grid) in candidates(use and balanced_aware).items():
            gs = GridSearchCV(pipe, grid, cv=3, scoring="f1_macro", n_jobs=-1).fit(trn.text, trn.label)
            f1_te = f1_score(te.label, gs.predict(te.text), average="macro")
            f1_ho = f1_score(hold.label, gs.predict(hold.text), average="macro")
            rows.append({"model": mname, "best_params": gs.best_params_, "cv_f1_macro": round(gs.best_score_, 4),
                         "test_f1_macro": round(f1_te, 4), "holdout_f1_macro": round(f1_ho, 4)})
            if use or not balanced_aware:
                if best is None or (gs.best_score_, f1_ho) > (best[0], best[1]):
                    best = (gs.best_score_, f1_ho, mname, gs.best_estimator_)
        report["variants"][variant] = rows
    name_b, model = best[2], best[3]
    report["selected_model"] = name_b
    report["selected_reason"] = "CV F1-macro tertinggi (tie-break: F1 holdout tulisan tangan)"
    report["holdout_classification_report"] = classification_report(hold.label, model.predict(hold.text), output_dict=True, zero_division=0)
    joblib.dump(model, ROOT / "models" / f"{name}.joblib")
    return report

if __name__ == "__main__":
    d = ROOT / "data"
    out = {"intent": run("intent", d / "intent.csv", d / "eval" / "intent_holdout.csv", True),
           "sentiment": run("sentiment", d / "sentiment.csv", d / "eval" / "sentiment_holdout.csv", False)}
    (ROOT / "models" / "metrics.json").write_text(json.dumps(out, indent=2, ensure_ascii=False))
    md = ["# Laporan Model (dihasilkan otomatis oleh training/train.py)\n",
          "> Catatan: data latih = dataset DUMMY berbasis template, sehingga skor test split cenderung tinggi (template bocor lintas split). "
          "Gunakan kolom **holdout** (kalimat tulisan tangan) sebagai gambaran yang lebih realistis.\n"]
    for task, r in out.items():
        md.append(f"\n## {task}\nDistribusi kelas: `{r['class_distribution']}`\n")
        for v, rows in r["variants"].items():
            md.append(f"\n**{v}**\n\n| Model | CV F1 | Test F1 | Holdout F1 |\n|---|---|---|---|")
            md += [f"| {x['model']} | {x['cv_f1_macro']} | {x['test_f1_macro']} | {x['holdout_f1_macro']} |" for x in rows]
        md.append(f"\nModel terpilih: **{r['selected_model']}** ({r['selected_reason']})")
    (ROOT / "docs" / "model_report.md").write_text("\n".join(md))
    print("\n".join(md))
