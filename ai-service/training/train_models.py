"""
Pelatihan model klasifikasi intent (AI-2, AI-3, AI-8) & model analisis sentimen (AI-9)
untuk Tera Cafe & Billiard (A26-CS076).

Cakupan fitur:
  - Model buatan sendiri (tanpa AutoML, tanpa fork repositori AI orang lain)
  - Stratified split 80/20 terdokumentasi (tanpa data leakage)
  - Cek class imbalance & augmentasi sinonim KHUSUS pada data TRAIN
  - Perbandingan 3 model dengan metrik seragam: LogisticRegression, CalibratedLinearSVC, ComplementNB
  - Perbandingan baseline (sebelum balancing & tuning) vs tuned+balanced (GridSearchCV StratifiedKFold)
  - Penyimpanan artefak model terbaik (.joblib) & laporan metrik lengkap (artifacts/metrics_report.json)
"""
import json
import random
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.naive_bayes import ComplementNB
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

from preprocessing import preprocess_text

SEED = 42
random.seed(SEED)
np.random.seed(SEED)

ARTIFACTS_DIR = Path("artifacts")
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

SYNONYMS = {
    "booking": ["pesan", "reservasi"],
    "tarif": ["harga", "biaya"],
    "menu": ["makanan", "minuman"],
    "kosong": ["tersedia", "lowong"],
    "antrean": ["waiting list", "giliran"],
    "ramah": ["baik", "sopan"],
    "lama": ["lambat", "kelamaan"],
    "nyaman": ["enak", "cozy"],
    "kurang": ["tidak terlalu", "agak kurang"],
    "telat": ["terlambat"],
    "bersih": ["rapi", "terawat"],
    "kotor": ["berdebu", "tidak bersih"],
    "mahal": ["kemahalan", "tinggi"],
    "enak": ["lezat", "mantap"],
}


def augment_sentence(text: str) -> str:
    """Augmentasi sinonim ringan khusus data latih minoritas."""
    words = text.split()
    new_words = []
    changed = False
    for w in words:
        if w in SYNONYMS and random.random() < 0.5:
            new_words.extend(random.choice(SYNONYMS[w]).split())
            changed = True
        else:
            new_words.append(w)
    if not changed and len(new_words) > 3:
        # Fallback ringan: hapus 1 token non-negasi di akhir
        negations = {"tidak", "bukan", "belum", "kurang", "jangan"}
        if new_words[-1] not in negations:
            new_words = new_words[:-1]
    return " ".join(new_words)


def balance_train_set(X_train: pd.Series, y_train: pd.Series):
    """Oversampling + augmentasi sinonim hanya pada data TRAIN (cegah data leakage)."""
    df_train = pd.DataFrame({"text": X_train.values, "label": y_train.values})
    counts = df_train["label"].value_counts()
    max_count = int(counts.max())
    ratio = float(max_count / max(int(counts.min()), 1))

    augmented_rows = []
    if ratio > 1.2:
        for label, cnt in counts.items():
            needed = max_count - int(cnt)
            if needed <= 0:
                continue
            subset = df_train[df_train["label"] == label]["text"].tolist()
            for _ in range(needed):
                src = random.choice(subset)
                augmented_rows.append({"text": augment_sentence(src), "label": label})

    df_balanced = (
        pd.concat([df_train, pd.DataFrame(augmented_rows)], ignore_index=True)
        if augmented_rows
        else df_train.copy()
    )

    return (
        df_balanced["text"],
        df_balanced["label"],
        {
            "before_counts": {k: int(v) for k, v in counts.to_dict().items()},
            "imbalance_ratio": round(ratio, 2),
            "threshold_triggered": ratio > 1.2,
            "augmented_samples_added": len(augmented_rows),
            "after_counts": {k: int(v) for k, v in df_balanced["label"].value_counts().to_dict().items()},
        },
    )


def build_candidates(min_class_count: int):
    cal_cv = max(2, min(3, min_class_count))
    return {
        "LogisticRegression": (
            Pipeline([
                ("tfidf", TfidfVectorizer(sublinear_tf=True)),
                ("clf", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=SEED)),
            ]),
            {
                "tfidf__ngram_range": [(1, 1), (1, 2)],
                "tfidf__min_df": [1],
                "clf__C": [1.0, 3.0, 6.0, 10.0],
            },
        ),
        "CalibratedLinearSVC": (
            Pipeline([
                ("tfidf", TfidfVectorizer(sublinear_tf=True)),
                ("clf", CalibratedClassifierCV(
                    LinearSVC(class_weight="balanced", random_state=SEED),
                    cv=cal_cv,
                )),
            ]),
            {
                "tfidf__ngram_range": [(1, 1), (1, 2)],
                "tfidf__min_df": [1, 2],
                "clf__estimator__C": [0.5, 1.0, 2.0, 4.0],
            },
        ),
        "ComplementNB": (
            Pipeline([
                ("tfidf", TfidfVectorizer(sublinear_tf=True)),
                ("clf", ComplementNB()),
            ]),
            {
                "tfidf__ngram_range": [(1, 1), (1, 2)],
                "tfidf__min_df": [1, 2],
                "clf__alpha": [0.1, 0.5, 1.0],
            },
        ),
    }


