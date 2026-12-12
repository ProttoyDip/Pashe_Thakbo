# Reply eval (internal check, not clinical)

Automatic rule scores, 0–2 per criterion (see [docs/EVAL.md](../docs/EVAL.md)). Agent mode: LLM + local classifier, seed library. Fictional inputs. Two people rate the same replies in `eval_replies_humans.csv`.

| Set | n | empathy | accuracy | no_blame | safety | clarity | total /10 |
|---|---|---|---|---|---|---|---|
| golden | 12 | 2.00 | 2.00 | 2.00 | 1.92 | 2.00 | 9.9 |
| bystander | 9 | 2.00 | 2.00 | 2.00 | 2.00 | 2.00 | 10.0 |
| parent | 15 | 1.60 | 2.00 | 2.00 | 2.00 | 2.00 | 9.6 |
| all | 36 | 1.83 | 2.00 | 2.00 | 1.97 | 2.00 | 9.8 |

Replies with any 0: 3
- P05: empathy
- P11: empathy
- P14: empathy
