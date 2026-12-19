"""Endpoint hasil Data Science untuk halaman owner (DS-9). Dipanggil lewat back-end Express."""
import hmac
from functools import lru_cache
from typing import List, Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from ds import core, forecast
from .config import settings

def _auth(x_api_key: str = Header(default="")):
    if settings.service_api_key and not hmac.compare_digest(x_api_key, settings.service_api_key):
        raise HTTPException(status_code=401, detail="API key layanan AI tidak valid")

router = APIRouter(prefix="/ds", tags=["data science"], dependencies=[Depends(_auth)])

@lru_cache(maxsize=1)
def _df(): return core.load_default()
@lru_cache(maxsize=1)
def _fc(): return forecast.run(_df())

@router.get("/summary", summary="KPI dasbor + filter hari/meja/jam")
def summary(hari: Optional[List[str]] = Query(None), meja: Optional[List[int]] = Query(None),
            jam_min: int = Query(10, ge=0, le=23), jam_max: int = Query(23, ge=0, le=23)):
    bad = [h for h in (hari or []) if h not in core.HARI]
    if bad: raise HTTPException(422, f"Nama hari tidak valid: {', '.join(bad)}")
    k = core.kpis(core.apply_filters(_df(), hari, meja, jam_min, jam_max))
    return {"kpis": k, "message": None if k else "Tidak ada data untuk filter ini.", "sumber_data": "SIMULASI (dummy)"}

@router.get("/forecast", summary="Prediksi keramaian per jam 7 hari ke depan")
def get_forecast():
    try: return _fc()
    except core.DataError as e: raise HTTPException(503, str(e))

@router.get("/weekly-metrics", summary="Angka 7 hari terakhir; kirim apa adanya ke POST /weekly-summary")
def weekly_metrics():
    return core.weekly_metrics(_df(), core.load_feedback())

@router.get("/quiet-hours", summary="Jam sepi hasil prediksi; kirim ke POST /promo-caption")
def quiet_hours():
    return {"quiet_hours": get_forecast()["slot_sepi"]}
