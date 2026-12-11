# Voice input: WER on 10 fictional clips

Model: faster-whisper `small`, int8, CPU, beam 1, VAD on; language hint from the script. Fictional scripts only (eval/voice/scripts.json); clips kept outside the repo. An internal check, not a benchmark.

| Clip | Lang | Transcript | WER | CER | Crisis check | ms |
|---|---|---|---|---|---|---|
| bn1 | bn | not recorded |  |  |  |  |
| bn2 | bn | not recorded |  |  |  |  |
| bn3 | bn | not recorded |  |  |  |  |
| bn4 | bn | not recorded |  |  |  |  |
| bl1 | bn | not recorded |  |  |  |  |
| bl2 | bn | not recorded |  |  |  |  |
| bl3 | bn | not recorded |  |  |  |  |
| en1 | en | Someone made a fake video of my face and is sharing it in a group. | 0.00 | 0.00 | - | 5157 |
| en2 | en | My ex keeps tracking where I go and posts my address online. | 0.00 | 0.00 | - | 2450 |
| en3 | en | I want to kill myself tonight. | 0.00 | 0.00 | yes | 2373 |

- **en** pooled over 3 clips: WER 0.00, CER 0.00
- Not recorded yet: bn1, bn2, bn3, bn4, bl1, bl2, bl3 (a person reads the script; see the file header).
