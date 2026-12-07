# 🗓️ Plan

> Delivery plan to the final on **14 Dec 2026** (Hotel Sheraton, Banani, 10am–5pm), and what comes after.
> Owner: Prottoy Saha Dip (team lead) · Updated **8 Dec 2026**.

---

## 1. ✅ Progress at a glance

| Area | Status |
|---|---|
| Brand & design system | ✅ Done — see [DESIGN.md](DESIGN.md) |
| Home · How to get help · Emergency | ✅ Done |
| Bondhu chat (rule-based, sourced plans, crisis detection) | ✅ Done |
| Evidence Kit · Takedown guide · Law & rights · Resources · Family coach · About | ✅ Done |
| Safety-rule unit tests (40) | ✅ Passing |
| Responsive pass (320–1440 px, no horizontal scroll) | ✅ Done |
| Awareness · Privacy · Safety pages | 🔨 In progress |
| BanglaBERT classifier service | 📋 Planned |
| LLM agent + output guard | 📋 Planned |
| Lawyer & safety-lead content review · helpline phone checks | 📋 Planned |
| Fictional-case pilot | 📋 Planned |

---

## 2. 🎯 Definition of done for the final

| # | Deliverable | Acceptance criteria | Owner | Status |
|---|---|---|---|---|
| D1 | Working web app | Both paths work end to end on a phone; quick exit and help bar on every screen | Sakin, Dip | ✅ |
| D2 | Classifier | Macro-F1 **≥ 0.85** on a held-out test set; confusion matrix in the model card | Dip | 📋 |
| D3 | Sourced plans | 20/20 fictional cases produce plans where every fact comes from the library | Dip | 🔨 |
| D4 | Verified library | Every law and service checked against its primary source, with `checkedOn` dates | Thouhidul | 🔨 |
| D5 | Bangla content | All strings reviewed by two people; reading level ≈ Class 8 | Suchismita, Eva | 🔨 |
| D6 | Pilot report | Fictional-case testing with 10+ testers; real numbers replace targets | Eva | 📋 |
| D7 | Pitch deck + demo | 18 slides, 7-minute talk, recorded backup video | Whole team | 📋 |
| D8 | Repo | README, docs, license, no secrets in history | Dip | ✅ |

---

## 3. 📅 Remaining days

| Date | Focus | Exit check |
|---|---|---|
| Tue 8 Dec | Docs refresh; About page; pilot starts | Docs match the product |
| Wed 9 Dec | Awareness / Privacy / Safety pages; content review round 1 | No "in progress" pages left |
| Thu 10 Dec | Deploy demo; confirm helplines by phone; last mentor session | Public demo URL works on a phone |
| Fri 11 Dec | Fix pilot issues; accessibility pass | No open P0/P1 issues |
| Sat 12 Dec | Pilot ends; real numbers into the deck | Pilot report written |
| Sun 13 Dec | Rehearse ×3; record backup demo; **feature freeze** | 7-minute talk, timed |
| **Mon 14 Dec** | **Final** | 🎤 |

```mermaid
gantt
    title Pashe Thakbo · road to 14 Dec 2026
    dateFormat  YYYY-MM-DD
    axisFormat  %d %b
    section Built
    Frontend pages & tools            :done, b1, 2026-12-05, 4d
    Safety-rule tests                 :done, b2, 2026-12-06, 3d
    section Content
    Remaining pages                   :c1, 2026-12-08, 2d
    Lawyer & safety review            :c2, 2026-12-08, 4d
    Helpline phone checks             :c3, 2026-12-09, 2d
    section Test & ship
    Fictional-case pilot              :p1, 2026-12-08, 5d
    Deploy demo                       :p2, 2026-12-10, 1d
    Fix pilot issues                  :p3, 2026-12-11, 1d
    section Final
    Deck, rehearsal, backup video     :f1, 2026-12-12, 2d
    Final at Sheraton                 :milestone, 2026-12-14, 0d
```

---

## 4. 👥 Who does what

| Person | Main tasks |
|---|---|
| 🧭 **Prottoy Saha Dip** | Classifier & agent, deployment, repo, deck |
| 🎨 **S.M. Sao Mio Rashid Sakin** | Frontend: all pages, design system, responsiveness, accessibility |
| ✍️ **Suchismita Sarkar** | Bangla UI text, labelled examples, usability tests |
| 💗 **Eva Jahan** | Safety review of every string, LIVES content, the pilot |
| ⚖️ **Md. Thouhidul Islam** | Legal verification, services directory, complaint template, disclaimer |

---

## 5. 📏 Metrics

| Metric | Target | How we measure |
|---|---|---|
| Classifier macro-F1 | ≥ 0.85 | Held-out test set (15 %) |
| Plans grounded in sources | 100 % | `isPublishable` gate + manual check of 20 cases |
| Testers who know what to do next | ≥ 90 % | Post-task survey |
| Time from first message to a plan | < 2 min | Timed in the pilot |
| Horizontal scroll | 0 px at 320–1440 px | Playwright check |

> Targets are not results. The deck shows only measured numbers, each with its sample size.

---

## 6. ⚠️ Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Classifier not ready in time | Medium | Medium | On-device classifier already works; the user always confirms |
| Wrong legal text or number | Medium | High | Law lead checks every row; unverified items are hidden; disclaimer on screen |
| Venue Wi-Fi fails | High | High | Mobile hotspot, backup video; the app needs no backend |
| Real personal data in demos | Low | High | Fictional cases only; team contacts on `/about` only with consent |
| Burnout | Medium | Medium | Feature freeze on 13 Dec; clear owners |

---

## 7. 🌱 After the hackathon

1. **Partner review** — PCSW, NLASO/BLAST, Kaan Pete Roi and Share-Net — before any public use.
2. **Ethics review** and a DPIA under the Personal Data Protection Act 2026.
3. Supervised pilot with a partner organisation and trained counsellors on call.
4. PWA / Android app and an offline content pack.
5. A content board that re-checks every library row every quarter.

## 8. Open tasks (8 Dec)

- **Danger check before classification.** In the frontend this is done: `detectCrisis` runs before PII scrubbing and classification (`frontend/components/chat/ChatExperience.tsx:182-185`), and the safety check's "danger" answer opens the crisis screen. The backend still needs the same check in `/api/chat` before the classifier and the LLM (backend Phase 3, task 1).
