# Leaderboard (validation)

| Model | Trained on | Input | Stage 1? | Seeds | Val macro-F1 (95% CI) | Lowest class F1 | bn / banglish / en | opus / nv / gx / team | p50 / p95 ms | Size MB | Data |
|---|---|---|---|---|---|---|---|---|---|---|---|
| M5_nemotron-3-ultra-550b-a55b | api | text_raw | no | 0 | 0.991 (0.981–0.998) | 0.962 (stalking) | 0.990 / 0.990 / 1.000 | 0.991 / 0.994 / 0.989 / – | 4,170.1 / 11,226.7 |  | Synthetic-data |
| M5_gpt-5.5 | api | text_raw | no | 0 | 0.985 (0.974–0.996) | 0.932 (unclear) | 0.981 / 0.990 / 0.986 | 0.978 / 0.987 / 1.000 / – | 2,088.5 / 5,206.9 |  | Synthetic-data |
| M4_text_raw **(winner)** | kaggle | text_raw | yes | 13/2026/42 | 0.876 (0.849–0.901) | 0.788 (unclear) | 0.896 / 0.853 / 0.884 | 0.916 / 0.829 / 0.859 / – | 36.6 / 44.0 | 1,129 | Synthetic-data |
| M3_text_raw_s2only_cpu | CPU run | text_raw | no | 13/2026/42 | 0.865 (0.837–0.889) | 0.770 (unclear) | 0.914 / 0.811 / 0.866 | 0.896 / 0.824 / 0.857 / – | 37.6 / 48.0 | 443 | Synthetic-data |
| M4_text_raw_s2only_cpu | CPU run | text_raw | no | 13/2026/42 | 0.852 (0.823–0.878) | 0.734 (unclear) | 0.886 / 0.825 / 0.829 | 0.902 / 0.786 / 0.837 / – | 36.6 / 44.0 | 1,129 | Synthetic-data |
| M1_text_raw | CPU run | text_raw | no | 0 | 0.851 (0.815–0.880) | 0.660 (unclear) | 0.862 / 0.857 / 0.796 | 0.893 / 0.795 / 0.847 / – | 1.4 / 1.7 | 2 | Synthetic-data |
| M3_text_raw (partial) | kaggle | text_raw | yes | 13/2026/42 | 0.851 (0.821–0.876) | 0.739 (stalking) | 0.916 / 0.786 / 0.833 | 0.910 / 0.781 / 0.823 / – | 37.6 / 48.0 | 443 | Synthetic-data |
| M2_text_bn_s2only (disqualified: p95) | kaggle | text_bn | no | 42 | 0.670 (0.623–0.709) | 0.640 (sextortion) | 0.911 / 0.554 / 0.274 | 0.721 / 0.601 / 0.681 / – | 358.8 / 980.7 | 444 | Synthetic-data |
| M2_text_bn_s2only_cpu (disqualified: p95) | CPU run | text_bn | no | 42 | 0.662 (0.615–0.703) | 0.624 (unclear) | 0.916 / 0.519 / 0.304 | 0.707 / 0.602 / 0.670 / – | 358.8 / 980.7 | 444 | Synthetic-data |
| M1_text_bn (disqualified: p95) | CPU run | text_bn | no | 0 | 0.657 (0.612–0.700) | 0.561 (stalking) | 0.880 / 0.533 / 0.304 | 0.719 / 0.589 / 0.626 / – | 319.8 / 896.1 | 2 | Synthetic-data |
| M3_text_bn (partial) (disqualified: p95) | kaggle | text_bn | yes | 13/2026/42 | 0.648 (0.608–0.685) | 0.565 (stalking) | 0.887 / 0.498 / 0.344 | 0.738 / 0.560 / 0.590 / – | 347.3 / 906.1 | 443 | Synthetic-data |
| M2_text_bn (disqualified: p95) | kaggle | text_bn | yes | 42 | 0.630 (0.588–0.672) | 0.581 (unclear) | 0.891 / 0.464 / 0.307 | 0.681 / 0.560 / 0.630 / – | 358.8 / 980.7 | 444 | Synthetic-data |
| M4_text_bn_s2only (disqualified: p95) | kaggle | text_bn | no | 42 | 0.618 (0.569–0.657) | 0.535 (deepfake) | 0.844 / 0.483 / 0.320 | 0.687 / 0.552 / 0.554 / – | 374.8 / 1,046.8 | 1,129 | Synthetic-data |

Validation n = 474. M5 is an API LLM reference and is not eligible.
Transformer rows: macro-F1 is the mean over seeds; the CI is a 1,000-resample bootstrap of that mean.
(partial) = imported from the auto-saved partial zip (res_M3_partial.zip); all 6 planned M3 runs are in it.
p50/p95 latency: 200 single requests (batch 1) on the laptop CPU (4 threads), including PII scrub and, for text_bn, transliteration.

## Test (evaluated once, winner + M5 reference)

| Model | Test macro-F1 (95% CI) | n | Lowest class F1 | bn / banglish / en | nv / gx |
|---|---|---|---|---|---|
| M4_text_raw | 0.826 (0.781–0.871) | 254 | 0.526 (unclear) | 0.844 / 0.814 / 0.806 | 0.828 / 0.820 |
| M5_nemotron-3-ultra-550b-a55b (reference) | 0.969 (0.947–0.988) | 254 | 0.885 (stalking) | 0.962 / 0.963 / 1.000 | 0.964 / 0.978 |
v2 (7 Dec 2026): see [v2/leaderboard_v2.csv](v2/leaderboard_v2.csv) and [v2/SELECTION.md](v2/SELECTION.md). This file is the v1 leaderboard.
