"""Pashe Thakbo API gateway (port 8080). The frontend talks only to this; it calls the ml service internally.

Shapes follow the frontend (camelCase, Bi = {bn, en}, source = {authority, url}, checkedOn, status).
MOCK=1: no model, LLM or network: keyword classifier, library from db/seed/*.json, template agent.
Request bodies and message text are never logged.
"""
import json
import os
import threading
from typing import Annotated, Literal, Optional

import httpx
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, Path, Query, Request, Response, UploadFile
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from fastapi.responses import JSONResponse, StreamingResponse
from starlette.formparsers import MultiPartParser
from pydantic import BaseModel, ConfigDict, Field, field_validator

from api import agent, coach, limits, llm, mock, modes, safety, voice
from api import library as L

AbuseCode = Literal["sextortion", "leaked_image", "deepfake", "fake_profile", "hacked", "stalking", "threats", "doxxing"]
Label = Literal["sextortion", "leaked_image", "deepfake", "fake_profile", "hacked", "stalking", "threats", "doxxing",
                "unclear"]
AgeBand = Literal["adult", "under18"]
Who = Literal["self", "other"]
Status = Literal["verified", "general", "under_review", "outdated", "missing_source"]
SID = r"^[0-9a-f]{32}$"  # server-issued session id: 128 random bits as hex
ToolId = Literal["evidence", "takedown", "complaint", "help", "library", "family", "casefile"]


def is_mock():
    return os.environ.get("MOCK", "0") == "1"


ML_URL = os.environ.get("ML_URL", "http://ml:8000")
ORIGINS = [o.strip() for o in os.environ.get("FRONTEND_ORIGINS", "http://localhost:3000").split(",") if o.strip()]


# ---- schemas (frontend lib/legal/types.ts and lib/chat types) ----
class Bi(BaseModel):
    bn: str
    en: str


class SourceRef(BaseModel):
    authority: str
    url: str


class LinkRef(BaseModel):
    authority: str
    url: Optional[str] = Field(None, description="null: the link is not yet verified; say so, show no link")


class Verified(BaseModel):
    status: Status
    source: Optional[SourceRef] = None
    checkedOn: Optional[str] = None
    reviewedBy: Optional[str] = None
    reviewStatus: Optional[Literal["needs_human_review", "approved", "rejected"]] = Field(
        None, description="Library v2: needs_human_review = show 'confirm with a lawyer / not yet verified'. "
                          "null on rows from before library v2.")


class Quote(BaseModel):
    bn: Optional[str] = None
    en: Optional[str] = None


class Step(Verified):
    id: str
    order: int
    text: Bi


class Law(Verified):
    id: str
    name: str
    section: Optional[str] = None
    summary: Bi
    maxPenalty: Optional[str] = Field(None, description="Copied from the official text (its language), or null")
    abuseCode: Optional[AbuseCode] = Field(None, description="null for procedure and referral rows (every type)")
    kind: Literal["offence", "definition", "remedy", "procedure", "referral", "note"] = "offence"
    ageBand: Literal["any", "under18"] = "any"
    quote: Optional[Quote] = Field(None, description="Exact words of the law (<= 40 words, … where cut); bn or en")
    sourceUrl: Optional[str] = None


class LegalService(Verified):
    id: str
    name: Bi
    orgType: Optional[Bi] = None
    provides: Optional[Bi] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    email: Optional[str] = None
    hours: Optional[Bi] = None
    ageBand: Literal["any", "adult", "under18"] = "any"


class LegalEntry(Verified):
    id: str
    topicIds: list[str]
    categoryId: Optional[str] = None
    rightId: Optional[str] = None
    audience: Literal["all", "adult", "under18"]
    title: Bi
    claim: Bi
    appliesTo: Optional[Bi] = None
    steps: Optional[Bi] = None


class LegalDocument(Verified):
    id: str
    name: Bi
    docType: Bi
    categoryId: str
    note: Optional[Bi] = None


class FaqAnswer(Verified):
    id: str
    answer: Bi


class Card(BaseModel):
    code: AbuseCode
    name: Bi
    order: int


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
    abuseCode: AbuseCode
    who: Who = "self"
    age: AgeBand


class PlanOut(BaseModel):
    abuseCode: AbuseCode
    steps: list[Step]
    laws: list[Law]
    procedure: list[Law] = Field([], description="How to file: the same rows for every type (library v2)")
    services: list[LegalService]


QuestionId = Literal["safe", "deadline", "evidence", "type", "complaint", "casefile"]


class QuickReplyIn(BaseModel):
    """The quick-reply button she tapped (send its label as `message` too, for the history)."""
    question: QuestionId
    option: str = Field(pattern=r"^[a-z_]{1,32}$")


class ChatIn(BaseModel):
    # optional and loosely checked on purpose: a danger turn is answered with no session or a stale one
    sessionId: Optional[str] = Field(None, max_length=64, pattern=r"^[A-Za-z0-9-]+$",
                                     description="From POST /api/session; never made by the browser")
    who: Who = "self"
    age: AgeBand
    gender: Optional[Literal["woman", "man", "other"]] = None
    safety: Optional[Literal["safe", "unsure", "danger"]] = None
    abuseCode: Optional[AbuseCode] = None
    message: str = Field(min_length=1, max_length=2000)
    quickReply: Optional[QuickReplyIn] = None


