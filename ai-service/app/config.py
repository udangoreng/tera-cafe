import os

MODEL_VERSION = "stub-0.1"  # ganti dengan versi model terlatih pada minggu 2


def get_service_key() -> str:
    """Kunci layanan dibaca saat dipanggil agar mudah diatur saat pengujian."""
    return os.getenv("AI_SERVICE_KEY", "")
