# Seed reconciliation: frontend seed vs live library

Report only. Nothing in `frontend/` or the Supabase database was changed.

- **Frontend side:** `frontend/lib/legal/seed.ts` (18 entries, 14 documents, 6 services, 10 FAQ), `frontend/lib/resources/seed.ts` (15 resources, 9 platforms) and `frontend/lib/emergency.ts` (4 contacts). They were read by importing the modules unchanged with `node --experimental-strip-types`.
- **Library side:** a live export on 8 Dec 2026 through `scripts/export_library.py`, using the anon key and read-only. It is now in `db/seed/*.json`: 5 sources, 7 services, 8 laws, 30 steps and 8 abuse types.
- **Matching:** phone numbers are compared by their digits (`+880` is normalized to `0`). URLs are compared without the scheme, `www.` or a trailing slash. Law names and claims were checked by hand.

**Verdicts:**
- **MATCH:** the same fact is in the library.
- **CONFLICT:** both sides state the fact with different values; both are shown.
- **MISSING FROM LIBRARY:** the library has nothing to check it against.

**About the suggestions.** "ADD" means a lead (law_lead or gender_lead) should add the row and its source after checking the named page. This report does not add anything, because the library is the only source of facts. Until a fact is added, the gateway serves it with `status: "missing_source"` and the frontend's `isPublishable` hides it.

## Summary

| What | Total | MATCH | CONFLICT | MISSING FROM LIBRARY |
|---|---|---|---|---|
| Laws (legal documents) | 14 | 2 | 2 | 10 |
| Legal claims (entries and FAQ) | 28 | 19 (6 have a sub-claim missing; only 3, C2, C3 and C17, rest on a sourced step) | 0 | 9 |
| Phone numbers (unique) | 11 | 4 | 0 (Kaan Pete Roi: see P11 and U26) | 7 |
| URLs (unique) | 33 | 2 | 1 | 30 |

**The structural gaps matter more than single facts:**

1. **No documents or FAQ tables in the library.** `GET /api/legal/documents` and `GET /api/legal/faq` return `[]`. The frontend's 14 documents and 10 FAQ answers exist only in its seed.
2. **25 of the 30 library steps have no source.** The steps match the frontend's advice in wording (see the claims table), but they are served as `missing_source`. Only 5 steps are sourced: 3 cite StopNCII and 2 cite Take It Down.
3. **The PCSW service row has no `source_id`.** The frontend's most-used number, 01320-000888 (5 places), therefore matches but is not publishable from the library. The frontend already cites the police.portal.gov.bd PCSW page (U1), which is the obvious source to add.
4. **The topic sets differ.** The frontend has 12 topics; the library has 8 abuse codes:

   | Frontend topic | Library abuse code |
   |---|---|
   | `ncii` | `leaked_image` |
   | `fake` | `fake_profile` |
   | `sextortion`, `deepfake`, `hacked`, `stalking`, `threats`, `doxxing` | same name |
   | `harassment`, `identity`, `unwanted`, `coercion` | **none** |

   The library has no laws or steps for those last four topics.
5. **The library is ahead on detail.** The library has sections and maximum penalties (Cyber Security Act 2026 s25, s18(1)(c), s21 and s22). The frontend deliberately has none, so there is no conflict, but the frontend never shows them.

## 1. Laws