class QuickOption(BaseModel):
    id: str
    label: Bi


class Question(BaseModel):
    """One protocol question: `text` is in her language (bn, Banglish or en); show `options` as buttons."""
    id: QuestionId
    text: str
    options: list[QuickOption]


class StoryIn(BaseModel):
    sessionId: Optional[str] = Field(None, max_length=64, pattern=r"^[A-Za-z0-9-]+$")
    who: Who = "self"
    ageBand: AgeBand
    text: Optional[str] = Field(None, min_length=1, max_length=2000)
    transcript: Optional[str] = Field(None, min_length=1, max_length=2000, description="From /api/voice/transcribe, after she edited it")


class StoryDanger(BaseModel):
    type: Literal["danger"] = "danger"
    kind: Literal["danger", "selfharm"]
    message: Bi
    services: list[LegalService]


class StoryOut(BaseModel):
    """`danger` set: show the crisis screen and nothing else. `action` "invite": no story yet (a greeting); show
    `reflection` above the open story box. Otherwise show `reflection` and `validation` as Bondhu bubbles, then
    `nextQuestion` with its options as buttons, and continue in /api/chat (send `quickReply`)."""
    label: Optional[Label] = None
    confidence: Optional[float] = None
    action: Optional[Literal["confirm_with_user", "ask_or_show_cards", "invite"]] = None
    top3: list[LabelP] = []
    reflection: Optional[str] = None
    validation: Optional[str] = None
    nextQuestion: Optional[Question] = None
    danger: Optional[StoryDanger] = None


class VoiceOut(BaseModel):
    """Show `transcript` in the text box for her to read and edit, then send it to /api/story as `transcript`.
    `danger` set: show the crisis screen at once, before the transcript."""
    transcript: str
    language: str = Field(description="Whisper's language code, e.g. bn or en ('banglish' in MOCK)")
    durationMs: int
    danger: Optional[StoryDanger] = None


class EvidenceItem(BaseModel):
    """Metadata of one piece of evidence. The file itself never leaves her phone: the app hashes it there."""
    kind: Literal["screenshot", "link", "message", "profile"]
    sha256: str = Field(pattern=r"^[0-9a-f]{64}$", description="SHA-256 of the file, computed on the phone")
    capturedAt: str = Field(max_length=40, pattern=r"^\d{4}-\d{2}-\d{2}T[0-9:.]+(Z|[+-]\d{2}:?\d{2})?$",
                            description="ISO 8601, from the phone's clock")
    capturedHow: Optional[Bi] = None
    platform: str = Field(min_length=1, max_length=40)
    url: Optional[str] = Field(None, max_length=500, pattern=r"^https?://\S+$")
    note: Optional[str] = Field(None, max_length=300, description="Her words: crisis-checked, returned, never stored")

    @field_validator("capturedAt")
    @classmethod
    def real_time(cls, v: str) -> str:
        modes.captured_utc(v)  # ValueError -> 422: the case file orders by this instant
        return v


class EvidenceIn(BaseModel):
    items: list[EvidenceItem] = Field(min_length=1, max_length=200)
    ageBand: AgeBand = "adult"


class EvidenceRow(BaseModel):
    n: int
    kind: str
    platform: str
    url: Optional[str] = None
    capturedAt: str
    capturedHow: Optional[Bi] = None
    sha256: str
    note: Optional[str] = None


class EvidenceLog(BaseModel):
    rows: list[EvidenceRow]
    logHash: str = Field(description="SHA-256 of the canonical JSON of rows: changes if any row or the order changes")


class LawQuote(BaseModel):
    section: str
    url: str
    text: str = Field(description="Exact words of the Evidence Act 1872 (official text); … marks a cut")


class EvidenceOut(BaseModel):
    """Show the log as a table with its logHash, then legalNote, the quotes (with the law card's source and date) and
    certificateGuide. Never present it as proof that is enough for court; legalNote says who decides that."""
    log: EvidenceLog
    legalNote: Bi
    certificateGuide: Bi
    quotes: list[LawQuote]
    law: Optional[Law] = Field(None, description="The library's Evidence Act s65A–65B row (source, checked date)")
    captureTips: list[Bi]
    reviewStatus: Literal["needs_human_review"] = "needs_human_review"
    danger: Optional[StoryDanger] = Field(None, description="Set when a note needs the crisis screen: show it first")


class SelfQuestion(BaseModel):
    id: str
    abuseCode: AbuseCode
    text: Bi


class SelfCheckOut(BaseModel):
    """Not a diagnosis. Show `message`, then offer the story box (`next: story`). `danger` set: crisis screen only,
    and every other field is null."""
    isLikelyAbuse: Optional[bool] = None
    types: Optional[list[AbuseCode]] = None
    message: Optional[Bi] = None
    next: Optional[Literal["story"]] = None
    danger: Optional[StoryDanger] = None


class DangerEvent(BaseModel):
    """Show the crisis screen (quick exit, numbers) and render nothing else from this turn."""
    type: Literal["danger"] = "danger"
    kind: Literal["danger", "selfharm"]
    message: Bi
    services: list[LegalService]


class TokenEvent(BaseModel):
    type: Literal["token"] = "token"
    text: str


class ToolCallEvent(BaseModel):
    type: Literal["tool_call"] = "tool_call"
    name: str
    args: dict
    tool: Optional[ToolId] = None


