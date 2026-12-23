# Scene music dispatch — Golden Edition

The app reads music from the player's selected ISO or local personal HTML; the repository contains no music. Browser cues are transient and never modify the game seed or replay saves.

| Scene | Cue | Source and browser scope |
|---|---|---|
| Home, town, church, castle | G04–G08; G10; G11; G09 | Original seasonal home and severe physical-condition override. Town sale screens use the same G10, not a new track; church return restores town. |
| Work / lessons | G12 / G13 | Original 15:078B / 15:0732 after schedule category selection. In Edge the playback follows an actual optional activity animation, not a catalogue preview, and restores the currently displayed scene after the clip, sequence or skip. |
| Expedition map / ordinary encounter / special encounter / active battle | G14 / G16 / G15 / G17 | Map from 14:08DC and 15:0386; encounter openers 50:0265 and 51:036F; battle switch 50:0F50 / 51:1177 and verified boss variants. Closing or finishing an encounter returns to map cue. Expedition home return invokes the original style stop, then home selection (14:1782 / 178C). |
| Dragon or guardian audience; daily duel | G29, then G17 in expedition combat; G29 then G23 in daily duel | Regional dragon introduction at 71:0297, West ruins 75:0812, north guardian 79:053C. These are not one generic battle track. |
| Rest / coastal vacation / mountain vacation / coast spirit | G20 / G18 / G19 / G27 | Pure dispatcher available. Original 118:00A3 and 119:0302 destination branch, 119:0BB9 for spirit. The release interface plays the verified cues over a brief itinerary receipt, then restores the next scene. This does not reproduce the original travel animation or its native timing. |
| Harvest events | G06 registration, G21/G22/G23/G24/G25, G26 awards | Existing art/dance/cooking interlude still stops the active cue; martial post phase starts G26 (24:02CF). |
| Home jester visit | G28 | 63:0084 stops home, 63:00BF starts G28 after entrance line, 63:0051 restores home. Cue-only explicit entrance mode can represent the silent opening; browser phase presentation uses its main G28 cue. |
| Ordinary career, F7 special, final review | G30, G02, G31 | Original ordinary pathways 86:18F1 / 87:005D or 0467 start G30 after assessor and return event 0x5D to 113:16C6. F7 retains G02. Final credits G31 at 88:0121; browser replays the original local credit rows after the recap. Returning to the ending restores G30 (or the existing F7 track). |

Native validation: exact NE relocations and immediate parameters, plus original machine-code branch execution for work/class, holiday destination and rest selection. Native timer durations and uncommon conditional dialogue transitions were not inferred from numeric track IDs. Existing playback opening G01/G02/G03 and manual listening remain independent of the scene controller.

Run python rng/check-scene-music-local.py for the local Golden NE verifier. Run node webtest/check-scene-bgm.cjs with the original ISO and optional --mobile or --visible for the offline Edge playback check. It builds a temporary page instead of overwriting tracked HTML.
