# Plan

> Delivery plan from today (5 Dec 2026) to the final on **14 Dec 2026** (Hotel Sheraton, Banani, 10am–5pm), and what comes after. Owner: Prottoy Saha Dip (team lead).

## 1. Definition of done for the final

| # | Deliverable | Acceptance criteria | Owner |
|---|---|---|---|
| D1 | Working web app | Both paths work end to end on a phone; quick exit and help bar on every screen | Sakin, Dip |
| D2 | Classifier | Macro-F1 **≥ 0.85** on the held-out test set; confusion matrix in the model card | Dip |
| D3 | Agent with 6 tools | 20/20 fictional test cases produce a plan whose every fact comes from the library | Dip |
| D4 | Verified library | Every law and service checked against its primary source, with `checked_on` dates | Thouhidul |
| D5 | Bangla content | All strings reviewed by two people; reading level about Class 8 | Suchismita, Eva |
| D6 | Pilot report | Results from fictional-case testing with 10 or more testers, replacing the targets in the deck | Eva |
| D7 | Pitch deck + demo | 18 slides, a 7-minute talk, a recorded backup demo video | Whole team |
| D8 | Repo | README, all docs, a license and no secrets in the git history | Dip |

## 2. Timeline

```mermaid
gantt
    title Pashe Thakbo · road to 14 Dec 2026
    dateFormat  YYYY-MM-DD
    axisFormat  %d %b
    section Data & model
    Write and label 1,200 examples        :a1, 2026-12-05, 3d
    Gender-lead review of labels           :a2, 2026-12-06, 3d
    Fine-tune and evaluate BanglaBERT      :a3, after a2, 2d
    Deploy ML service                      :a4, after a3, 1d
    section Agent & app
    Port landing page to Next.js           :b1, 2026-12-05, 2d
    Path flow and plan UI                  :b2, 2026-12-06, 3d
    Agent + 6 tools + output guard         :b3, 2026-12-06, 4d
    Fallback card-only mode                :b4, after b3, 1d
    section Content & law
    Verify laws on bdlaws.minlaw.gov.bd    :c1, 2026-12-05, 3d
    Confirm service numbers and hours      :c2, 2026-12-06, 2d
    section Mentoring & test
    Mentor sessions                        :m1, 2026-12-06, 5d
    Fictional-case pilot                   :p1, 2026-12-08, 5d
    Fix issues from the pilot              :p2, 2026-12-11, 2d
    section Final
    Deck, rehearsal, backup video          :f1, 2026-12-12, 2d
    Final at Sheraton                      :milestone, 2026-12-14, 0d
```

## 3. Daily plan

| Date | Focus | Exit check |
|---|---|---|
| Sat 5 Dec | Repo and docs; start labelling; start the legal check | Repo public with the docs |
| Sun 6 Dec | Path flow UI; agent skeleton; first mentor session | Click-through works with dummy data |
| Mon 7 Dec | 1,200 examples done; library tool connected to Supabase | Plan shows real steps from the DB |
| Tue 8 Dec | Train the model; all 6 tools; the pilot starts | `/classify` returns real labels |
| Wed 9 Dec | Output guard; family coach; pilot round 1 | 20 test cases pass the guard |
| Thu 10 Dec | Deploy (Vercel, Render, Supabase); last mentor session | Public demo URL works on a phone |
| Fri 11 Dec | Fix issues from the pilot; accessibility pass | No open P0 or P1 issues |
| Sat 12 Dec | Pilot ends; real numbers go into the deck | Pilot report written |
| Sun 13 Dec | Rehearse three times; record the backup demo; **feature freeze** | 7-minute talk, timed |
| Mon 14 Dec | **Final** | — |

## 4. Work breakdown by role

| Person | Main tasks |
|---|---|
| **Prottoy Saha Dip** | Agent, tools, ML training and service, deployment, repo |
| **S.M. Sao Mio Rashid Sakin** | Next.js UI, landing page port, plan and step cards, accessibility |
| **Suchismita Sarker** | 1,200 labelled examples, Bangla UI text, usability tests |
| **Eva Jahan** | Label review, safety review of every string, LIVES content, the pilot |
| **Md. Thouhidul Islam** | Legal verification, services directory, complaint template, legal disclaimer |

## 5. Metrics

| Metric | Target | How we measure it |
|---|---|---|
| Classifier macro-F1 | ≥ 0.85 | Held-out test set (15%) |
| Plans grounded in sources | 100% | Output guard plus a manual check of 20 cases |
| Testers who say they'd know what to do next | ≥ 90% | Post-task survey |
| Testers who'd drop out before reaching help | from about 40% down to 15% or less | Task completion in the pilot |
| Time from first message to a plan | under 2 minutes | Timed in the pilot |
| Page weight | under 300 KB on first load | Lighthouse |

> Targets are not results. The deck shows only measured numbers after the pilot, each labelled with the sample size.

## 6. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Not enough labelled data | Medium | High | Card-first flow works even without the model; augment with paraphrases |
| LLM invents a law or a number | Medium | High | Tool-only facts, output guard, template fallback |
| Venue Wi-Fi fails during the demo | High | High | Mobile hotspot, backup video, card-only offline mode |
| Legal text is wrong | Medium | High | Law lead checks every row; disclaimer on screen |
| Free-tier limits | Low | Medium | Cache library reads; rate limit |
| Burnout | Medium | Medium | Feature freeze on 13 Dec; clear owners |

## 7. After the hackathon

1. **Review with partners**: PCSW, NLASO/BLAST, Kaan Pete Roi and Share-Net, before any public use.
2. **Ethics review** and a data protection impact assessment (DPIA) under the Personal Data Protection Act 2026.
3. A supervised pilot with a partner organisation and trained counsellors on call.
4. An Android app (PWA first) and an offline content pack.
5. A content governance board that re-checks every library row every quarter.

## 8. Open tasks (8 Dec)

- **Phase 3, task 1: danger check before classification.** No code in this repo shows 999 / 109 / 1098 before `/classify`. `ml/app.py` only classifies, and the web app and agent (`apps/web`) are not in this repo yet. ARCHITECTURE.md §4 describes the step, but nothing implements it. When the safety check says "in immediate danger", the web flow must show the emergency contacts at once, before any text reaches the agent or the classifier.