class SourceEvent(BaseModel):
    type: Literal["source"] = "source"
    source: SourceRef
    checkedOn: Optional[str] = None
    title: Bi


class QuickRepliesEvent(BaseModel):
    """Buttons for the question just asked in the tokens. Send the tapped one back as `quickReply`."""
    type: Literal["quick_replies"] = "quick_replies"
    question: QuestionId
    options: list[QuickOption]


class ErrorEvent(BaseModel):
    """The turn failed on the server. Show `message` (or the app's own fallback) and these emergency numbers;
    `done` follows."""
    type: Literal["error"] = "error"
    message: Bi
    services: list[LegalService]


class DoneEvent(BaseModel):
    type: Literal["done"] = "done"
    sessionId: Optional[str] = None
    disclaimer: Optional[Bi] = None  # set once per session


EVENT_MODELS = (DangerEvent, TokenEvent, ToolCallEvent, QuickRepliesEvent, SourceEvent, ErrorEvent, DoneEvent)  # ChatEvent in custom_openapi


# ---- case file ----
class CaseFacts(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    summary: Optional[str] = Field(None, max_length=2000, description="Her words: crisis-checked, used in the drafts, never stored")
    from_: Optional[str] = Field(None, alias="from", max_length=40)
    to: Optional[str] = Field(None, max_length=40)


class CaseBuildIn(BaseModel):
    sessionId: str = Field(pattern=SID)
    abuseCode: Optional[AbuseCode] = Field(None, description="Default: the type found in this session's story")
    evidence: list[EvidenceItem] = Field([], max_length=200, description="The same items sent to /api/evidence/record")
    facts: Optional[CaseFacts] = None
    ageBand: AgeBand = "adult"


class CaseQuestion(BaseModel):
    id: Literal["abuseCode", "facts"]
    text: Bi


class TimelineItem(BaseModel):
    when: str
    what: Bi


class ReportPackItem(BaseModel):
    platform: str
    formUrl: Optional[str] = Field(None, description="null: report inside the app (see `how`)")
    sourceUrl: Optional[str] = Field(None, description="The platform's own help page; null + under_review: not yet verified")
    checkedOn: Optional[str] = Field(None, description="null + status under_review: page not confirmed; say 'not yet verified'")
    status: Status
    how: Bi
    reportText: Bi = Field(description="For her to copy into the report; nothing is sent automatically")


class CaseDrafts(BaseModel):
    pcsw: Bi
    police: Bi


class CaseFile(BaseModel):
    abuseCode: AbuseCode
    timeline: list[TimelineItem]
    platforms: list[str]
    links: list[str]
    evidence: Optional[EvidenceLog] = None
    actionsDone: list[Bi]
    complaintDrafts: CaseDrafts
    reportPack: list[ReportPackItem]
    summary: Bi
    legalNote: Bi


class CaseBuildOut(BaseModel):
    """Either `questions` (ask them, then call again) or `caseFile`. `danger` set: crisis screen only."""
    questions: Optional[list[CaseQuestion]] = None
    caseFile: Optional[CaseFile] = None
    danger: Optional[StoryDanger] = None


class Escalate(BaseModel):
    to: Literal["pcsw", "tribunal", "legal_aid"]
    reason: Bi
    law: Optional[Law] = Field(None, description="The library row behind a legal claim (source, checked date)")


class CaseNextOut(BaseModel):
    nextStep: Bi
    escalate: Optional[Escalate] = None
    contacts: list[LegalService]


# ---- device / account safety ----
class SafetyStep(BaseModel):
    id: str
    text: Bi
    source: LinkRef
    status: Status
    checkedOn: Optional[str] = None


class SafetyFirst(BaseModel):
    text: Bi
    source: LinkRef
    checkedOn: Optional[str] = None


class DeviceSafetyOut(BaseModel):
    """Show `safetyFirst` before any step, then the steps with their source links, then the PCSW contact."""
    platform: Literal["android", "ios"]
    concern: Literal["hacked", "tracked"]
    safetyFirst: SafetyFirst
    steps: list[SafetyStep]
    contacts: list[LegalService]
    reviewStatus: Literal["needs_human_review"] = "needs_human_review"


# ---- parent practice coach ----
class CoachScenario(BaseModel):
    id: str
    abuseCode: AbuseCode
    title: Bi
    setup: Bi = Field(description="What happened, for the parent; never graphic")
    opener: Bi = Field(description="The teen's first line: show it as her bubble before the parent types")
    ageBand: AgeBand


class SayInstead(BaseModel):
    insteadOf: Bi
    say: Bi


class CoachLesson(BaseModel):
    id: str
    title: Bi
    points: list[Bi]
    pairs: list[SayInstead]
    contacts: list[LegalService] = Field([], description="selfharm_signs only: 999 and Kaan Pete Roi, from the library")
    reviewStatus: Literal["needs_human_review"] = "needs_human_review"


class CoachIn(BaseModel):
    scenarioId: Literal[coach.SCENARIO_IDS]
    turns: list[Annotated[str, Field(min_length=1, max_length=1000)]] = Field(
        min_length=1, max_length=6, description="Every parent message so far, oldest first; kept on the phone, never stored")
    finish: bool = Field(False, description="End now and get the summary (it also comes after 3 turns)")


class CoachTeenEvent(BaseModel):
    type: Literal["teen"] = "teen"
    mood: Literal["open", "wary", "withdrawn"]
    text: Bi


class CoachFeedbackEvent(BaseModel):
    """LIVES on the parent's last message: show `helped` in green, `mightHurt` + `trySaying` as gentle suggestions."""
    type: Literal["feedback"] = "feedback"
    lives: dict[Literal["listen", "inquire", "validate", "enhance", "support"], bool]
    harms: list[Literal["blame", "shame", "punish", "minimise", "delete", "confront"]]
    helped: list[Bi]
    mightHurt: list[Bi]
    trySaying: list[Bi]


class PlanStep(BaseModel):
    text: Bi
    status: Status
    source: Optional[SourceRef] = None
    checkedOn: Optional[str] = None
    reviewStatus: Optional[str] = None


class SafetyPlan(BaseModel):
    agreements: list[Bi]
    steps: list[PlanStep] = Field(description="Library steps for this type (family audience, under 18)")
    contacts: list[LegalService]


class CoachSummaryEvent(BaseModel):
    type: Literal["summary"] = "summary"
    turns: int
    lives: dict[str, int] = Field(description="How many turns used each LIVES skill")
    harms: list[str]
    wentWell: list[Bi]
    tryNext: list[Bi]
    beThere: Bi
    safetyPlan: SafetyPlan


COACH_EVENT_MODELS = (DangerEvent, CoachTeenEvent, CoachFeedbackEvent, CoachSummaryEvent, ErrorEvent, DoneEvent)


class DraftFacts(BaseModel):
    """Same fields as the frontend ComplaintDraft form; `from`/`to` are dates (ISO strings)."""
    model_config = ConfigDict(populate_by_name=True)
    summary: str = Field(min_length=1, max_length=2000)
    platform: Optional[str] = Field(None, max_length=200)
    from_: Optional[str] = Field(None, alias="from", max_length=40)
    to: Optional[str] = Field(None, max_length=40)
    evidence: Optional[str] = Field(None, max_length=1000)
    safety: Optional[str] = Field(None, max_length=500)
    service: Optional[str] = Field(None, max_length=200)


class ComplaintIn(BaseModel):
    abuseCode: AbuseCode
    facts: DraftFacts


class ComplaintOut(BaseModel):
    """`danger` set: show the crisis screen and nothing else (her words matched the crisis check)."""
    draft: Optional[Bi] = None
    sendTo: Optional[LegalService] = None
    note: Optional[Bi] = None
    danger: Optional[StoryDanger] = None


class SessionOut(BaseModel):
    sessionId: str = Field(pattern=SID)


class ApiErrorDetail(BaseModel):
    code: Literal["rate_limited", "session_unknown", "invalid_request", "too_large", "voice_unavailable", "not_ready"]
    message: Bi
    services: list[LegalService]  # emergency numbers, so a refusal never leaves someone without help


class ApiError(BaseModel):
    detail: ApiErrorDetail


class Health(BaseModel):
    status: Literal["ok", "degraded"]
    mock: bool
    mlUp: bool
    model: Optional[str] = None
    llmMode: Literal["mock", "llm", "template"]
    llmModels: list[str]
    library: dict[str, int]
    libraryOrigin: Literal["supabase", "seed"]
    gaps: list[str]
    commit: Optional[str] = Field(None, description="Git commit deploy_local started this API from (GIT_COMMIT); "
                                                    "null when started by hand or from an old image")


# ---- app ----
def _warm():
    lib()
    if not is_mock() and voice.provider() != "off":
        try:
            m = voice.model()
            import numpy as np  # installed with faster-whisper, so present whenever the model loaded
            segs, _ = m.transcribe(np.zeros(16000, "float32"), beam_size=1, vad_filter=False)
            list(segs)  # one decode of 1 s of silence: the first real clip is otherwise ~4 s slower
        except voice.Unavailable:
            pass  # no voice here: the app keeps the text box


@asynccontextmanager
async def lifespan(_app):
    # warm the library and Whisper in the background so the first visitor never waits on them (offline included)
    threading.Thread(target=_warm, daemon=True).start()
    yield
    L.HTTP.close()  # the pooled outbound client


app = FastAPI(title="Pashe Thakbo API", version="0.2.0", lifespan=lifespan)
# Starlette spools multipart file parts over 1 MB to a temp file; audio must stay in memory. With the body capped
# below, a part can never reach this size, so nothing is written to disk.
MultiPartParser.spool_max_size = voice.MAX_BYTES + 128 * 1024


JSON_MAX_BYTES = 1024 * 1024  # the largest real body (200 evidence items + a case summary) is ~350 KB


@app.middleware("http")
async def body_cap(request: Request, call_next):
    """Every POST to /api/* must send Content-Length within its cap, checked before Starlette reads the body
    (uvicorn/h11 enforces that the body matches Content-Length). Audio must never touch disk or be parsed past
    10 MB; a JSON body is at most JSON_MAX_BYTES, which bounds the crisis check on an invalid body."""
    if request.method == "POST" and request.url.path.startswith("/api/"):
        voice_path = request.url.path == "/api/voice/transcribe"
        cap = voice.MAX_BYTES + 64 * 1024 if voice_path else JSON_MAX_BYTES
        n = request.headers.get("content-length", "")
        if not n.isdigit() or int(n) > cap:
            return JSONResponse({"detail": refusal("too_large", VOICE_TOO_LARGE if voice_path else BODY_TOO_LARGE)},
                                status_code=413)
    return await call_next(request)


# ngrok-skip-browser-warning: the public (Vercel) page posts voice straight to the tunnel (docs/LOCAL_DEPLOY.md)
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET", "POST", "DELETE"],
                   allow_headers=["Content-Type", "ngrok-skip-browser-warning"])


