# Law library review guide (for our law reviewer)

Thank you for reviewing. Every row you approve is shown to women in Bangladesh who are facing online abuse, often at a frightening moment. Your review is what lets us drop the "confirm with a lawyer" notice.

## How it works

1. You get `review.csv`. The project lead makes it with `python scripts/approve_rows.py --template review.csv`. It opens in Excel with Bangla intact.
   - It lists every row still marked `needs_human_review`: 80 rows across laws, steps and services.
   - The 9 priority rows come first (`priority = 1`).
2. For each row, fill in:
   - **decision**: `approved` or `rejected`;
   - **reviewer**: your name;
   - **note**: required when you reject, and helpful when you approve with a remark.
3. Leave a decision blank if you haven't reviewed that row yet. Blank rows are skipped.
4. Send the CSV back. The project lead runs `python scripts/approve_rows.py review.csv`.
   - That writes one migration file for review.
   - The lead applies it by hand. The script never writes to the database.
5. What happens to each row:
   - **Approved** rows lose the "not yet verified" notice.
   - **Rejected** rows are hidden from the app immediately. We then fix them and send them back to you.

## What to check on each law row

Open `source_url` (the official text on bdlaws.minlaw.gov.bd) next to the row.

| Check | What "pass" means |
|---|---|
| **Quote matches the section** | `quote` is copied word for word from the section named in `section` (at most 40 words; `…` marks a cut). It isn't from a neighbouring section, a repealed version or an amendment that changed it. |
| **Summary is fair** | `summary_en` / `summary_bn` says what the section says, in plain words, and no more. The conditions are kept. Examples: "only if the person is a partner or family member", "only when it is sexual harassment". It doesn't promise an outcome ("he will go to jail"). |
| **Penalty copied correctly** | `max_penalty` is copied from the text, in the text's own language, with nothing added or rounded. It is empty when the section sets no penalty. |
| **Wording is non-alarming** | It is calm and doesn't blame her. It isn't graphic. It doesn't frighten her about her *own* liability. For under-18 rows, it is suitable for a teenager to read. |
| **Right abuse type** | The row fits the type it is filed under (`type`). An empty type means "procedure / referral": it is shown for every type. |

For **step** and **service** rows, check that the advice is safe and current. Check that the phone number or link is the official one. If you can't confirm a number, reject the row with a note; don't guess.

When in doubt, **reject with a note**. A hidden row is safer than a wrong one.

## The 9 priority rows (review these first)

Each depends on a condition or an interpretation.

| # | Type | Law, section | What to decide |
|---|---|---|---|
| 1 | threats | Women and Children Repression Prevention Act 2000, s9ক | Background note on a woman's suicide caused by a deliberate act against her honour. It isn't shown in the plan. Is the wording accurate and safe for someone who may be at risk herself? |
| 2 | deepfake | Pornography Control Act 2012, s8(2) | Is an AI-made sexual image "pornography" under s2, so that s8(2) applies? |
| 3 | fake_profile | Cyber Security Act 2026, s21 | Does a fake account in someone's name fit "forgery using cyberspace" (see the explanation)? |
| 4 | stalking | Domestic Violence Act 2010, s3(খ)(আ) | Harassment as mental abuse. Does the summary make clear it applies only to a partner or family member? |
| 5 | stalking | Domestic Violence Act 2010, s11 | Who can apply to the court. Is "she, or someone on her behalf" correct? |
| 6 | stalking | Domestic Violence Act 2010, s14(ঘ) | A protection order barring contact by phone, email or any means. Is the scope right? |
| 7 | stalking | Cyber Security Act 2026, s25(1)–(3) | Does it apply to stalking only when the stalking is sexual harassment? |
| 8 | doxxing | Cyber Security Act 2026, s25(1)–(3) | Does it apply only if the exposed details are used for sexual harassment or blackmail? |
| 9 | trafficking | Human Trafficking Act 2012, s6 | Referral note only. Is "serious crime; contact police and specialist services" accurate and enough? |

Row ids are in `scripts/approve_rows.py` (`PRIORITY`) and in the CSV. See [LIBRARY_REVIEW.md](LIBRARY_REVIEW.md) for why each row was kept or dropped.
