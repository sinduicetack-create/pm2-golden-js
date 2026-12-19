# 武鬥大會：對手分組、初始化與固定數值

Evidence: original 2002 Golden Win16 machine-code isolation, plus static caller and routing disassembly. Not a new GUI run, does not claim a match winner, and does not verify another festival category. Reproduce from ne-study with python festival-opponent-routing-oracle.py. The machine-readable fixture contains original guest reads and writes per opponent and both memory perturbations.

## Actual bracket route

1. Event dispatcher `5:0535` enters `28:0000`. New-bracket path `28:007C → 13BD → 147B` populates 16 slots `49DC..49FA` with IDs 1–16. ID 1 is the player's entry. Original code performs 40 swaps, consuming 80 inclusive 1–16 draws: two per swap, including no-op swaps where the two rolls agree.
2. `28:150C..1526` checks `8A6D`. Value 1 installs ID 17 (安妮塔‧卡山多拉) and value 2 installs ID 18 (溫蒂‧拉克西斯) as the player's first opponent. It overwrites that slot, not a swap. The target is the adjacent bracket mate (zero-based player index XOR 1). Other tested selector values 0, 3 and 4 leave the ordinary draw intact. Four fixed seeds × five selector cases executed in the original; all 20 match independent bracket reconstruction. The source field is also written by other upstream encounters (e.g. `69:0198/01A5/01B2/01BF`); a given playthrough's setting needs its own observed event/history.
3. Match-pair getter `32:0222` returns two competitor IDs (`7869,786B`); the NPC simulation call sites `28:0699/070B/07BB` pass through `28:1949→1993`. `1993` initializes the first ID (`4A04`), copies it to side-A store `4A12..4A2A`, then initializes the second (`4A06`) into current fields. The common ID dispatch is `28:1ED1`; id 17 goes via `1F6F→23F8`, id 18 via `1F76→2442`. Player-facing matchup routing in `28:0000` is separate (rival ID 17 returns code 0x6D; 18 returns 0x6E), not implied by the NPC-only call evidence.

## Initializer results

All 17 IDs were dispatched using the original jump table, each with two deliberately different memory inputs. Fixed IDs do not read either changing rival block and output the same values both times. The first two observed battle input words are `9CC3/9CC5`; keep these raw addresses rather than assuming the pair is a generic player-style stat set.

| ID | Original label | 9CC3 / 9CC5 |
|---|---|---|
| 2 | 赫魯斯特‧海姆曼 | 67 / 58 |
| 3 | 邦邦‧比澤羅 | 48 / 80 |
| 4 | 卡爾‧霍克斯 | 85 / 45 |
| 5 | 米亞 | 67 / 45 |
| 6 | 達姆達姆 | 55 / 60 |
| 7 | 法蘭蘇瓦‧摩雷 | 50 / 45 |
| 8 | 唐＝雷歐‧強納生 | 65 / 75 |
| 9 | 塔歐‧蘭方 | 78 / 35 |
| 10 | 卡達納‧泰拉 | 82 / 45 |
| 11 | 娜塔夏‧朵蘭普秀 | 88 / 70 |
| 12 | 莎拉姆‧納席爾 | 70 / 70 |
| 13 | 陳‧克隆 | 80 / 60 |
| 14 | 珍妮佛‧女王 | 45 / 38 |
| 15 | 巴斯魯‧哈魯巴魯 | 75 / 89 |
| 16 | 劍士雷夫德魯 | 90 / 75 |
| 17 | 安妮塔‧卡山多拉 | read 8AEB / 8AED |
| 18 | 溫蒂‧拉克西斯 | read 8AFD / 8AFF |

Full common output order `9CAB,9CAD,9CD5,9CC3,9CC5,9CC7,9CD9,9CCF,9CD1,9CD3,9CD7`. ID17 copies sequential `8AE5..8AF5` into those destinations except `9CD9=15` and `9CD7=9999`. ID18 copies sequential `8AF7..8B07` except `9CD9=10` and `9CD7=9999`. Thus ten monthly ratings are not ten fields in one contestant; some come from different contestants or workflows. An NPC setup trace is not proof that the original window actually opened the player's festival match.


### Player-facing handoff

The player-facing path is now also verified in isolation for all 17 IDs twice: the event code 0x6D or 0x6E from `28:04DE / 04EA` reaches `5:0599 / 059D`. `5:05ED → 120:000B` stores battle type 1 and opponent ID at `65AA/65AC`, then `120:0237 → 116:0A06` dispatches the separate player-side case. ID 17 starts at `116:1A3F`, ID 18 at `116:1B22`. The paired fields are transferred at `116:1A75/1A78,1A7B/1A7E` and `116:1B58/1B5B,1B5E/1B61`. The nine source words are the same on both paths, but the first two go to `9CDB/9CDD` in the player-facing initializer. The 15 fixed pairs agree between the routes; a distinct parameter does not always agree (ID 10: player `9CD7=9999`, NPC `9CD7=999`). Four separate executions of `28:1993` with swapped dynamic/fixed IDs also reproduced both sides' result arrays exactly. No battle winner or native GUI entrance is claimed.