def lib():
    return L.load(offline=is_mock())


@app.get("/api/health", response_model=Health)
def health():
    lb, up, model = lib(), False, "mock"
    if not is_mock():
        try:
            h = L.HTTP.get(f"{ML_URL}/health", timeout=3).json()
            up, model = h.get("status") == "ok", h.get("model")
        except (httpx.HTTPError, ValueError):
            model = None
    mode = "mock" if is_mock() else ("llm" if llm.enabled() else "template")
    return {"status": "ok" if is_mock() or up else "degraded", "mock": is_mock(), "mlUp": up, "model": model,
            "llmMode": mode, "llmModels": [m for _, _, m in llm.providers()] if mode == "llm" else [],
            "library": L.counts(lb), "libraryOrigin": lb["origin"], "gaps": L.GAPS,
            "commit": os.environ.get("GIT_COMMIT") or None}


def top3(scores: dict) -> list[dict]:
    return [{"label": k, "p": round(v, 4)} for k, v in sorted(scores.items(), key=lambda kv: -kv[1])[:3]]


def classify_raw(text: str) -> dict:
    if is_mock():
        return mock.classify(text)
    try:
        r = L.HTTP.post(f"{ML_URL}/classify", json={"text": text}, timeout=10)
        r.raise_for_status()
        m = r.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(503, "classifier unavailable") from None
    return {"label": m["label"], "confidence": m["confidence"], "action": m["action"], "top3": top3(m["scores"])}


