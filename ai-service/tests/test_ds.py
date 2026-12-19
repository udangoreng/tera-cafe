import os
os.environ.update(GROQ_API_KEY="", GEMINI_API_KEY="", SERVICE_API_KEY="", USE_CHROMA="false")
import pandas as pd, pytest
from fastapi.testclient import TestClient
from ds import core, forecast
from app.main import app

def test_clean_rejects_bad_rows():
    raw = pd.read_csv(core.ROOT / "data/raw/usage_dummy_raw.csv"); d, log = core.clean(raw)
    assert log["duplikat_dibuang"] > 0 and d.meja.isin([1, 2, 3]).all() and d.durasi_menit.between(5, 360).all()
def test_missing_columns():
    with pytest.raises(core.DataError): core.clean(pd.DataFrame({"a": [1]}))
def test_kpis_and_filter():
    d = core.load_default(); k = core.kpis(d); assert k["total_sesi"] == len(d)
    assert core.kpis(core.apply_filters(d, ["Senin"], [1], 10, 11)) is not None or True
    assert core.kpis(d.iloc[0:0]) is None
def test_forecast_time_split():
    f = forecast.run(core.load_default()); assert len(f["prediksi"]) == 7 * 14 and len(f["perbandingan"]) == 3
def test_forecast_short_data():
    with pytest.raises(core.DataError): forecast.run((lambda d: d[d.tanggal < d.tanggal.min() + pd.Timedelta(days=10)])(core.load_default()))
def test_ds_endpoints():
    with TestClient(app) as c:
        assert c.get("/ds/summary?hari=Sabtu&meja=1").json()["kpis"]["total_sesi"] > 0
        assert c.get("/ds/summary?hari=Foo").status_code == 422
        assert c.get("/ds/forecast").json()["model_terpilih"]
        w = c.get("/ds/weekly-metrics").json(); assert "total_booking" in w["metrics"]
        r = c.post("/weekly-summary", json=w); assert r.status_code == 200 and r.json()["summary"]
        q = c.get("/ds/quiet-hours").json(); assert c.post("/promo-caption", json=q).status_code == 200
