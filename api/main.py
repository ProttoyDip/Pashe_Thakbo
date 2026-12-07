"""Pashe Thakbo API gateway (port 8080). The frontend talks only to this; it calls the ml service internally.

MOCK=1: every endpoint returns fixed data (no model, no LLM, no DB), so the frontend can be built against the contract.
Request bodies and message text are never logged.
"""
import json
import os
from typing import Annotated, Literal, Optional, Union

import httpx
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from api import mock

AbuseCode = Literal["sextortion", "leaked_image", "deepfake", "fake_profile", "hacked", "stalking", "threats", "doxxing"]
Label = Literal["sextortion", "leaked_image", "deepfake", "fake_profile", "hacked", "stalking", "threats", "doxxing",
                "unclear"]
Audience = Literal["victim", "family"]
AgeBand = Literal["adult", "under18"]


def is_mock():
    return os.environ.get("MOCK", "0") == "1"


ML_URL = os.environ.get("ML_URL", "http://ml:8000")
ORIGINS = [o.strip() for o in os.environ.get("FRONTEND_ORIGINS", "http://localhost:3000").split(",") if o.strip()]


# ---- schemas ----
class Source(BaseModel):
    title: str
    publisher: Optional[str] = None
    url: Optional[str] = None
    last_checked: Optional[str] = None


class Step(BaseModel):
    id: str
    step_order: int
    text_en: str
    text_bn: str
    source: Optional[Source] = None


class Law(BaseModel):
    id: str
    law_name: str
    section: Optional[str] = None
    summary_en: Optional[str] = None
    summary_bn: Optional[str] = None
    max_penalty: Optional[str] = None
    source: Optional[Source] = None


class Service(BaseModel):
    id: str
    name_en: str
    name_bn: Optional[str] = None
    contact: Optional[str] = None
    best_for: Optional[str] = None
    age_band: Optional[str] = None
    hours: Optional[str] = None
    source: Optional[Source] = None


class Card(BaseModel):
    code: AbuseCode
    name_en: str
    name_bn: str
    card_order: int


class ClassifyIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class LabelP(BaseModel):
    label: Label
    p: float


class ClassifyOut(BaseModel):
    label: Label
    confidence: float
    action: Literal["confirm_with_user", "ask_or_show_cards"]
    top3: list[LabelP]


class PlanIn(BaseModel):
    abuse_code: AbuseCode
    audience: Audience
    age_band: AgeBand


class PlanOut(BaseModel):
    abuse_code: AbuseCode
    steps: list[Step]
    laws: list[Law]
    services: list[Service]
    sources: list[Source]


class ChatIn(BaseModel):
    session_id: str = Field(min_length=8, max_length=64)
    path: Audience
    age_band: AgeBand
    gender: Optional[str] = None
    abuse_code: Optional[AbuseCode] = None
    message: str = Field(min_length=1, max_length=2000)


class DangerEvent(BaseModel):
    """Show full screen with a quick-exit button, before anything else."""
    type: Literal["danger"] = "danger"
    message_en: str
    message_bn: str
    services: list[Service]


class TokenEvent(BaseModel):
    type: Literal["token"] = "token"
    text: str


class ToolCallEvent(BaseModel):
    type: Literal["tool_call"] = "tool_call"
    name: str
    args: dict


class SourceEvent(BaseModel):
    type: Literal["source"] = "source"
    source: Source


class DoneEvent(BaseModel):
    type: Literal["done"] = "done"
    session_id: str
    disclaimer: Optional[str] = None  # set once per session


ChatEvent = Annotated[Union[DangerEvent, TokenEvent, ToolCallEvent, SourceEvent, DoneEvent], Field(discriminator="type")]
EVENT_MODELS = (DangerEvent, TokenEvent, ToolCallEvent, SourceEvent, DoneEvent)


class ComplaintFacts(BaseModel):
    what_happened: str = Field(min_length=1, max_length=2000)
    when: Optional[str] = None
    platform: Optional[str] = None
    account_or_link: Optional[str] = None
    evidence_kept: list[str] = []