def classify_code(text: str):
    """For the chat: an abuse code only when the classifier is confident, else None (the agent asks)."""
    try:
        r = classify_raw(text)
    except HTTPException:
        return None
    return r["label"] if r["action"] == "confirm_with_user" and r["label"] != "unclear" else None


SESSION_GONE = {"bn": "এই কথোপকথনটি আর নেই (৩০ মিনিট পর বা মুছে দিলে এটি মুছে যায়)। নতুন করে শুরু করুন।",
                "en": "This conversation has ended (it is wiped after 30 minutes or when you clear it). Please start again."}
INVALID = {"bn": "অনুরোধটি পড়া গেল না। আবার চেষ্টা করুন। জরুরি হলে নিচের নম্বরে ফোন করুন।",
           "en": "This request could not be read. Please try again. If it is urgent, call a number below."}
REFUSALS = {404: {"model": ApiError, "description": "Unknown, expired or missing session: POST /api/session, then retry"},
            429: {"model": ApiError, "description": "Rate limited",
                  "headers": {"Retry-After": {"description": "Seconds to wait", "schema": {"type": "integer"}}}}}


def refusal(code: str, message: dict, age: str = "adult") -> dict:
    """Every refusal carries the emergency numbers (1098 too for under-18s). It never fails itself."""
    try:
        services = agent.emergency(is_mock(), age)
    except Exception:  # noqa: BLE001 - a refusal must still go out
        services = []
    return {"code": code, "message": message, "services": services}


def rate_limit(kind: str, *keys: str, age: str = "adult") -> None:
    wait = limits.hit(kind, *keys)
    if wait:
        raise HTTPException(429, refusal("rate_limited", limits.MESSAGE, age), headers={"Retry-After": str(wait)})


SSE_PATHS = ("/api/chat", "/api/coach", "/api/bystander")


def _texts(x, out=None) -> list:
    """Every string in a JSON body, for the crisis check (bounded: body_cap admits at most JSON_MAX_BYTES)."""
    out = [] if out is None else out
    if isinstance(x, str):
        out.append(x)
    elif isinstance(x, dict):
        for v in x.values():
            _texts(v, out)
    elif isinstance(x, list):
        for v in x:
            _texts(v, out)
    return out


@app.exception_handler(RequestValidationError)
async def invalid_request(request: Request, exc: RequestValidationError):
    """A body that fails validation (too long, a bad field) on any route still gets the crisis check first, and the
    refusal carries the numbers and never echoes her words. SSE routes answer a crisis as a stream, others as JSON."""
    if not request.url.path.startswith("/api/"):
        return await request_validation_exception_handler(request, exc)
    body = exc.body if isinstance(exc.body, dict) else {}
    a = body.get("age") or body.get("ageBand")
    age = a if a in ("adult", "under18") else "adult"
    if isinstance(exc.body, (bytes, str)):  # malformed JSON or a wrong content type: check the raw text
        msg = exc.body.decode("utf-8", "ignore") if isinstance(exc.body, bytes) else exc.body
    else:
        msg = "\n".join(_texts(body))
    # the whole text, not a prefix: body_cap admits at most JSON_MAX_BYTES
    d = safety.danger(msg) or (("danger", False) if body.get("safety") == "danger" else None)
    if d:
        ev = agent.danger_events(d, age, None, is_mock(), count=False)
        if request.url.path in SSE_PATHS:
            return StreamingResponse(sse(ev), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})
        return JSONResponse({"danger": next(ev)})
    errors = [{"loc": list(e.get("loc", ())), "msg": e.get("msg", "")} for e in exc.errors()]  # never the input text
    return JSONResponse({"detail": {**refusal("invalid_request", INVALID, age), "errors": errors}}, status_code=422)


