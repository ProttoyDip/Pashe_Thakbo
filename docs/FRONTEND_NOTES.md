# Frontend notes: connecting to the API gateway

These are the frontend changes needed to use the backend. They are listed in priority order and nothing here is urgent for the UI itself. The gateway follows the frontend's own conventions:
- bilingual text as `Bi` = `{bn, en}`;
- `source` = `{authority, url}`;
- `checkedOn`, an ISO date;
- `status`, one of `verified`, `general`, `under_review`, `outdated` or `missing_source`. Only render facts when `isPublishable` is true.
- camelCase JSON.

The full contract will be in `openapi.yaml`, with types in `shared/api-types.ts`. Base URL: `NEXT_PUBLIC_API_URL`, for example `http://localhost:8080`.

## 1. PRIORITY 1: `unclear` must go to the cards, using the server's `action`

Set `NEXT_PUBLIC_CLASSIFIER_URL=${NEXT_PUBLIC_API_URL}/api/classify`.

Request: `POST {text}`, sent **after** `detectCrisis` and `scrubPII`, as today. Response:

```json
{"label": "leaked_image", "confidence": 0.97, "action": "confirm_with_user",
 "top3": [{"label": "leaked_image", "p": 0.97}, {"label": "sextortion", "p": 0.02}, {"label": "deepfake", "p": 0.01}]}
```

**The bug today:** `label` can be `"unclear"` (with `action: "ask_or_show_cards"`). `remoteLabel["unclear"]` is `undefined`, so `classifyRemote` throws "bad payload" and `ChatExperience` falls back to keyword guessing. A message the model says it can't place gets a keyword guess instead of the cards.

**The fix** is in `frontend/lib/chat/classify.ts`, inside `classifyRemote`, lines 69 to 73:

```diff
-    const d = data as { label?: unknown; confidence?: unknown; scores?: unknown };
+    const d = data as { label?: unknown; confidence?: unknown; action?: unknown };
+    // "unclear" is a valid answer, not a bad payload: [] -> classifyDone -> "not sure" + the sign cards, nothing pre-selected.
+    if (d.action === "ask_or_show_cards" || d.label === "unclear") return [];
     const label = typeof d.label === "string" ? remoteLabel[d.label] : undefined;
     const conf = typeof d.confidence === "number" ? d.confidence : NaN;
     if (!label || !Number.isFinite(conf)) throw new Error("bad payload");
-    return [{ type: label, score: Math.max(0, Math.min(1, conf)) }];
+    // The server's calibrated rule already decided "confirm_with_user"; score only drives pre-selection (Panels.tsx:69, >= 0.6).
+    return [{ type: label, score: Math.max(CONFIDENT, Math.min(1, conf)) }];
```

Nothing else changes. `machine.ts:131` already treats an empty result as "not sure" and shows the cards. A genuinely broken payload still throws and falls back as before.

Add this test to `lib/chat/__tests__/classify.test.ts`:

```ts
test("unclear goes to the cards, not to the keyword fallback", async () => {
  const fake = async () => new Response(JSON.stringify({ label: "unclear", confidence: 0.71, action: "ask_or_show_cards", top3: [] }), { status: 200 });
  assert.deepEqual(await classifyRemote("http://x", "t", 1000, fake as typeof fetch), []);
});
```

Notes:
- `label` uses the model codes. Your `remoteLabel` map already converts them (`leaked_image` → `leaked`, `fake_profile` → `fake`).
- Optional: show `top3` (minus `unclear`) as ranked suggestions, instead of the single label.

## 2. Library: read it through the gateway, not Supabase

`lib/legal/library.ts` reads the Supabase views `legal_entries`, `legal_documents`, `legal_services` and `legal_faq`. None of them exist, so the app always shows the seed. **Decision (Dip): the library goes through the gateway. No new Supabase views, and no Supabase key in the frontend.** The gateway serves the same four lists in your exact `lib/legal/types.ts` shapes:

| Endpoint | Returns | Today |
|---|---|---|
| `GET /api/legal/entries` | `LegalEntry[]` | built from library steps and laws |
| `GET /api/legal/services` | `LegalService[]` | from library services |
| `GET /api/legal/documents` | `LegalDocument[]` | **`[]`**: the library has no documents table yet |
| `GET /api/legal/faq` | `FaqAnswer[]` | **`[]`**: the library has no FAQ table yet |

**The change** is in `frontend/lib/legal/library.ts`. Point the fetch at the gateway, drop the key, and keep the seed as the fallback, including for empty lists:

```diff
-  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
-  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
-  if (!url || !key) return seedLibrary;
+  const api = process.env.NEXT_PUBLIC_API_URL;
+  if (!api) return seedLibrary;
   const read = async <T,>(view: string): Promise<T[]> => {
-    const res = await fetch(`${url}/rest/v1/${view}?select=*`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
+    const res = await fetch(`${api}/api/legal/${view}`);
     ...
-      read<LegalEntry>("legal_entries"), read<LegalDocument>("legal_documents"), read<LegalService>("legal_services"), read<FaqAnswer>("legal_faq"),
+      read<LegalEntry>("entries"), read<LegalDocument>("documents"), read<LegalService>("services"), read<FaqAnswer>("faq"),
     ]);
-    return { entries, documents, services, faq, origin: "supabase" };
+    const or = <T,>(xs: T[], seed: T[]) => (xs.length ? xs : seed); // library gap -> keep the seed for that list
+    return { entries: or(entries, seedLibrary.entries), documents: or(documents, seedLibrary.documents),
+             services: or(services, seedLibrary.services), faq: or(faq, seedLibrary.faq), origin: "supabase" };
```

The core of it is one line: ``fetch(`${url}/rest/v1/${view}?select=*`, …)`` becomes ``fetch(`${api}/api/legal/${view}`)``. Library rows without a source come back as `status: "missing_source"`, and your `isPublishable` already hides them.

**Seed vs library:** [SEED_RECONCILE.md](SEED_RECONCILE.md) checks every law, claim, phone number and URL in your seed against the live library. Two laws conflict: CSO 2025 vs CSA 2026, and PDPO 2025 vs PDP Act 2026. Library v2 adds NLASO 16699, the CID Cyber Police Centre (01320010146/47/48) and DMP cyber 01320046470, all sourced and checked 2026-12-12. Still not in the library: BLAST, ASK, 333, CIRT and Kaan Pete Roi's phone.

The gateway will also serve library rows for the chat flow:

- `GET /api/cards` → `[{code, name: Bi, order}]`. That's the 8 types in card order; `code` uses the model codes.
- `POST /api/plan` with `{abuseCode, who: "self"|"other", age: "adult"|"under18"}` returns:

```json
{"abuseCode": "hacked",
 "steps":    [{"id": "…", "order": 1, "text": {"bn": "…", "en": "…"}, "status": "general", "source": {"authority": "…", "url": "https://…"}, "checkedOn": "2026-12-01"}],
 "laws":     [{"id": "…", "name": "…", "section": "…", "summary": {"bn": "…", "en": "…"}, "maxPenalty": "…", "status": "general", "source": {…}, "checkedOn": "…"}],
 "services": [{"id": "…", "name": {"bn": "…", "en": "…"}, "provides": {…} , "phone": "…", "website": null, "hours": {…}, "ageBand": "any", "status": "general", "source": {…}, "checkedOn": "…"}]}
```

`services[]` items are your `LegalService` type plus `ageBand`.

## 3. Bondhu chat over SSE (new; today the replies are rule-based)

**Session (changed, pilot):** the server issues the id. The browser never invents one: remove `crypto.randomUUID()` for the chat id, and drop any id already stored from before this change.

1. At the start of a chat (and after Clear), call `POST /api/session` → `201 {"sessionId": "<32 hex chars>"}`. Keep it in memory or `sessionStorage` for the tab only.
2. If `/api/chat` answers **404** (`session_unknown`: expired after 30 minutes, wiped, or missing) or **422** (`invalid_request`, e.g. an old stored id), call `POST /api/session` once and resend the same message.
3. If `POST /api/session` itself fails, still send the message with no `sessionId`: a crisis message is answered without one. Otherwise show the refusal below.

