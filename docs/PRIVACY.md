# Privacy

> Plain-language summary: **we keep almost nothing, and nothing that identifies you.**
> This describes the hackathon prototype (December 2026). A full data protection impact assessment under the Personal Data Protection Act 2026 is planned before any public launch.

## What we collect

| Data | Kept? | Where | Retention | Why |
|---|---|---|---|---|
| What you type | ❌ Not stored | Processed in memory | Gone when the reply is sent | To understand what happened and build your plan |
| Phone numbers or emails you type | ❌ Removed before processing | — | — | So that no AI model sees them |
| Age band, gender (optional) | ❌ Not stored on the server | Your browser, during the visit | Until you close the tab | To choose the right steps (for example, under-18 routes) |
| Screenshots and evidence | ❌ Never uploaded | Your phone only | You decide | The SHA-256 fingerprint is computed on your phone |
| Anonymous counts (visit, quiz, pledge, plan shown) | ✅ | Supabase `daily_counts` | 12 months | To report impact; only a date, an event name and a number |
| Pledge flag, motion and Bondhu preferences | ✅ On your device | `localStorage` | Until you tap **Clear this visit** | Convenience |
| IP address | ❌ Not stored | Hashed in memory for rate limiting | Seconds | To stop abuse of the service |

## Which services see what

| Service | Sees | Never sees |
|---|---|---|
| Our ML service | Scrubbed message text | Your identity, numbers, emails |
| The LLM provider (API) | Scrubbed text, the abuse type, library rows | Your identity, images. Provider set to no training and no retention where offered |
| Supabase (Mumbai region) | Library reads and anonymous counts | Messages, personal data |
| Hosting (Vercel / Render) | Standard request metadata | Request bodies (not logged) |

## What we never do

- Sell, share or use your data for advertising
- Train any model on what you type
- Use trackers, pixels or social logins
- Contact anyone on your behalf

## Your choices

- Skip every optional question.
- Tap **Clear this visit** to remove everything stored on your device.
- Use **Quick exit** at any time.

Questions: prottoysahadip2@gmail.com