@app.post("/api/session", response_model=SessionOut, status_code=201, responses={429: REFUSALS[429]})
def create_session(request: Request):
    """A new server-issued session (memory only, 30 min TTL). The browser keeps it for the tab and never invents one."""
    rate_limit("session", limits.client_ip(request))
    return {"sessionId": agent.new_session()}


@app.post("/api/classify", response_model=ClassifyOut, responses={
    429: REFUSALS[429], 503: {"description": "Classifier unavailable: show the cards"}})
def classify(body: ClassifyIn, request: Request):
    rate_limit("classify", limits.client_ip(request))
    return classify_raw(body.text)


@app.get("/api/cards", response_model=list[Card])
def cards():
    return L.cards(lib())


@app.post("/api/plan", response_model=PlanOut)
def plan(body: PlanIn):
    L.bump("plan_shown")
    return L.plan(lib(), body.abuseCode, body.who, body.age)


@app.get("/api/legal/entries", response_model=list[LegalEntry])
def legal_entries():
    return L.entries(lib())


@app.get("/api/legal/services", response_model=list[LegalService])
def legal_services():
    lb = lib()
    return [L.service(lb, r) for r in lb["services"]]


@app.get("/api/legal/documents", response_model=list[LegalDocument])
def legal_documents():
    return []  # library gap: no documents table (see /api/health gaps, docs/SEED_RECONCILE.md)


@app.get("/api/legal/faq", response_model=list[FaqAnswer])
def legal_faq():
    return []  # library gap: no FAQ table


def sse(events):
    for e in events:
        yield f"data: {json.dumps(e, ensure_ascii=False)}\n\n"


@app.post("/api/chat", response_class=StreamingResponse, responses={200: {
    "description": "Server-sent events. Each `data:` line is one ChatEvent as JSON; the stream ends with `done`. "
                   "A danger turn is answered even with an unknown session and is never rate limited.",
    "content": {"text/event-stream": {"schema": {"$ref": "#/components/schemas/ChatEvent"}}}}, **REFUSALS})
def chat(body: ChatIn, request: Request):
    if not agent.danger_of(body):  # danger replies are never limited or refused
        rate_limit("chat", limits.client_ip(request), age=body.age)
        if not body.sessionId or agent.session(body.sessionId) is None:
            raise HTTPException(404, refusal("session_unknown", SESSION_GONE, body.age))
        rate_limit("chat", "s:" + body.sessionId, age=body.age)  # counted only for live sessions
    return StreamingResponse(sse(agent.chat_stream(body, is_mock(), classify_code)),
                             media_type="text/event-stream", headers={"Cache-Control": "no-cache"})


@app.post("/api/story", response_model=StoryOut, responses={**REFUSALS, 422: {"description": "Neither text nor transcript"}})
def story(body: StoryIn, request: Request):
    """Story first: her own words (typed, or a transcript she edited). Crisis check first, then classify, then a
    reflection, a validation and the first protocol question. A danger story is never limited or refused."""
    raw = "\n".join(x for x in (body.text, body.transcript) if x)  # both, if she sent both: neither escapes the check
    if not raw:
        raise HTTPException(422, refusal("invalid_request", INVALID, body.ageBand))
    if not agent.story_danger(raw):  # a crisis (or a short plea such as "bachao") is never limited or refused
        rate_limit("story", limits.client_ip(request), age=body.ageBand)
        if not body.sessionId or agent.session(body.sessionId) is None:
            raise HTTPException(404, refusal("session_unknown", SESSION_GONE, body.ageBand))
    return agent.story(body, is_mock(), classify_raw)


BODY_TOO_LARGE = {"bn": "বার্তাটি অনেক বড়। ছোট করে আবার পাঠান। জরুরি হলে নিচের নম্বরে ফোন করুন।",
                  "en": "This message is too large. Please send a shorter one. If it is urgent, call a number below."}
VOICE_TOO_LARGE = {"bn": "রেকর্ডিংটি অনেক বড়। ছোট করে আবার বলুন, বা লিখে জানান।",
                   "en": "This recording is too large. Please record a shorter one, or type instead."}
VOICE_OFF = {"bn": "এখন ভয়েস চালু নেই। দয়া করে লিখে জানান। জরুরি হলে নিচের নম্বরে ফোন করুন।",
             "en": "Voice input is not available right now. Please type instead. If it is urgent, call a number below."}
VOICE_BAD = {"bn": "রেকর্ডিংটি শোনা গেল না। আবার চেষ্টা করুন, বা লিখে জানান।",
             "en": "This recording could not be played. Please try again, or type instead."}


@app.post("/api/voice/transcribe", response_model=VoiceOut, responses={
    429: REFUSALS[429], 413: {"model": ApiError, "description": "Over 10 MB"},
    422: {"model": ApiError, "description": "Not audio"}, 503: {"model": ApiError, "description": "Voice is off here: keep the text box"}})
