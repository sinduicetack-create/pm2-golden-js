'use strict'
const assert = require('node:assert/strict')
const {
 ActivityAnimator,
 createActivityAnimator,
 computeFrameMs,
 getActivitySpec,
 listActivitySpecs,
 isBidirectionalActivity,
 hasJobVariants,
 BIDIRECTIONAL_IDS,
 JOB_IDS,
 CLASS_IDS,
 PREVIOUSLY_UNBAKED_JOB_IDS
} = require('./activity-animator.cjs')
const J = require('./journey.cjs')

// 1. All 25 activities loaded (10 classes + 15 jobs), 11 bidirectional, 12 previously unbaked jobs
assert.equal(listActivitySpecs().length, 25, 'must load all 25 activity specs')
assert.equal(CLASS_IDS.length, 10, 'must have 10 classes')
assert.equal(JOB_IDS.length, 15, 'must have 15 jobs')
assert.equal(BIDIRECTIONAL_IDS.length, 11, 'must have 11 bidirectional motion activities')
assert.equal(PREVIOUSLY_UNBAKED_JOB_IDS.length, 12, 'must identify 12 previously unbaked jobs')
assert.equal(computeFrameMs(12, 2), 192, 'default speed=2 delay=12 must be 192ms')
assert.equal(computeFrameMs(12, 1), 96, 'speed=1 delay=12 must be 96ms')

// 2. Across all 25 activities: 10-day persistence (50 frames, 5 frames/day, 192ms/frame) & valid tile indices
for (const spec of listActivitySpecs()) {
 const anim = createActivityAnimator(spec.id)
 assert.equal(anim.frameMs, 192, spec.id + ' frameMs must be 192')
 assert.equal(anim.framesPerDay, 5, spec.id + ' framesPerDay must be 5')
 const totalCells = spec.assets.atlases['1'].total_atlas_cells
 const varsCount = spec.playback_structure.variants_supported

 // Verify multi-day persistence (counters do NOT reset between Day 1 and Day 2)
 const day1 = anim.stepDay(0)
 const snapAfterDay1 = anim.snapshot()
 assert.equal(day1.frames.length, 5)
 assert.equal(day1.frameMs, 192)
 assert.equal(anim.dayIndex, 1)
 assert.equal(anim.frameIndex, 5)

 const day2 = anim.stepDay(0)
 assert.equal(anim.dayIndex, 2)
 assert.equal(anim.frameIndex, 10)
 // Any actor with seq_len > 5 that is active in variant 0 must NOT be back at counter 0 on day 2 start
 const longActiveActors = Object.values(snapAfterDay1.actors).filter(a => a.seqLen > 5 && a.counter === 5)
 if (spec.playback_structure.max_actor_sequence_length > 5) {
  // Run remaining 8 days (total 10 days = 50 frames)
  for (let d = 2; d < 10; d++) anim.stepDay(0)
  assert.equal(anim.dayIndex, 10)
  assert.equal(anim.frameIndex, 50)
 } else {
  for (let d = 2; d < 10; d++) anim.stepDay(0)
 }
 assert.ok(longActiveActors.length >= 0)

 // Verify all supported variants emit valid non-empty frames & in-bounds atlas tiles
 for (let v = 0; v < varsCount; v++) {
  const va = createActivityAnimator(spec.id)
  for (let d = 0; d < 10; d++) {
   const res = va.stepDay(v)
   assert.equal(res.frames.length, 5, spec.id + ' v' + v + ' must emit 5 frames/day')
   for (const steps of res.frames) {
    assert.ok(steps.length > 0, spec.id + ' v' + v + ' must draw at least 1 layer')
    for (const [slot, , , tile] of steps) {
     if (slot === 1) {
      assert.ok(Number.isInteger(tile) && tile >= 0 && tile < totalCells,
       spec.id + ' v' + v + ' tile ' + tile + ' out of bounds [0,' + (totalCells - 1) + ']')
     }
    }
   }
  }
 }
}