| # | Frontend (`legal:documents`) | Library value | Verdict | Suggestion |
|---|---|---|---|---|
| L1 | `cso2025`: **Cyber Security Ordinance 2025** (Ordinance). Its note says it repealed the CSA 2023 and was "reported later passed by Parliament", and asks readers to check the status. Source: Prothom Alo gazette report. | **Cyber Security Act 2026**: s25 for sextortion, leaked_image, deepfake and threats; s18(1)(c) for hacked; s21 or s22 for fake_profile. Source: TRW & Co, published 2026-10-20, checked 2026-12-05. | **CONFLICT** | Same law at a different stage: the frontend's own note expects it to become an Act. law_lead should confirm the 2026 Act on bdlaws.minlaw.gov.bd and the frontend should rename it. Until then, keep both and show the library's name in the agent. |
| L2 | `pdpo2025`: **Personal Data Protection Ordinance 2025** ("gazetted Nov 2025; amendment reported 2026"). | `laws[doxxing].summary_en` names the **Personal Data Protection Act 2026** (TRW source). | **CONFLICT** | Same as L1. Verify the 2026 Act on bdlaws, then add it as its own `laws` row. It currently exists only inside a summary. |
| L3 | `pornography2012`: Pornography Control Act 2012 (bdlaws act-details-1091). | `laws[leaked_image].summary_en` names "Pornography Control Act 2012 s8". The Daily Star source is about this Act. | **MATCH** (named, not its own row) | Add it as its own `laws` row with the bdlaws page (U10) as its source. |
| L4 | `penal1860`: Penal Code 1860 (cites the bdlaws site root). | `laws[stalking]` and `laws[threats]` summaries name Penal Code s506 and s509. | **MATCH** (named, not its own row) | Add it as a row with the per-Act bdlaws page. The site root (U11) is not a source. |
| L5 | `women2000`: Prevention of Oppression Against Women and Children Act 2000 | — | MISSING FROM LIBRARY | Add if law_lead confirms it is relevant to TFGBV; verify on its per-Act bdlaws page. Otherwise `missing_source`. |
| L6 | `children2013`: Children Act 2013 | — | MISSING FROM LIBRARY | Same as L5. It is relevant to under-18 journeys. |
| L7 | `evidence2022`: Evidence (Amendment) Act 2022 ("makes digital evidence admissible"). Cites bdlaws act-1416. | — | MISSING FROM LIBRARY | Add it; its source (U12) is already a per-Act page. It supports the evidence-kit advice. |
| L8 | `domestic2010`: Domestic Violence (Prevention and Protection) Act 2010 | — | MISSING FROM LIBRARY | Same as L5. |
| L9 | `ict2006`: ICT Act 2006 ("some sections repealed") | — | MISSING FROM LIBRARY | Leave as `missing_source` until law_lead states which sections survive. |
| L10 | `telecom2001`: Bangladesh Telecommunication Act 2001 | — | MISSING FROM LIBRARY | Same as L5. |
| L11 | `crpc1898`: Code of Criminal Procedure 1898 | — | MISSING FROM LIBRARY | Same as L5. It is procedural (how to file a complaint). |
| L12 | `trafficking2012`: Prevention and Suppression of Human Trafficking Act 2012 | — | MISSING FROM LIBRARY | Same as L5. |
| L13 | `constitution`: Constitution of Bangladesh | — | MISSING FROM LIBRARY | Same as L5. It cites the site root only. |
| L14 | `legalaid2000`: Legal Aid Services Act 2000 | — | MISSING FROM LIBRARY | Add it together with NLASO (P4), from the same per-Act bdlaws page. |

## 2. Legal claims

A **MATCH** means a library step says the same thing. It is marked (unsourced) when that step has no `source_id`, which means it is served as `missing_source`.