def voice_transcribe(request: Request, audio: UploadFile = File(..., description="webm/ogg/m4a/wav/mp3, <= 10 MB"),
                     ageBand: AgeBand = Form("adult"), lang: Optional[Literal["bn", "en"]] = Form(None)):
    """Her spoken story -> text. Audio is read into memory, transcribed and dropped: never written, logged or stored.
    The crisis check runs on the transcript first; only a transcript with no danger counts against the per-IP limit, so
    a crisis is never refused (cost is bounded by the size cap and the 2 decode slots). The 429 still carries the
    emergency numbers. MOCK=1: a fixed Banglish transcript, or upload a UTF-8 .txt file to simulate any words
    (e.g. a crisis) without a model."""
    data = audio.file.read(voice.MAX_BYTES + 1)
    if len(data) > voice.MAX_BYTES:
        raise HTTPException(413, refusal("too_large", VOICE_TOO_LARGE, ageBand))
    try:
        if is_mock():
            fake = data.decode("utf-8", "strict").strip() if (audio.content_type or "").startswith("text/") else ""
            out = {**voice.MOCK, "transcript": fake[:2000]} if fake else dict(voice.MOCK)
        else:
            out = voice.transcribe(data, lang)
    except voice.Unavailable:
        raise HTTPException(503, refusal("voice_unavailable", VOICE_OFF, ageBand))
    except (ValueError, UnicodeDecodeError):
        raise HTTPException(422, refusal("invalid_request", VOICE_BAD, ageBand))
    finally:
        del data  # the audio leaves memory with this request
    d = safety.danger(out["transcript"])
    if d:
        out["danger"] = next(agent.danger_events(d, ageBand, None, is_mock()))
    else:
        rate_limit("voice", limits.client_ip(request), age=ageBand)
    L.bump("voice_transcribed")
    return out


@app.post("/api/evidence/record", response_model=EvidenceOut, responses={429: REFUSALS[429]})
def evidence_record(body: EvidenceIn, request: Request):
    """Her evidence list -> a numbered log with one hash over it, the s65B notes and capture tips. Nothing is stored:
    the log comes back to her to download. Her notes get the crisis check first."""
    notes = " \n ".join(i.note for i in body.items if i.note)
    d = safety.danger(notes) if notes else None
    if not d:
        rate_limit("evidence", limits.client_ip(request), age=body.ageBand)
    out = modes.evidence_log([i.model_dump() for i in body.items], lib())
    if d:
        out["danger"] = next(agent.danger_events(d, body.ageBand, None, is_mock()))
    L.bump("evidence_logged")
    return out


@app.get("/api/selfcheck", response_model=list[SelfQuestion])
def selfcheck_questions():
    """'Is this abuse?': 8 yes/no questions, one per type. Show an 'Are you in danger right now?' toggle first."""
    return modes.selfcheck_questions()


@app.post("/api/selfcheck", response_model=SelfCheckOut)
def selfcheck(body: modes.SelfCheckIn):
    L.bump("selfcheck_done")
    if body.inDanger:  # the crisis screen only: no result, no story box
        return {"danger": next(agent.danger_events(("danger", False), body.ageBand, None, is_mock(), count=False))}
    return modes.selfcheck([a.model_dump() for a in body.answers])


def bystander_events(body: modes.BystanderIn):
    """Crisis check first on what they typed; then the guidance (template, library numbers), sources, done."""
    d = safety.danger(body.text) if body.text else None
    if d:
        yield from agent.danger_events(d, body.ageBand, body.sessionId, is_mock())
        return
    lang = body.lang or (agent.lang_of(body.text) if body.text else "bn")
    text, services = modes.bystander_reply(lib(), body.situation, body.ageBand, lang)
    yield {"type": "token", "text": text}
    yield {"type": "tool_call", "name": "show_help", "args": {"audience": "bystander", "age_band": body.ageBand},
           "tool": "help"}
    seen = set()
    for s in services:
        if s["status"] == "general" and s["source"]["url"] not in seen:
            seen.add(s["source"]["url"])
            yield {"type": "source", "source": s["source"], "checkedOn": s["checkedOn"],
                   "title": s["name"]}
    L.bump("bystander_turn")
    yield {"type": "done", "sessionId": body.sessionId, "disclaimer": None}


@app.post("/api/bystander", response_class=StreamingResponse, responses={200: {
    "description": "Server-sent events, the same ChatEvent types as /api/chat: danger | token | tool_call | source | done.",
    "content": {"text/event-stream": {"schema": {"$ref": "#/components/schemas/ChatEvent"}}}}, 429: REFUSALS[429]})
def bystander(body: modes.BystanderIn, request: Request):
    """Someone who saw abuse happen to another person: what to do (and not do). Crisis check first; never limited
    when it fires."""
    if not (body.text and safety.danger(body.text)):
        rate_limit("bystander", limits.client_ip(request), age=body.ageBand)
    return StreamingResponse(sse(bystander_events(body)), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})


@app.get("/api/device-safety", response_model=DeviceSafetyOut)
def device_safety(platform: Literal["android", "ios"] = Query(...), concern: Literal["hacked", "tracked"] = Query(...)):
    """Account and device safety for a hacked or tracked phone. Safety first (NNEDV): changes can make an abuser
    more dangerous, so think before changing things. Every step links the official help page it comes from."""
    L.bump("device_safety_shown")
    return modes.device_safety(lib(), platform, concern)


@app.get("/api/coach/scenarios", response_model=list[CoachScenario])
def coach_scenarios():
    return coach.scenarios()


