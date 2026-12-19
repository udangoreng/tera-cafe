from typing import Annotated, Literal, Optional

from pydantic import BaseModel, Field, StringConstraints

Intent = Literal["tanya_info", "booking", "feedback_keluhan", "sapaan", "di_luar_konteks"]
Sentiment = Literal["positif", "negatif"]
RoutedTo = Literal["answer", "booking", "owner", "greeting", "refusal"]
AnswerSource = Literal["generated", "retrieved", "template"]

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class TextRequest(BaseModel):
    text: Text = Field(..., examples=["Ada menu yang tidak pedas?"])


class IntentResponse(BaseModel):
    intent: Intent
    confidence: float = Field(..., ge=0, le=1)
    model_version: str


class SentimentResponse(BaseModel):
    sentiment: Sentiment
    confidence: float = Field(..., ge=0, le=1)
    model_version: str


class AskRequest(BaseModel):
    text: Text
    session_id: Optional[str] = Field(default=None, max_length=64)


class AskResponse(BaseModel):
    intent: Intent
    routed_to: RoutedTo
    answer: str
    sources: list[str] = []
    answer_source: AnswerSource
    model_version: str


class ErrorDetail(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    error: ErrorDetail