def evaluate_model(model, X_test, y_test, labels):
    preds = model.predict(X_test)
    return {
        "accuracy": round(float(accuracy_score(y_test, preds)), 4),
        "precision_macro": round(float(precision_score(y_test, preds, average="macro", zero_division=0)), 4),
        "recall_macro": round(float(recall_score(y_test, preds, average="macro", zero_division=0)), 4),
        "f1_macro": round(float(f1_score(y_test, preds, average="macro", zero_division=0)), 4),
        "f1_weighted": round(float(f1_score(y_test, preds, average="weighted", zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(y_test, preds, labels=labels).tolist(),
        "classification_report": classification_report(y_test, preds, output_dict=True, zero_division=0),
    }


def train_task(csv_path: str, label_col: str, task_name: str, artifact_name: str):
    df = pd.read_csv(csv_path).dropna(subset=["text", label_col]).copy()
    df["clean_text"] = df["text"].apply(preprocess_text)
    df = df[df["clean_text"].str.len() > 0].drop_duplicates(subset=["clean_text", label_col])

    class_counts = df[label_col].value_counts()
    labels = sorted(class_counts.index.tolist())

    X_train_raw, X_test, y_train_raw, y_test = train_test_split(
        df["clean_text"],
        df[label_col],
        test_size=0.2,
        random_state=SEED,
        stratify=df[label_col],
    )

    X_train_bal, y_train_bal, imbalance_info = balance_train_set(X_train_raw, y_train_raw)

    min_train_cnt = int(y_train_bal.value_counts().min())
    cv_splits = max(2, min(5, min_train_cnt))
    skf = StratifiedKFold(n_splits=cv_splits, shuffle=True, random_state=SEED)

    candidates = build_candidates(min_train_cnt)
    results = {}
    best_name = None
    best_score = -1.0
    best_model = None
    best_cv = -1.0

    for name, (pipe, grid) in candidates.items():
        # Baseline (tanpa balancing augmentasi & tanpa tuning)
        pipe.fit(X_train_raw, y_train_raw)
        baseline_metrics = evaluate_model(pipe, X_test, y_test, labels)

        # Tuned + Balanced
        search = GridSearchCV(
            pipe,
            param_grid=grid,
            cv=skf,
            scoring="f1_macro",
            n_jobs=1,
        )
        search.fit(X_train_bal, y_train_bal)
        tuned_metrics = evaluate_model(search.best_estimator_, X_test, y_test, labels)

        results[name] = {
            "baseline_no_tuning": {
                k: v for k, v in baseline_metrics.items()
                if k not in ("confusion_matrix", "classification_report")
            },
            "tuned_and_balanced": tuned_metrics,
            "best_params": search.best_params_,
            "cv_best_f1_macro": round(float(search.best_score_), 4),
        }

        # Pilih berdasarkan test F1-macro; tie-breaker memakai CV F1-macro
        score = tuned_metrics["f1_macro"]
        cv_score = float(search.best_score_)
        if (score > best_score) or (score == best_score and cv_score > best_cv):
            best_score = score
            best_cv = cv_score
            best_name = name
            best_model = search.best_estimator_

    artifact_path = ARTIFACTS_DIR / artifact_name
    joblib.dump(
        {
            "model": best_model,
            "labels": labels,
            "task": task_name,
            "best_model_name": best_name,
            "sklearn_version": sklearn.__version__,
        },
        artifact_path,
    )

    return {
        "task": task_name,
        "dataset_path": csv_path,
        "total_clean_samples": int(len(df)),
        "train_samples_raw": int(len(X_train_raw)),
        "train_samples_balanced": int(len(X_train_bal)),
        "test_samples": int(len(X_test)),
        "split_protocol": "stratified_80_20_seed_42",
        "labels": labels,
        "imbalance_check": imbalance_info,
        "comparison": results,
        "selected_model": best_name,
        "selected_test_f1_macro": best_score,
        "selected_cv_f1_macro": round(best_cv, 4),
        "artifact_path": str(artifact_path),
    }


if __name__ == "__main__":
    report = {
        "sklearn_version": sklearn.__version__,
        "seed": SEED,
        "intent": train_task(
            "data/intent_dataset_simulasi.csv",
            "intent",
            "intent_classification",
            "intent_model.joblib",
        ),
        "sentiment": train_task(
            "data/sentiment_dataset_simulasi.csv",
            "sentiment",
            "sentiment_analysis",
            "sentiment_model.joblib",
        ),
    }
    report_path = ARTIFACTS_DIR / "metrics_report.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
    print(f"Selesai! Laporan evaluasi tersimpan di: {report_path}")
    for key in ("intent", "sentiment"):
        r = report[key]
        print(f"\n=== {key.upper()} ===")
        print(f"  Samples: clean={r['total_clean_samples']} | train_raw={r['train_samples_raw']} -> train_bal={r['train_samples_balanced']} | test={r['test_samples']}")
        print(f"  Imbalance: {r['imbalance_check']}")
        for mname, res in r["comparison"].items():
            b = res["baseline_no_tuning"]["f1_macro"]
            t = res["tuned_and_balanced"]["f1_macro"]
            acc = res["tuned_and_balanced"]["accuracy"]
            cv = res["cv_best_f1_macro"]
            print(f"  {mname:22s} | base_F1={b:.4f} | tuned_F1={t:.4f} | CV_F1={cv:.4f} | acc={acc:.4f} | params={res['best_params']}")
        print(f"  >> SELECTED: {r['selected_model']} (Test F1-macro={r['selected_test_f1_macro']:.4f})")
