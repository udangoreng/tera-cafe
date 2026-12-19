from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

class TextIn(BaseModel):
    text: str = Field(..., min_length=1, max_length=500, description="Teks pesan/feedback")

class IntentOut(BaseModel):
    intent: str
    confidence: float
    probabilities: Dict[str, float]

class SentimentOut(BaseModel):
    sentiment: str
    confidence: float

class Turn(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., max_length=500)

class ChatIn(BaseModel):
    message: str = Field(..., min_length=1, max_length=500)
    history: List[Turn] = Field(default_factory=list, max_length=8)

class ChatOut(BaseModel):
    reply: str
    intent: str
    confidence: float
    action: str  # none | booking | forward_owner | refused | package
    sentiment: Optional[str] = None
    sources: List[str] = []
    used_llm: bool
    fallback: bool

class PackageIn(BaseModel):
    people: int = Field(..., ge=1, le=20)
    budget: int = Field(..., ge=1000, le=10_000_000, description="Rupiah")
    hours: float = Field(1.0, gt=0, le=6)
    period: str = Field("malam", pattern="^(siang|malam)$")

class WeeklyIn(BaseModel):
    week_label: str = Field(..., max_length=60)
    metrics: Optional[Dict[str, Any]] = Field(None, description="Angka dari dasbor: total_booking, hari_ramai, jam_ramai, jam_sepi, meja_terbanyak, rata_durasi_menit, persen_terlambat, sentimen_positif, sentimen_negatif")

class PromoIn(BaseModel):
    quiet_hours: List[str] = Field(..., min_length=1, max_length=6, description='contoh: ["Selasa 14.00-17.00"]')
    platform: str = Field("Instagram", pattern="^(Instagram|Threads)$")