| # | Frontend claim (English, shortened) | Library | Verdict | Suggestion |
|---|---|---|---|---|
| C1 | `t-sextortion`: don't pay or send more; screenshot, block, report; women can go to PCSW. | sextortion steps 1, 2 and 4 (unsourced) | MATCH (unsourced) | Give steps 1 to 4 a source. The PCSW police.portal page (U1) covers step 4. |
| C2 | `t-sextortion-u18`: Take It Down hashes on the phone, so the image is never uploaded; 1098 is open 24 hours. | sextortion step 3 for under-18 (source: Take It Down); 1098 has no hours | MATCH; **"24 hours" MISSING** | Add hours = "24 hours" to the 1098 service, verified on the Child Helpline International page (U8). |
| C3 | `t-ncii`: StopNCII hashes on the phone; partner platforms block matches. | leaked_image step 3 for adults (source: StopNCII) | MATCH | — |
| C4 | `t-deepfake`: report as fake or non-consensual; save the link and screenshots first. | deepfake step 2 (unsourced) | MATCH (unsourced) | Give it a source. |
| C5 | `t-fake`: report as "pretending to be me"; keep links; warn friends. | fake_profile steps 1 to 3 (unsourced) | MATCH (unsourced) | Use the Facebook help page (U4) as the source. |
| C6 | `t-hacked`: Facebook recovery page, passwords, 2FA, log out unknown devices. | hacked steps 1 and 2 (unsourced); "log out unknown devices" is not in the library | MATCH (unsourced) | Use facebook.com/hacked (U5) as the source. |
| C7 | `t-stalking`: log incidents; check logins; call 999 if in danger. | stalking steps 1 and 2 (unsourced) | MATCH (unsourced) | — |
| C8 | `t-threats`: 999 for physical harm; keep messages; PCSW. | threats steps 1 to 3 (unsourced) | MATCH (unsourced) | — |
| C9 | `t-doxxing`: report as private information; keep links; plan your safety. | doxxing steps 1 and 2 (unsourced) | MATCH (unsourced) | — |
| C10 | `t-harassment`: PCSW takes cyber-harassment complaints from women; **can also be reached through 999**. | No `harassment` code; PCSW number matches | **MISSING** (topic and the 999 route) | Add a harassment abuse code, or map it, then verify the 999 route on U1 or U18. |
| C11 | `r-privacy`: PCSW keeps the complainant's identity confidential. | — | MISSING | Add, verified on the Daily Star PCSW article (U6) or U1. |
| C12 | `r-assistance`: women can contact PCSW; 999 in an emergency. | PCSW and 999 services | MATCH | — |
| C13 | `r-evidence`: screenshots, links and dates help; don't delete the originals. | Screenshot steps on 6 codes (unsourced) | MATCH (unsourced) | — |
| C14 | `r-legalaid`: NLASO toll-free number is **16699**, which replaced 16430. | Step leaked_image 4 names NLASO with no number | MISSING | Add the NLASO service, verified on nlaso.gov.bd (U14) or the BSS notice (U7). |
| C15 | `r-child`: 1098 is open 24 hours; run by DSS with UNICEF support. | 1098 service without hours or operator | MATCH (number); **hours and operator MISSING** | Verify on U8. |
| C16 | `r-complaint`: PCSW, or your **local police station**. | PCSW only | MATCH (PCSW); police station MISSING | Add as a step, verified on U1. |
| C17 | `c-image`: StopNCII for adults and Take It Down for under-18s; fingerprint made on the phone. | Steps with age bands adult and under18, both sourced | MATCH | — |
| C18 | `c-privacy`: strong separate passwords, 2FA, privacy settings. | hacked step 2 and doxxing step 1 (unsourced) | MATCH (unsourced) | — |
| C19 | `faq-1`: NLASO 16699 is free; district legal aid offices help people with little money. | — | MISSING | As C14. |
| C20 | `faq-2`: you don't need evidence to get advice. | — | MISSING | Verify on the NLASO notice (U7), or `missing_source`. |
| C21 | `faq-3`: get advice from 16699 or BLAST before deciding. | Step leaked_image 4 says "talk to free legal aid (NLASO, BLAST) before filing" (unsourced) | MATCH in substance; numbers MISSING | Add the NLASO and BLAST services (P4, P6). |
| C22 | `faq-4`: PCSW, 999, local police station. | PCSW and 999 | MATCH; police station MISSING | As C16. |
| C23 | `faq-5`: report the post; keep evidence; PCSW. | doxxing steps (unsourced) | MATCH (unsourced) | — |
| C24 | `faq-6`: recovery page, 2FA, warn contacts. | hacked steps 1 to 3 (unsourced) | MATCH (unsourced) | — |
| C25 | `faq-7`: **empty answer, no source** | — | MISSING (frontend data gap) | Fill it in on the frontend, or drop it. |
| C26 | `faq-8`: you don't have to complain now; 16699 for advice. | — | MISSING | As C14. |
| C27 | `faq-9`: StopNCII and platform reports work from abroad; you can email PCSW. | StopNCII service only; no PCSW email | MISSING | Verify the abroad claim on the StopNCII FAQ (an existing source) and the email on U1. |
| C28 | `faq-10`: PCSW keeps identities confidential. | — | MISSING | As C11. |

## 3. Phone numbers