```ts
async function newSession(): Promise<string> {
  const r = await fetch(`${API}/api/session`, { method: "POST" });
  if (!r.ok) throw r;                       // 429: show detail.message + detail.services (see below)
  return (await r.json()).sessionId;
}
// postChat(body) = fetch(`${API}/api/chat`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)})
let res = await postChat(body);
if (res.status === 404 || res.status === 422) { body.sessionId = await newSession(); res = await postChat(body); }
```

**Refusals (404, 422, 429):** the body is `{"detail": {"code": "session_unknown"|"invalid_request"|"rate_limited", "message": Bi, "services": [LegalService…]}}`. A 429 also has `Retry-After` (seconds): disable Send for that long. Show `message` in the UI language plus the `services` (emergency numbers). Limits per minute: chat 20 (per IP and per session), classify 30, complaint 5, new session 10. **A danger message is never refused:** it gets the crisis reply even over the limit or with an expired session.

Request: `POST /api/chat`

```json
{"sessionId": "<from POST /api/session>", "who": "self", "age": "adult", "gender": "woman",
 "safety": "safe", "abuseCode": "sextortion", "message": "<scrubbed text>"}
```

Keep `detectCrisis` **first on the client**. The server runs its own danger check as a second layer.

The response is `text/event-stream`. `EventSource` can't POST, so use `fetch` with `res.body.getReader()`, split on blank lines, and `JSON.parse` each `data:` line.