@app.get("/api/coach/lessons", response_model=list[CoachLesson])
def coach_lessons():
    """Learn mode: 8 lessons with 'say this instead' pairs, incl. 'Be there unconditionally' and self-harm warning signs."""
    return coach.lessons(lib())


def coach_events(body: CoachIn):
    for t in body.turns:  # crisis check first, on every parent message
        d = safety.danger(t)
        if d or coach.teen_at_risk(t):
            child = not d  # the teen may be at risk: 1098 too
            yield from agent.danger_events(d or ("selfharm", True), "under18" if child else "adult", None, is_mock())
            return
    try:
        yield from coach.turn_events(body.scenarioId, body.turns, body.finish, lib())
    except Exception:  # noqa: BLE001 - a template bug must still end the stream politely, with no input echoed
        yield {"type": "error", "message": {"bn": "কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।", "en": "Something went wrong. Please try again."},
               "services": agent.emergency(is_mock(), "under18")}
    L.bump("coach_turn")
    yield {"type": "done", "sessionId": None, "disclaimer": None}


@app.post("/api/coach", response_class=StreamingResponse, responses={200: {
    "description": "Server-sent events, CoachEvent: danger | feedback | teen | summary | error | done. "
                   "One call per parent message; send all turns so far.",
    "content": {"text/event-stream": {"schema": {"$ref": "#/components/schemas/CoachEvent"}}}}, 429: REFUSALS[429]})
def coach_turn(body: CoachIn, request: Request):
    if not any(safety.danger(t) or coach.teen_at_risk(t) for t in body.turns):
        rate_limit("coach", limits.client_ip(request))
    return StreamingResponse(sse(coach_events(body)), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})


CASE_404 = SESSION_GONE


@app.post("/api/case/build", response_model=CaseBuildOut, responses={**REFUSALS})
def case_build(body: CaseBuildIn, request: Request):
    """Her case file from this session's story, her evidence log and facts: timeline, links, complaint drafts for
    PCSW and the CID cyber police, and a report pack of platform pages checked on the platforms' own help sites.
    Crisis check first on her words. Nothing is sent or stored."""
    words = " \n ".join([(body.facts.summary if body.facts and body.facts.summary else "")] +
                         [i.note for i in body.evidence if i.note])
    d = safety.danger(words) if words.strip() else None
    if d:
        return {"danger": next(agent.danger_events(d, body.ageBand, body.sessionId, is_mock()))}
    rate_limit("case", limits.client_ip(request), age=body.ageBand)
    s = agent.session(body.sessionId)
    if s is None:
        raise HTTPException(404, refusal("session_unknown", CASE_404, body.ageBand))
    code = body.abuseCode or (s.get("proto") or {}).get("code")
    facts = body.facts.model_dump(by_alias=True) if body.facts else {}
    qs = ([modes.CASE_QUESTIONS["abuseCode"]] if not code else []) + \
         ([modes.CASE_QUESTIONS["facts"]] if not body.evidence and not facts.get("summary") else [])
    if qs:
        return {"questions": qs}
    L.bump("case_built")
    return {"caseFile": modes.case_file(lib(), code, [i.model_dump() for i in body.evidence], facts, body.ageBand,
                                        agent.complaint)}


@app.post("/api/case/next", response_model=CaseNextOut)
def case_next(body: modes.CaseNextIn):
    """Pure rules: the next step for where her case is, when to escalate (each legal claim backed by a library row),
    and who to contact (from the library)."""
    L.bump("next_step_shown")
    return modes.case_next(lib(), body.status, body.daysSince, body.abuseCode, body.ageBand)


@app.post("/api/complaint/draft", response_model=ComplaintOut, responses={429: REFUSALS[429]})
def complaint_draft(body: ComplaintIn, request: Request):
    f = body.facts
    d = safety.danger("\n".join(x for x in (f.summary, f.evidence, f.safety, f.platform) if x))
    if d:  # crisis first: never limited or refused
        return {"danger": next(agent.danger_events(d, "adult", None, is_mock()))}
    rate_limit("complaint", limits.client_ip(request))
    L.bump("complaint_drafted")
    return agent.complaint(lib(), body.abuseCode, body.facts.model_dump(by_alias=True))


@app.delete("/api/session/{session_id}", status_code=204, responses={429: REFUSALS[429]})
def delete_session(request: Request, session_id: str = Path(pattern=SID)):
    """Delete chat: the server forgets the session now. 204 whether or not the id existed (no oracle for which ids
    are live); the id and any content are never logged."""
    rate_limit("delete", limits.client_ip(request))
    agent.forget(session_id)  # sessions live in memory only
    return Response(status_code=204)


def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(title=app.title, version=app.version, routes=app.routes)
    comps = schema.setdefault("components", {}).setdefault("schemas", {})
    for name, models in (("ChatEvent", EVENT_MODELS), ("CoachEvent", COACH_EVENT_MODELS)):
        for m in models:
            js = m.model_json_schema(ref_template="#/components/schemas/{model}")
            comps.update(js.pop("$defs", {}))
            comps[m.__name__] = js
        comps[name] = {"oneOf": [{"$ref": f"#/components/schemas/{m.__name__}"} for m in models],
                       "discriminator": {"propertyName": "type", "mapping": {
                           m.model_fields["type"].default: f"#/components/schemas/{m.__name__}" for m in models}}}
    app.openapi_schema = schema
    return schema


app.openapi = custom_openapi