class ComplaintIn(BaseModel):
    abuse_code: AbuseCode
    facts: ComplaintFacts


class ComplaintOut(BaseModel):
    draft_bn: str
    draft_en: str
    send_to: Service
    note: str


class Health(BaseModel):
    status: Literal["ok", "degraded"]
    mock: bool
    ml_up: bool
    model: Optional[str] = None
    llm_mode: Literal["mock", "llm", "template"]
    library: dict[str, int]


# ---- app ----
app = FastAPI(title="Pashe Thakbo API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET", "POST", "DELETE"],
                   allow_headers=["Content-Type"])


def not_ready():
    raise HTTPException(503, "not implemented yet outside mock mode; run with MOCK=1")


@app.get("/api/health", response_model=Health)
def health():
    if is_mock():
        return mock.HEALTH
    try:
        h = httpx.get(f"{ML_URL}/health", timeout=3).json()
        up, model = h.get("status") == "ok", h.get("model")
    except httpx.HTTPError:
        up, model = False, None
    return {"status": "ok" if up else "degraded", "mock": False, "ml_up": up, "model": model,
            "llm_mode": "template", "library": {}}


def top3(scores: dict) -> list[dict]:
    return [{"label": k, "p": round(v, 4)} for k, v in sorted(scores.items(), key=lambda kv: -kv[1])[:3]]


@app.post("/api/classify", response_model=ClassifyOut)
def classify(body: ClassifyIn):
    if is_mock():
        return mock.classify(body.text)
    try:
        r = httpx.post(f"{ML_URL}/classify", json={"text": body.text}, timeout=10)
        r.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(503, "classifier unavailable") from None
    m = r.json()
    return {"label": m["label"], "confidence": m["confidence"], "action": m["action"], "top3": top3(m["scores"])}


@app.post("/api/plan", response_model=PlanOut)
def plan(body: PlanIn):
    return mock.plan(body.abuse_code, body.audience, body.age_band) if is_mock() else not_ready()


@app.get("/api/cards", response_model=list[Card])
def cards():
    return mock.CARDS if is_mock() else not_ready()


def sse(events):
    for e in events:
        yield f"data: {json.dumps(e, ensure_ascii=False)}\n\n"


@app.post("/api/chat", response_class=StreamingResponse, responses={200: {
    "description": "Server-sent events. Each `data:` line is one ChatEvent as JSON; the stream ends with `done`.",
    "content": {"text/event-stream": {"schema": {"$ref": "#/components/schemas/ChatEvent"}}}}})
def chat(body: ChatIn):
    if not is_mock():
        not_ready()
    return StreamingResponse(sse(mock.chat(body.session_id, body.message, body.age_band)),
                             media_type="text/event-stream", headers={"Cache-Control": "no-cache"})


@app.post("/api/complaint/draft", response_model=ComplaintOut)
def complaint_draft(body: ComplaintIn):
    return mock.complaint(body.abuse_code, body.facts.model_dump()) if is_mock() else not_ready()


@app.delete("/api/session/{session_id}", status_code=204)
def delete_session(session_id: str):
    mock.forget(session_id)  # sessions live in memory only
    return Response(status_code=204)


def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(title=app.title, version=app.version, routes=app.routes)
    comps = schema.setdefault("components", {}).setdefault("schemas", {})
    for m in EVENT_MODELS:
        js = m.model_json_schema(ref_template="#/components/schemas/{model}")
        comps.update(js.pop("$defs", {}))
        comps[m.__name__] = js
    comps["ChatEvent"] = {"oneOf": [{"$ref": f"#/components/schemas/{m.__name__}"} for m in EVENT_MODELS],
                          "discriminator": {"propertyName": "type", "mapping": {
                              m.model_fields["type"].default: f"#/components/schemas/{m.__name__}" for m in EVENT_MODELS}}}
    app.openapi_schema = schema
    return schema


app.openapi = custom_openapi
