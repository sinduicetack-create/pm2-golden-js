# Load-to-first-clamp regression (Golden Collection PM2)

Run `node rng/load-first-clamp-regression.cjs` from PM2-Job-PoC. This runs the existing public-facing read-only GNX parser on the isolated F105 fixture, checks earlier native captures, and traces small original-instruction windows in Unicorn. No original process is opened, no save is written, and the fixture hash is checked before and after.

| Phase | Stamina | Intelligence | Morality (signed) | Aggregate | Cooking base |
| --- | ---: | ---: | ---: | ---: | ---: |
| Raw loaded state | 1000 | 999 | -1 | 1000 | 140 |
| First observed 0–999 normalization | 999 | 999 | 0 | 999 | 140 |

The parser still preserves all 8192 bytes and returns the underlying unsigned morality word 65535; the regression explicitly projects it to a signed test value rather than changing the parser contract. In the native trace the date stays 1210/1/2. Guest loader `21:25DF` restores the fields; the observed clamps hit aggregate first at `12:0B82` while stamina remains 1000, then stamina at the same helper, and finally the morality floor at `12:0B93`. Partial guest writes and sampled frame timestamps come from separate observer clocks and are not treated as instruction synchronization. No schedule advancement is observed; the exact GUI trigger and first non-normalizer reader were not captured by the write watch.

The isolated read watch confirms the aggregate computation reads 1000 at `12:015A`, and the stamina comparator reads 1000 at `12:0B7A` before writing 999. Reentry (a test, not a second call attributed to the native load) reads 999. In a **separate** original poetry-decision probe, controlled rolls [500,0] with fatigue=500 pass when stamina is raw 1000 (half=500) but fail under normalized stamina 999 (half=499). Therefore read/settle ordering matters, but the poem probe is not evidence that any lesson runs before native clipping after load. Keep the importer raw, and invoke general normalization only at the supported simulation phase.

Outputs: `rng/load-first-clamp-regression.json`, `ne-study/load-first-clamp-reader-oracle.py`.
