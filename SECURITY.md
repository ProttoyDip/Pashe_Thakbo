# 🔐 Security Policy

Pashe Thakbo is built for people facing online abuse. A security flaw here can put a survivor in danger, so we treat every report seriously.

## Supported versions

| Version | Supported |
|---|---|
| `main` (hackathon prototype, Dec 2026) | ✅ |
| Anything older | ❌ |

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

1. Use GitHub's **[Report a vulnerability](../../security/advisories/new)** button (private vulnerability reporting), **or**
2. Email the maintainer: **prottoysahadip2@gmail.com**, with the subject line `[SECURITY] Pashe Thakbo`.

Please include:
- what the problem is and where (URL, file, endpoint)
- steps to reproduce it, or a proof of concept that uses **test data only**
- the impact you expect (data exposure, account takeover, and so on)

| Stage | Our target |
|---|---|
| Acknowledge your report | within 72 hours |
| First assessment | within 7 days |
| Fix for a critical issue | as fast as possible, within 14 days |
| Public disclosure | coordinated with you after the fix |

We are a student team and can't pay bug bounties, but we will credit you in the [CHANGELOG](CHANGELOG.md) unless you'd rather stay anonymous.

## Safe harbour

We will not take action against good-faith research that:
- uses only test data and your own accounts,
- does not access, change or delete other people's data,
- does not degrade the service (no DoS, spam or mass automated requests), and
- gives us reasonable time to fix the issue before you disclose it.

**Never** use real abuse content, intimate images or real survivor details in testing.

## In scope

- The web app and its API routes (`/api/*`)
- The ML service (`/classify`, `/health`)
- Supabase policies, functions (`bump`, `public_totals`) and exposed tables
- Prompt injection that makes the agent give harmful, false or unsourced guidance
- Anything that could reveal who used the app or what they wrote
- Secrets accidentally committed to this repository

## Out of scope

- Third-party services we link to (StopNCII, Take It Down, platforms, helplines); please report those to their owners
- Missing best-practice headers on non-production preview deployments, unless there is real impact
- Social engineering of team members
- Volume-based denial of service

## Our security practices

| Area | Practice |
|---|---|
| **Data minimisation** | No accounts, no stored chats, no IP addresses in the database, no uploaded images |
| **PII scrubbing** | Phone numbers and emails are removed before ML processing and logging |
| **Database** | Row Level Security on every table; the anonymous role is read-only on library tables; counters are reachable only through `security definer` functions with a fixed `search_path` |
| **Secrets** | Kept in environment variables and the host's secret store; `.env` is git-ignored; the service-role key is never sent to the browser |
| **Rate limiting** | Per-IP-hash limits on `/api/chat` and the counter RPC |
| **Transport** | HTTPS only, HSTS, Content Security Policy, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'` |
| **AI safety** | Facts only from tools, an output guard on numbers, URLs and legal sections, crisis override, low temperature |
| **Dependencies** | Dependabot alerts and pinned versions; `npm audit` and `pip-audit` in CI |
| **Secret scanning** | GitHub secret scanning and push protection turned on |

## If a secret leaks

1. Rotate the key at once (Supabase, LLM provider, hosting).
2. Remove it from the git history (`git filter-repo`) and force-push only after you've rotated it.
3. Check the access logs, and record the incident in the [CHANGELOG](CHANGELOG.md).