| # | Number (as shown) | Used in | Library value | Verdict | Suggestion |
|---|---|---|---|---|---|
| P1 | 1098 | emergency:1098, legal:childprot, legal:r-child, legal:t-sextortion-u18 | Child Helpline · 1098 · src TherapyRoute | MATCH | — |
| P2 | 999 | emergency:999, legal:faq-4, legal:r-assistance, legal:t-harassment, legal:t-stalking, legal:t-threats, resources:care-counselling, resources:emergency-999, resources:gov-333 | National emergency service · 999 · src TherapyRoute | MATCH | — |
| P3 | 01320-000888 | emergency:pcsw, legal:faq-4, legal:pcsw, legal:r-complaint, legal:t-harassment | PCSW · 01320000888 · **no source_id** | MATCH | Number matches, but the library row has no source, so the gateway marks it `missing_source`. Add a source (police.portal.gov.bd PCSW page, which the seed already cites). |
| P4 | 16699 | legal:faq-1, legal:faq-3, legal:faq-8, legal:nlaso, legal:r-legalaid | — | MISSING FROM LIBRARY | ADD (NLASO toll-free). Verify on nlaso.gov.bd or the BSS notice the seed cites. |
| P5 | 16430 | legal:r-legalaid | — | MISSING FROM LIBRARY | Do not add: the seed itself says 16699 replaced it. Remove the mention, or add only as "old number" once 16699 is verified. |
| P6 | +880 2 8391970 | legal:blast | — | MISSING FROM LIBRARY | ADD (BLAST). Verify on blast.org.bd contact page. |
| P7 | 109 | emergency:109, legal:helpline109 | VAW&C helpline · 109 · src TherapyRoute | MATCH | — |
| P8 | 01724-415677 | legal:ask | — | MISSING FROM LIBRARY | ADD (ASK). Verify on askbd.org contact page. |
| P9 | 333 | resources:gov-333 | — | MISSING FROM LIBRARY | ADD (national info line). Verify on bangladesh.gov.bd. |
| P10 | +880 2 55007183 | resources:cirt | — | MISSING FROM LIBRARY | ADD (BGD e-GOV CIRT). Verify on cirt.gov.bd contact page. |
| P11 | 09612-119911 | resources:care-counselling | — | MISSING FROM LIBRARY | CONFLICT-adjacent: library has Kaan Pete Roi but with a findahelpline.com link and no phone. ADD the phone, verified on kaanpeteroi.org. |

Also checked:
- **Kaan Pete Roi hours:** the frontend's "3 pm to 3 am" matches the library.
- **999 hours:** the library says "24 hours"; the frontend does not state hours for 999.
- **109:** the frontend says "24 hours, toll-free"; the library has no hours. Verify on U18 and add.

## 4. URLs (unique; "+N more" means N further items use the same URL)

