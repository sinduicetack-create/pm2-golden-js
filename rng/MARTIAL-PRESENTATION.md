# Martial tournament presentation (B8)

The motion module is independent of battle math and never touches the decision RNG. The player is atlas 1 on the right; the selected opponent is atlas 2 on the left.

- Segment 120 dispatches neutral 10A0, enemy physical 10BC, enemy magic 10D8, player physical 10F9, player magic 1115, player win 1136 and enemy win 1152. The isolated oracle executes the original 2A8B timer and 30:14D4 argument producer with 116:0A06 and 116:30D5 enemy initialization.
- 476 native probes (17 opponents × 7 entries × 4 outcome states), 7,816 recorded ticks. Data contains atlas slots, draw coordinates, tile indexes, draw order and native sound cue numbers. It contains no asset bytes or game dialogue. Each clip begins from a consistent original opening state; this does not capture continuous idle drift between actions or measure original milliseconds.
- Original resource directory resolves the B001A–F and B002–B018 pictures and masks. The player's atlas selection reads DS:7E1D; IDs 11–15 pick alternatives to B001A. Opponent sprite atlases are 640 pixels across and have one or two 80px-tall rows. Local inspection checked that all recorded tile indexes fit the original asset dimensions.
- Rank painter 24:081E draws SSSHOU/SSSHOUM at (120,162) and (328,162), with SMOJI01/02 + masks at (148,182) and (356,182). Ceremony 24:02CD requests G26, with 3,000G/1,000G for champion/runner-up; no prize is reapplied by the presentation. Original dialogue or face sequence and full award-stage timing are not reproduced here.
- The original code ran in isolation, with OS drawing and sound services intercepted. This is not an original-window launch or Safari/iPad acceptance.

## API

- martialAtlases(opponent,equippedId): local ISO atlas stems.
- martialMotionFrames(key,opponent,outcome): original 640×480 pixel draw arguments and sound cues per tick; negative sprite frame numbers are omitted, as in 30:14D4.
- martialRoundPresentation(stages,opponent): maps existing battle stage records to original clips without changing rules.
- compositeMartialTick(scene,atlases,draws): creates a fresh RGBA frame from locally loaded, already decoded and masked atlas data.
- martialAwardPresentation(rank): original cue, panel mask and label references, plus existing purse design.
