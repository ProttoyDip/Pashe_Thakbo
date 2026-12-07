# Frontend notes: connecting to the API gateway

These are the frontend changes needed to use the backend. They are listed in priority order and nothing here is urgent for the UI itself. The gateway follows the frontend's own conventions:
- bilingual text as `Bi` = `{bn, en}`;
- `source` = `{authority, url}`;
- `checkedOn`, an ISO date;
- `status`, one of `verified`, `general`, `under_review`, `outdated` or `missing_source`. Only render facts when `isPublishable` is true.
- camelCase JSON.

The full contract will be in `openapi.yaml`, with types in `shared/api-types.ts`. Base URL: `NEXT_PUBLIC_API_URL`, for example `http://localhost:8080`.

## 1. Classifier: use the gateway and handle `unclear` (needed for the pilot)

Set `NEXT_PUBLIC_CLASSIFIER_URL=${NEXT_PUBLIC_API_URL}/api/classify`.

Request: `POST {text}`, sent **after** `detectCrisis` and `scrubPII`, as today. Response:

```json
{"label": "leaked_image", "confidence": 0.97, "action": "confirm_with_user",
 "top3": [{"label": "leaked_image", "p": 0.97}, {"label": "sextortion", "p": 0.02}, {"label": "deepfake", "p": 0.01}]}
```

- `label` uses the model codes. Your `remoteLabel` map in `lib/chat/classify.ts` already converts them (`leaked_image` → `leaked`, `fake_profile` → `fake`).
- **Gap:** `label` can be **`unclear`**. Today `classifyRemote` treats it as a bad payload and falls back to keywords. Instead, when `action === "ask_or_show_cards"` (always true for `unclear`), show the sign cards with no pre-selection.
- **Use `action`, not `CONFIDENT = 0.6`.** The server's calibrated rule already decides. Its threshold is 0.0, so only `unclear` goes to the cards.
- Optional: show `top3` (minus `unclear`) as the ranked suggestions, instead of the single label.

## 2. Library: the Supabase views you read don't exist

`lib/legal/library.ts` reads `legal_entries`, `legal_documents`, `legal_services` and `legal_faq`. The live Supabase project has `abuse_types`, `steps`, `laws`, `services` and `sources` instead. So the app always uses the seed today.

Until this is decided (Dip's call: create views or use the gateway), keep the seed. Note that the seed's phone numbers and legal text don't come from the verified library. The gateway will serve library rows in your types:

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

Request: `POST /api/chat`

```json
{"sessionId": "<crypto.randomUUID(), memory only>", "who": "self", "age": "adult", "gender": "woman",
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
| done | `{"type":"done","sessionId":"…","disclaimer":Bi\|null}` | End of turn. Show `disclaimer` when it is not null (once per session) |

If the request fails or times out, keep today's rule-based `replyTo` as the fallback.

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

The gateway allows CORS from `http://localhost:3000` and from its `FRONTEND_ORIGINS` (add the Vercel domain there).

## Already good (no change needed)

- Quick exit: the header button (`QuickExitButton`) plus the Esc shortcut. It clears `sessionStorage` and uses `location.replace`.
- The crisis check runs before scrubbing and classification (`ChatExperience.tsx:182`). There is also the safety-check "danger" answer, the still emergency page (`/emergency`), and static numbers in `lib/emergency.ts` that work offline.
- No login. The one-tap Clear sheet in the chat. Bangla by default with an English switch.