| # | URL | Used in | Verdict | Library | Suggestion |
|---|---|---|---|---|---|
| U1 | https://police.portal.gov.bd/site/page/e0c99d75-d7fc-4ccd-9023-a69df169c483 | legal:faq-4, legal:pcsw, legal:r-assistance, legal:r-complaint +7 more | MISSING FROM LIBRARY | — | ADD as a source (government primary page). |
| U2 | https://takeitdown.ncmec.org | legal:t-sextortion-u18, resources:takeitdown | MATCH | service: Take It Down | — |
| U3 | https://stopncii.org | legal:c-image, legal:faq-9, legal:t-ncii, resources:guide-removal +1 more | MATCH | service: StopNCII.org | — |
| U4 | https://www.facebook.com/help | legal:c-privacy, legal:faq-5, legal:t-deepfake, legal:t-doxxing +5 more | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U5 | https://www.facebook.com/hacked | legal:faq-6, legal:t-hacked, resources:guide-recovery | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U6 | https://online-d11.thedailystar.net/country/news/police-open-cell-help-female-victims-cybercrimes-1995849 | legal:faq-10, legal:r-privacy | MISSING FROM LIBRARY | — | ADD as a source (news report); a primary/gazette link is better. |
| U7 | https://b.bssnews.net/news/333144 | legal:faq-1, legal:faq-2, legal:faq-8, legal:nlaso +1 more | MISSING FROM LIBRARY | — | ADD as a source (news report); a primary/gazette link is better. |
| U8 | https://childhelplineinternational.org/bangladesh-bangladesh-child-helpline-1098 | legal:childprot, legal:r-child | MISSING FROM LIBRARY | — | ADD as a source after review, else `missing_source`. |
| U9 | https://en.prothomalo.com/bangladesh/government/5gj5obvmuw | legal:cso2025 | MISSING FROM LIBRARY | — | ADD as a source (news report); a primary/gazette link is better. |
| U10 | https://bdlaws.minlaw.gov.bd/act-details-1091.html | legal:pornography2012 | MISSING FROM LIBRARY | — | ADD as a source (official text of the Act). |
| U11 | https://bdlaws.minlaw.gov.bd | legal:children2013, legal:constitution, legal:crpc1898, legal:domestic2010 +6 more | MISSING FROM LIBRARY | — | Site root is not a source for a specific Act. Use the per-Act page, else `missing_source`. |
| U12 | https://bdlaws.minlaw.gov.bd/act-1416.html | legal:evidence2022 | MISSING FROM LIBRARY | — | ADD as a source (official text of the Act). |
| U13 | https://en.prothomalo.com/bangladesh/government/teeopu4dfv | legal:pdpo2025 | MISSING FROM LIBRARY | — | ADD as a source (news report); a primary/gazette link is better. |
| U14 | https://nlaso.gov.bd | legal:nlaso | MISSING FROM LIBRARY | — | ADD as a source (government primary page). |
| U15 | https://blast.org.bd/?p=5558 | legal:blast, legal:faq-3 | MISSING FROM LIBRARY | — | ADD as a source after review, else `missing_source`. |
| U16 | https://www.blast.org.bd | legal:blast | MISSING FROM LIBRARY | — | ADD as a source after review, else `missing_source`. |
| U17 | https://www.facebook.com/PCSW.PHQ | legal:pcsw | MISSING FROM LIBRARY | — | Official PCSW page (contact channel). ADD as a PCSW contact/source; verify with the police.portal page (U1). |
| U18 | https://www.thedailystar.net/supplements/16-days-activism-2025/news/when-danger-strikes-where-can-women-turn-4042526 | legal:helpline109, resources:emergency-999 | MISSING FROM LIBRARY | — | ADD as a source (news report); a primary/gazette link is better. |
| U19 | https://www.askbd.org/ask/2018/01/29/legal-aid | legal:ask | MISSING FROM LIBRARY | — | ADD as a source after review, else `missing_source`. |
| U20 | https://www.askbd.org | legal:ask | MISSING FROM LIBRARY | — | ADD as a source after review, else `missing_source`. |
| U21 | https://support.google.com/accounts/answer/185839 | resources:guide-2sv | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U22 | https://support.google.com/android/answer/6160491 | resources:guide-phone | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U23 | https://bangladesh.gov.bd | resources:gov-333 | MISSING FROM LIBRARY | — | ADD as a source (government primary page). |
| U24 | https://www.cirt.gov.bd | resources:cirt | MISSING FROM LIBRARY | — | ADD as a source (government primary page). |
| U25 | https://www.cirt.gov.bd/report-incident | resources:cirt | MISSING FROM LIBRARY | — | ADD as a source (government primary page). |
| U26 | https://kaanpeteroi.org/helpline-service | resources:care-counselling | CONFLICT | Kaan Pete Roi service contact: `https://findahelpline.com/countries/bd` (src TherapyRoute) | Library links a third-party directory; frontend links the official page. Prefer the official page; law/gender lead to confirm. |
| U27 | https://help.instagram.com | resources:instagram | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U28 | https://www.facebook.com/help/messenger-app | resources:messenger | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U29 | https://faq.whatsapp.com | resources:whatsapp | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U30 | https://support.tiktok.com | resources:tiktok | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U31 | https://support.google.com/youtube | resources:youtube | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U32 | https://telegram.org/faq | resources:telegram | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |
| U33 | https://help.x.com | resources:x | MISSING FROM LIBRARY | — | Platform help page (primary source for its own steps). ADD to sources if the agent should cite it; otherwise out of library scope. |

## Reproduce

```bash
python scripts/export_library.py            # needs SUPABASE_URL and SUPABASE_ANON_KEY in .env (anon key, read-only)
node --experimental-strip-types <dump.mjs> frontend <out.json>   # imports the three seed modules unchanged
```

The comparison scripts were run from a scratchpad and are not in the repo. Every verdict above can be checked by hand against `db/seed/*.json` and the seed files.
