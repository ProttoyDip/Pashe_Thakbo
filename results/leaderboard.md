# Leaderboard (validation)

| Model | Trained on | Input | Stage 1? | Seeds | Val macro-F1 (95% CI) | Lowest class F1 | bn / banglish / en | opus / nv / gx / team | p95 ms | Size MB | Data |
|---|---|---|---|---|---|---|---|---|---|---|---|
| M5_nemotron-3-ultra-550b-a55b | api | text_raw | no | 0 | 0.991 (0.981–0.998) | 0.962 (stalking) | 0.990 / 0.990 / 1.000 | 0.991 / 0.994 / 0.989 / – | 11226.700 |  | Synthetic-data |
| M5_gpt-5.5 | api | text_raw | no | 0 | 0.985 (0.974–0.996) | 0.932 (unclear) | 0.981 / 0.990 / 0.986 | 0.978 / 0.987 / 1.000 / – | 5206.900 |  | Synthetic-data |
| M3_text_raw_s2only_cpu **(winner)** | CPU run | text_raw | no | 13/2026/42 | 0.865 (0.837–0.889) | 0.770 (unclear) | 0.914 / 0.811 / 0.866 | 0.896 / 0.824 / 0.857 / – | 70.800 | 443.400 | Synthetic-data |
| M4_text_raw_s2only_cpu | CPU run | text_raw | no | 13/2026/42 | 0.852 (0.823–0.878) | 0.734 (unclear) | 0.886 / 0.825 / 0.829 | 0.902 / 0.786 / 0.837 / – | 64.400 | 1129.300 | Synthetic-data |
| M1_text_raw | CPU run | text_raw | no | 0 | 0.851 (0.815–0.880) | 0.660 (unclear) | 0.862 / 0.857 / 0.796 | 0.893 / 0.795 / 0.847 / – | 3.400 | 2.400 | Synthetic-data |
| M2_text_bn_s2only_cpu (disqualified: p95) | CPU run | text_bn | no | 42 | 0.662 (0.615–0.703) | 0.624 (unclear) | 0.916 / 0.519 / 0.304 | 0.707 / 0.602 / 0.670 / – | 1504.100 | 443.600 | Synthetic-data |
| M1_text_bn (disqualified: p95) | CPU run | text_bn | no | 0 | 0.657 (0.612–0.700) | 0.561 (stalking) | 0.880 / 0.533 / 0.304 | 0.719 / 0.589 / 0.626 / – | 2214.400 | 2.100 | Synthetic-data |

Validation n = 474. M5 is an API LLM reference and is not eligible.
Transformer rows: macro-F1 is the mean over seeds; the CI is a 1,000-resample bootstrap of that mean.
p95 latency: 200 single requests on the laptop CPU (4 threads), including PII scrub and, for text_bn, transliteration.