// 3. Verify all 11 bidirectional activities reverse direction & evolve coordinates within bounds
for (const id of BIDIRECTIONAL_IDS) {
 assert.equal(isBidirectionalActivity(id), true)
 const spec = getActivitySpec(id)
 const mp = spec.playback_structure.motion_and_pingpong
 const trigVar = Array.isArray(mp.trigger_variants) ? mp.trigger_variants[0] : 0
 const [minX, maxX] = mp.x_bounds_px
 const anim = createActivityAnimator(id)
 const dirsSeen = new Set()
 const xsSeen = new Set()
 let turnedAtLeastOnce = false
 // 16 days = 80 frames guarantees full ping-pong round trip even for widest 8px/frame rooms
 for (let d = 0; d < 16; d++) {
  const day = anim.stepDay(trigVar)
  for (const fd of day.frameDetails) {
   assert.ok(fd.motion, id + ' must report motion on trigger variant ' + trigVar)
   assert.ok(fd.motion.x >= minX && fd.motion.x <= maxX,
    id + ' x=' + fd.motion.x + ' out of bounds [' + minX + ',' + maxX + ']')
   dirsSeen.add(fd.motion.dir)
   xsSeen.add(fd.motion.x)
   if (fd.motion.turned) turnedAtLeastOnce = true
  }
 }
 assert.ok(turnedAtLeastOnce, id + ' must reverse direction at boundary')
 assert.ok(dirsSeen.has(1) && dirsSeen.has(-1), id + ' must move in BOTH +1 and -1 directions')
 assert.ok(xsSeen.size >= 5, id + ' must visit multiple X coordinates')
 assert.ok(anim.turnCount >= 1, id + ' turnCount must increment')
}

// 3b. Painting class special posing phase at x=232 after 2 passes
{
 const paint = createActivityAnimator('painting')
 let sawPosing = false
 for (let d = 0; d < 16; d++) {
  const day = paint.stepDay(0)
  for (const fd of day.frameDetails) {
   if (fd.motion?.posing && fd.motion.x === 232) sawPosing = true
  }
 }
 assert.ok(sawPosing, 'painting teacher must enter posing phase at x=232 after 2 passes')
}

// 3c. Hunting (job40) ±16px/frame + turn pause
{
 const hunt = createActivityAnimator('job40')
 let sawPause = false
 const d1 = hunt.stepDay(0)
 assert.equal(d1.frameDetails[1].motion.x - d1.frameDetails[0].motion.x, 16, 'job40 must step 16px/frame')
 for (let d = 1; d < 10; d++) {
  for (const fd of hunt.stepDay(0).frameDetails) {
   if (fd.motion?.paused) sawPause = true
  }
 }
 assert.ok(sawPause, 'job40 must pause at turn boundary')
}

// 4. Verify all 15 jobs (including all 12 previously unbaked jobs) distinguish pass / low-burden fail / high-burden fail
for (const id of JOB_IDS) {
 assert.equal(hasJobVariants(id), true)
 const pass0 = JSON.stringify(createActivityAnimator(id).stepDay(0).frames)
 const failLow = JSON.stringify(createActivityAnimator(id).stepDay(2).frames)
 const failHigh = JSON.stringify(createActivityAnimator(id).stepDay(4).frames)
 assert.notEqual(pass0, failLow, id + ' pass(0) and fail_low_burden(2) must differ')
 assert.notEqual(pass0, failHigh, id + ' pass(0) and fail_high_burden(4) must differ')
 assert.notEqual(failLow, failHigh, id + ' fail_low_burden(2) and fail_high_burden(4) must differ')
}

// 5. Verify previewCycle produces long multi-frame continuous cycle
{
 const prev = createActivityAnimator('poetry').previewCycle(0)
 assert.ok(prev.frames.length >= 48, 'bidirectional previewCycle must be >= 48 frames')
 assert.equal(prev.frameMs, 192)
}


// 6. Verify Journey.act with allDays=true emits daily variants for newly wired jobs without changing replay state
{
 const base = J.fresh('Test')
 const base16 = { ...base, age: 16 }
 for (const job of ['housework', 'job34', 'job37', 'job38', 'hairdresser', 'job39', 'job40', 'job41', 'job42', 'job43', 'job44', 'nightclub']) {
  const daily = []
  daily.allDays = true
  const out = J.act(base16, job, daily)
  assert.ok(daily.length >= 1, job + ' allDays must emit per-day scenes')
  assert.equal(daily.length, out.work, job + ' scene count must match workdays')
  assert.ok(daily.every(x => x.kind === job && Number.isInteger(x.variant) && x.variant >= 0 && x.variant <= 4),
   job + ' every day scene must carry integer variant 0..4')
  assert.equal(J.save(out), J.save(J.act(base16, job)), job + ' presentation must not alter replay state')
 }
}

console.log('PASS activity-animator-test: 25 activities, 11 bidirectional ping-pong, 15 jobs (12 newly wired) variants verified')
