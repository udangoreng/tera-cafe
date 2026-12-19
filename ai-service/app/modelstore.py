"""Memuat model yang dilatih tim (models/*.joblib). Jika belum ada, layanan memakai stub."""
from functools import lru_cache
from pathlib import Path
from typing import Optional

import joblib
import numpy as np

MODEL_DIR = Path(__file__).resolve().parent.parent / "models"


@lru_cache(maxsize=None)
def load(task: str) -> Optional[dict]:
    path = MODEL_DIR / f"{task}.joblib"
    return joblib.load(path) if path.exists() else None


def _confidence(pipe, text: str) -> tuple[str, float]:
    clf = pipe.named_steps["clf"]
    if hasattr(clf, "predict_proba"):
        proba = pipe.predict_proba([text])[0]
        i = int(np.argmax(proba))
        return str(clf.classes_[i]), float(proba[i])
    scores = pipe.decision_function([text])
    scores = np.atleast_2d(scores)[0]
    if scores.shape[0] == 1:  # biner: ubah skor tunggal menjadi dua kelas
        scores = np.array([-scores[0], scores[0]])
    exp = np.exp(scores - scores.max())
    proba = exp / exp.sum()
    i = int(np.argmax(proba))
    return str(clf.classes_[i]), float(proba[i])


def predict(task: str, text: str) -> Optional[tuple[str, float, str]]:
    """Mengembalikan (label, confidence, versi_model) atau None bila model belum ada."""
    bundle = load(task)
    if bundle is None:
        return None
    label, conf = _confidence(bundle["pipeline"], text)
    return label, conf, bundle["version"]