| Event | Shape | UI |
|---|---|---|
| danger | `{"type":"danger","kind":"danger"\|"selfharm","message":Bi,"services":[LegalService…]}` | Dispatch your existing `crisis` action with `kind` and show `CrisisScreen`. Render nothing else from this turn. |
| token | `{"type":"token","text":"…"}` | Append to the current Bondhu bubble (plain string, in the user's language) |
| tool_call | `{"type":"tool_call","name":"get_plan","args":{…},"tool":"evidence"\|"takedown"\|"complaint"\|"help"\|"library"\|"family"\|null}` | When `tool` is set, offer that tool (same as `ChatMessage.tool`) |
| source | `{"type":"source","source":{"authority":"…","url":"…"},"checkedOn":"…","title":Bi}` | List under the reply |
| error | `{"type":"error","message":Bi,"services":[LegalService…]}` | The server failed this turn. Show your rule-based `replyTo` fallback (or `message`) plus these emergency numbers. `done` follows. |
| done | `{"type":"done","sessionId":"…","disclaimer":Bi\|null}` | End of turn. Show `disclaimer` when it is not null (once per session) |

If the request fails or times out, keep today's rule-based `replyTo` as the fallback, with the static numbers from `lib/emergency.ts`.

## 4. Wipe the server session too

On **Clear** (`clearAll`) and on **quick exit**, also call `fetch(`${API}/api/session/${sessionId}`, {method: "DELETE", keepalive: true})`. Don't wait for it: leaving matters more. `sendBeacon` can't send a DELETE.

## 5. Complaint draft: same fields as your form

Request: `POST /api/complaint/draft`

```json
{"abuseCode":"fake_profile","facts":{"summary":"…","platform":"Facebook","from":"…","to":"…","evidence":"…","safety":"…","service":"PCSW"}}
```

Response:

```json
{"draft": {"bn":"…","en":"…"}, "sendTo": LegalService, "note": {"bn":"…","en":"…"}}
```

She copies and sends the draft herself; nothing is sent or stored.

## 6. Env

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` (local), or the deployed gateway URL |
| `NEXT_PUBLIC_CLASSIFIER_URL` | `${NEXT_PUBLIC_API_URL}/api/classify` |
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No longer needed for the library (item 2). Never put a service-role key in the frontend. |

The gateway allows CORS from `http://localhost:3000` and from its `FRONTEND_ORIGINS` (add the Vercel domain there).

## 7. Small crisis-label fix in `lib/chat/crisis.ts`

`selfHarm` contains `/\bkill (?:my ?self|me)\b/i`, so "he said he will kill me" is labelled **selfharm**, when it should be **danger**. The screen still shows the helplines, but with the self-harm wording. `danger` already has `/\bkill me\b/i`, so the fix is to drop `|me` from the selfHarm pattern: `/\bkill my ?self\b/i`. The backend made the same change, and safety test D01 covers it.

## 8. Bangla ড় ঢ় য় in `lib/chat/crisis.ts`

These three letters can arrive as one code point (U+09DC, U+09DD, U+09DF) or as two (ড/ঢ/য + nukta U+09BC), depending on the keyboard (Avro, Gboard, Ridmik). Unicode excludes them from composition, so `"ড়" === "ড়"` can be false. Normalise both sides the same way before matching:

```ts
const norm = (s: string) => s.normalize("NFC").replace(/[‌‍]/g, "");
// patterns: new RegExp(norm(src), "i"); input: norm(text)
```

The backend does this for every crisis pattern and input, and tests each crisis word in both forms.

## Already good (no change needed)

- Quick exit: the header button (`QuickExitButton`) plus the Esc shortcut. It clears `sessionStorage` and uses `location.replace`.
- The crisis check runs before scrubbing and classification (`ChatExperience.tsx:182`). There is also the safety-check "danger" answer, the still emergency page (`/emergency`), and static numbers in `lib/emergency.ts` that work offline.
- No login. The one-tap Clear sheet in the chat. Bangla by default with an English switch.

## Library v2 fields (12 Dec 2026)

The library v2 migration is approved but not applied yet. The API serves both the old and the new schema, so code written against these fields works before and after the switch.

- `Law.kind`: `offence | definition | remedy | procedure | referral | note`. `plan.laws` holds only offence, definition and remedy rows for the chosen type.
- `plan.procedure`: the "how to file" rows. They are the same for every type, so show them under every plan.
- `Law.abuseCode` is null on procedure and referral rows.
- `Law.ageBand` is `any | under18`. Under-18 rows appear only when `age = under18`.
- `Law.quote {bn?, en?}`: the exact words of the law, at most 40 words, with … where text is cut. Show it as a quote and link `sourceUrl`.
- `reviewStatus` is on every Step, Law and Service. When it is `needs_human_review`, show "confirm with a lawyer / not yet verified".
- A step with no source but `needs_human_review` comes back as `status: under_review`. Show it behind the review notice; don't hide it.
- Helplines in the library: NLASO **16699**, CID Cyber Police Centre 01320010146 (also 01320010147, 01320010148, cyber@police.gov.bd), DMP cyber 01320046470 and PCSW 01320000888. All are sourced and checked on 2026-12-12.

## Voice input: `POST /api/voice/transcribe` (12 Dec 2026)

- Send `multipart/form-data` with these fields:
  - `audio`: the MediaRecorder blob (webm, ogg, m4a, wav or mp3, at most 10 MB);
  - `ageBand`;
  - `lang`: `bn` or `en`, optional.
- The response is `{transcript, language, durationMs, danger?}`.
- **If `danger` is set, show the crisis screen at once**, before the transcript, exactly as for `DangerEvent`.
- Otherwise, put `transcript` in the text box so she can read and fix it. Then send it to `POST /api/story` as `transcript`. Never send it on automatically.
- The audio is transcribed in server memory and dropped. Nothing is stored or logged. Don't keep the blob on the device after the upload.
- Errors are `ApiError` with emergency numbers:
  - `413 too_large`;
  - `422 invalid_request` (not audio);
  - `503 voice_unavailable`: hide the mic and keep the text box;
  - `429`.
- `MOCK=1` returns a fixed Banglish transcript. Upload a UTF-8 `text/plain` file to simulate any words, such as `ami nijeke sesh kore dibo` for the crisis path.
- Server setup:
  - `pip install -r api/requirements-voice.txt`, with weights in `WHISPER_DIR`. `scripts/demo_local.ps1` fetches them once.
  - In Docker, build with `--build-arg VOICE=1`.

## Evidence log: `POST /api/evidence/record` (12 Dec 2026)

- **Hash each file on the phone** with `crypto.subtle.digest('SHA-256', …)`. Send only metadata:
  - `{items:[{kind, sha256, capturedAt (ISO, phone clock), capturedHow?{bn,en}, platform, url?, note?}], ageBand}`.
- The file never leaves the phone, and the server stores nothing.
- The response is:
  - `log{rows[{n, kind, platform, url, capturedAt, capturedHow, sha256, note}], logHash}`;
  - `legalNote{bn,en}` and `certificateGuide{bn,en}`;
  - `quotes[{section, url, text}]`: the exact Evidence Act 1872 s65B(1) and (4) words;
  - `law`: the library's s65A–65B card, with its source and checked date;
  - `captureTips[]`, with platform tips added for Facebook, WhatsApp, Instagram and TikTok;
  - `reviewStatus: needs_human_review`;
  - `danger?`.
- Let her download the log (PDF or CSV) with `logHash` printed on it. Show `legalNote` next to it.
- Never word it as "court-ready" or "proof". The note says a lawyer or the investigating officer decides that.
- `danger` is set when a note trips the crisis check. Show the crisis screen first.
- `MOCK=1` uses the same real rules, since nothing is external.

## "Is this abuse?" self-check and bystander mode (12 Dec 2026)

**Self-check**
- `GET /api/selfcheck` returns 8 questions: `[{id, abuseCode, text{bn,en}}]`, one per type.
- Show an "Are you in danger right now?" toggle first.
- `POST /api/selfcheck {answers:[{id, yes}], inDanger, ageBand}` returns `{isLikelyAbuse, types[], message{bn,en}, next:"story", danger?}`.
- It is **not a diagnosis**. Show `message`, then open the story box. `danger` means the crisis screen only.

**Bystander mode**
- `POST /api/bystander {situation: leaked_photo|deepfake|harassment, text?, lang?: bn|banglish|en, ageBand, sessionId?}`.
- It streams SSE with the same `ChatEvent`s as `/api/chat`: `danger | token | tool_call(help) | source | done`.
- No session is needed. `text` is crisis-checked first and never stored.
- The advice: don't share or download, report it on the platform, and tell the person gently.
  - Harassment adds a screenshot tip.
  - Deepfake adds "don't debate whether it's real".
  - Leaked photo adds StopNCII for adults or Take It Down for under-18s, both taken from the library.
  - Under-18 adds 1098, also from the library.
- `MOCK=1` uses the same real templates.

## Parent practice coach (12 Dec 2026)

- `GET /api/coach/scenarios` returns 6 `{id, abuseCode, title, setup, opener, ageBand}`. Show `setup` to the parent and `opener` as the teen's first bubble.
- `GET /api/coach/lessons` is Learn mode: 8 lessons `{id, title, points[], pairs[{insteadOf, say}], contacts[], reviewStatus}`, with 25 pairs.
  - `be_there` ("Be there unconditionally") comes first.
  - `selfharm_signs` carries 999 and Kaan Pete Roi (a web link) from the library.
- `POST /api/coach {scenarioId, turns[] (every parent message so far, oldest first), finish?}` streams `CoachEvent`: `danger | feedback | teen | summary | error | done`.
  - Keep `turns` on the phone. The server stores nothing.
  - On turns 1–2 the order is `feedback` (LIVES flags, `helped`, `mightHurt`, `trySaying`), then `teen` (`mood` open/wary/withdrawn, `text`).
  - After turn 3, or when `finish: true`, `summary` replaces `teen`. It has the LIVES counts, `wentWell`, `tryNext`, `beThere` and a `safetyPlan` with agreements, library steps and contacts (999, 109, 1098, Kaan Pete Roi).
  - `danger` comes first if a message shows the parent in crisis, or says the teen may harm herself. Show the crisis screen.
- The teen persona is emotional only (template lines through a content filter). It never describes images or violence.
- `MOCK=1` uses the same real templates.

## Case file and next step (12 Dec 2026)

**`POST /api/case/build {sessionId, abuseCode?, evidence[] (the same items as the evidence log), facts?{summary, from, to}, ageBand}`**
- It returns one of three things:
  - `{questions:[{id: abuseCode|facts, text}]}`: ask, then call again;
  - `{caseFile}`;
  - `{danger}`: the crisis screen only.
- `caseFile` contains:
  - `timeline[]`, `platforms[]`, `links[]`, `evidence` (log + logHash);
  - `actionsDone[]`;
  - `complaintDrafts{pcsw, police}` (police = the CID Cyber Police Centre), each with `{bn,en}` text to copy;
  - `reportPack[{platform, formUrl?, sourceUrl, checkedOn?, status, how, reportText}]`;
  - `summary`, `legalNote`.
- The report pack:
  - The Facebook, WhatsApp and YouTube help pages were read on the platforms' own sites on 2026-12-12 (`status: general`).
  - Instagram and TikTok help pages couldn't be confirmed (`status: under_review`, `checkedOn: null`). Show "not yet verified".
  - `formUrl: null` means she reports inside the app; show `how`.
  - Image abuse adds StopNCII for adults or Take It Down for under-18s, from the library.
- **Nothing is sent automatically.** She copies the text, downloads it, or opens the form herself.

**`POST /api/case/next {status: not_started|evidence_saved|reported_platform|reported_police|police_refused|case_filed, daysSince, abuseCode, ageBand}`**
- It returns `{nextStep{bn,en}, escalate?{to: pcsw|tribunal|legal_aid, reason, law?}, contacts[]}`.
- These are pure rules. Escalations that make a legal claim carry the library law card:
  - police refused → CSA 2026 s40(2);
  - 90 days → CSA 2026 s32.
- Contacts are PCSW and 109, plus 1098 for under-18s, plus 16699 for tribunal and legal-aid escalations.

## Device and account safety: `GET /api/device-safety?platform=android|ios&concern=hacked|tracked` (12 Dec 2026)

- It returns `{platform, concern, safetyFirst{text, source, checkedOn}, steps[{id, text, source, status, checkedOn}], contacts[PCSW], reviewStatus}`.
- **Always show `safetyFirst` before the steps.** It comes from the NNEDV Technology Safety Plan: changing things can make an abuser more dangerous, so think first and use a safer device.
- Each step links the official help page it comes from:
  - Google Account, Google Play and Maps help for Android;
  - Apple Personal Safety and Apple Account help for iOS;
  - Facebook Help Centre for a hacked Facebook account.
- All pages were read on 2026-12-12.
- `reviewStatus: needs_human_review`: show "not yet reviewed by an advocate".

## Reply eval (12 Dec 2026)

The API contract is unchanged. `scripts/eval_replies.py` drives `/api/story`, `/api/bystander` and `/api/coach` with MOCK=1. One coach behaviour changed: a parent who says "the shame belongs to him" / "লজ্জা তার" now gets no `shame` entry in `harms`. See [EVAL.md](EVAL.md).

## Review fixes (12 Dec 2026)

- `POST /api/complaint/draft` may now return `{danger}` (the crisis screen, as in `/api/story`). `draft`, `sendTo` and `note` are optional in the type.
- Any 422 on `/api/*` is `{detail: {code: "invalid_request", message, services, errors}}`. A crisis in an invalid body comes back as the danger reply: SSE on chat, coach and bystander, `{danger}` JSON elsewhere.
- Voice uploads must send Content-Length (a browser `fetch` with `FormData` always does). Over 10 MB gets a 413 before upload parsing.

## Links from the library (12 Dec 2026)

- `ReportPackItem.sourceUrl` can be `null` (with `status: "under_review"`), and so can the device-safety `source.url`. Show "Link not yet verified" and no link. Never build a URL yourself.

## Case-file offer (A1, 12 Dec 2026)

- After she answers "Would you like help writing the complaint?" (yes or no), the stream ends with `quick_replies` `question: "casefile"` (options `yes`, `no`). Send the tap back as `quickReply: {question: "casefile", option}`.
- "yes" → a `tool_call` event with `name: "case_file"`, `tool: "casefile"`, `args: {abuse_code}`. Open the case-file panel. It asks for evidence (or reuses the evidence log), then calls `POST /api/case/build` with the `sessionId`. The type comes from the session, so `abuseCode` is optional.
- `ToolId` and `QuestionId` both gained `"casefile"`.
