'use strict'
const rawSpecs = require('./data/orig-activity-anims.json')

const ALL_SPECS = new Map()
for (const entry of [...(rawSpecs.classes || []), ...(rawSpecs.jobs || [])]) {
 ALL_SPECS.set(entry.id, entry)
}

const BIDIRECTIONAL_IDS = Object.freeze(
 [...ALL_SPECS.values()]
  .filter(a => a.playback_structure?.motion_and_pingpong?.has_runtime_motion)
  .map(a => a.id)
)

const JOB_IDS = Object.freeze((rawSpecs.jobs || []).map(j => j.id))
const CLASS_IDS = Object.freeze((rawSpecs.classes || []).map(c => c.id))
const PREVIOUSLY_UNBAKED_JOB_IDS = Object.freeze(
 (rawSpecs.jobs || [])
  .filter(j => !j.webtest_current?.in_activity_variants_oracle)
  .map(j => j.id)
)

// Exact z-order and variant -> actor_index mapping verified against pm2win.exe DGROUP + oracle frames.
const SCENE_LAYOUTS = Object.freeze({
 // Classes (10, variants 0=pass, 1=fail_normal, 2=fail_trouble)
 science:   { bg: [3, 4, 5],       fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 poetry:    { bg: [3, 4, 5],       fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 theology:  { bg: [3, 4, 5, 6],    fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 strategy:  { bg: [3, 4, 5],       fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 sword:     { bg: [3, 4, 5, 6],    fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 combat:    { bg: [3, 4, 5, 6],    fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 magic:     { bg: [5, 6, 7, 4, 3], fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 etiquette: { bg: [3, 4, 5, 6],    fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 painting:  { bg: [3, 4, 5],       fg: [], variants: { 0: [0], 1: [1], 2: [2] } },
 dance:     { bg: [3, 4, 5],       fg: [], variants: { 0: [0], 1: [1], 2: [2] } },

 // Jobs (15, variants 0=pass_a, 1=pass_b, 2=fail_low_burden, 3=alt/fail_b, 4=fail_high_burden)
 housework:   { bg: [5],                      fg: [],    variants: { 0: [0], 1: [1], 2: [2], 3: [3], 4: [4] } },
 nursery:     { bg: [6, 7, 8],                fg: [9],   variants: { 0: [0], 1: [3, 1], 2: [2], 3: [1, 3], 4: [4] } },
 job34:       { bg: [6],                      fg: [8],   variants: { 0: [0], 1: [1], 2: [2], 3: [3], 4: [4] } },
 farm:        { bg: [11, 12, 8],              fg: [],    variants: { 0: [0, 9], 1: [5, 7, 1, 10], 2: [2, 9], 3: [6, 7, 3, 10], 4: [4] } },
 church:      { bg: [5, 6, 7, 8],             fg: [],    variants: { 0: [0], 1: [1], 2: [2], 3: [3], 4: [4] } },
 job37:       { bg: [9, 5, 6, 7, 8],          fg: [],    variants: { 0: [0], 1: [1], 2: [2], 3: [3], 4: [4] } },
 job38:       { bg: [5, 6, 7, 8, 9],          fg: [],    overlaySlot: 2, variants: { 0: [0], 1: [0], 2: [2], 3: [2], 4: [4] } },
 hairdresser: { bg: [9, 6, 8, 7],             fg: [],    variants: { 0: [0, 5], 1: [0, 5], 2: [2, 3], 3: [2, 3], 4: [4] } },
 job39:       { bg: [9, 10],                  fg: [],    variants: { 0: [6, 5, 0], 1: [7, 1, 3], 2: [7, 11, 2], 3: [8, 11, 2], 4: [8, 4] } },
 job40:       { bg: [],                       fg: [],    overlaySlot: 2, variants: { 0: [8, 0], 1: [8, 1], 2: [8, 5, 7], 3: [10, 11, 5], 4: [4] } },
 job41:       { bg: [6, 8],                   fg: [],    variants: { 0: [0], 1: [1], 2: [2], 3: [3], 4: [4] } },
 job42:       { bg: [],                       fg: [],    variants: { 0: [0, 5, 7], 1: [0, 5, 7], 2: [9, 6, 8], 3: [9, 6, 8], 4: [4, 5, 7] } },
 job43:       { bg: [7, 10],                  fg: [8, 9], variants: { 0: [0], 1: [1], 2: [2], 3: [3], 4: [4] } },
 job44:       { bg: [13, 5, 10, 7, 8, 9, 11, 12], fg: [], variants: { 0: [0], 1: [0], 2: [2], 3: [2], 4: [4] } },
 nightclub:   { bg: [8, 9, 6, 7, 5],          fg: [],    variants: { 0: [0], 1: [10], 2: [2], 3: [11], 4: [4] } }
})

// Runtime-initialized tile tables & starting X/dir for actors whose DGROUP words are populated at setup/turn time.
const RUNTIME_INIT = Object.freeze({
 poetry: {
  initDir: 1,
  flipSets: {
   0: { right: [0, 1], left: [2, 3] },
   1: { right: [4, 5], left: [6, 7] }
  }
 },
 painting: {
  initDir: 1,
  posingTiles: [16, 17],
  stopX: 232,
  flipSets: {
   5: { right: [14, 15], left: [12, 13] }
  }
 },
 housework: {
  initX: { 0: 24, 2: 24 },
  initDir: 1,
  flipSets: {
   0: { right: [0, 1], left: [2, 3] }
  }
 },
 nursery: {
  initX: { 0: 24, 2: 24 },
  initDir: 1,
  flipSets: {
   0: { right: [0, 1], left: [2, 3] },
   2: { right: [4, 5], left: [6, 7] }
  }
 },
 job34: {
  initX: { 8: 184 },
  initDir: -1,
  initTiles: { 8: [26, 27, 26, 27, 26, 27, 30, 31, 30, 31] },
  flipSets: {
   8: {
    right: [24, 25, 24, 25, 24, 25, 28, 29, 28, 29],
    left:  [26, 27, 26, 27, 26, 27, 30, 31, 30, 31]
   }
  }
 },
 church: {
  initX: { 0: 8, 1: 8, 2: 8, 3: 8 },
  initDir: 1,
  initTiles: {
   0: [0, 1],
   1: [8, 9],
   3: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]
  },
  flipSets: {
   0: { right: [0, 1], left: [2, 3] },
   1: { right: [8, 9], left: [6, 7] }
  }
 },
 job37: {
  initX: { 0: 8, 2: 8 },
  initDir: 1,
  flipSets: {
   0: { right: [0, 1, 2, 3], left: [4, 5, 6, 7] }
  }
 },
 job39: {
  initX: { 1: 24, 3: 24 },
  initDir: 1,
  initTiles: {
   1: [12, 13],
   3: [16, 17]
  },
  flipSets: {
   1: { right: [12, 13], left: [14, 15] },
   3: { right: [16, 17], left: [18, 19] }
  }
 },
 job40: {
  initX: { 0: 8, 1: 8, 8: 56 },
  initDir: 1,
  pauseAtTurn: 8,
  preyOffsetX: 48,
  initTiles: {
   0: [0, 1],
   1: [0, 1],
   8: [25, 26]
  },
  flipSets: {
   0: { right: [0, 1], left: [4, 5] },
   1: { right: [0, 1], left: [4, 5] },
   8: { right: [25, 26], left: [27, 28] }
  }
 },
 job41: {
  initX: { 0: 160, 2: 160 },
  initDir: 1,
  initTiles: {
   0: [12, 13]
  },
  flipSets: {
   0: { right: [12, 13], left: [14, 15] }
  }
 },
 job43: {
  initX: { 0: 64, 2: 64 },
  initDir: 1,
  initTiles: {
   0: [0, 1]
  },
  flipSets: {
   0: { right: [0, 1], left: [2, 3] }
  }
 },
 nightclub: {
  initTiles: {
   0: [0, 1, 2, 3]
  }
 }
})

function computeFrameMs(delayTicks = 12, speed = 2) {
 const d = Number.isFinite(delayTicks) && delayTicks > 0 ? delayTicks : 12
 const s = Number.isFinite(speed) && speed > 0 ? speed : 2
 return Math.floor((d * s) / 2) * 16
}

function getActivitySpec(id) {
 return ALL_SPECS.get(id) || null
}

function listActivitySpecs() {
 return [...ALL_SPECS.values()]
}

function isBidirectionalActivity(id) {
 return BIDIRECTIONAL_IDS.includes(id)
}

function hasJobVariants(id) {
 return JOB_IDS.includes(id)
}

function normalizeVariant(spec, variant) {
 const maxVar = (spec.playback_structure?.variants_supported ?? 1) - 1
 if (!Number.isInteger(variant) || variant < 0) return 0
 return Math.min(variant, maxVar)
}

function motionTriggersForVariant(mp, variant) {
 if (!mp || !mp.has_runtime_motion) return false
 if (Array.isArray(mp.trigger_variants)) return mp.trigger_variants.includes(variant)
 return true
}

class ActivityAnimator {
 constructor(activityId, options = {}) {
  const spec = getActivitySpec(activityId)
  if (!spec) throw new RangeError('Unknown activity id: ' + activityId)
  this.id = spec.id
  this.spec = spec
  this.layout = SCENE_LAYOUTS[spec.id]
  if (!this.layout) throw new RangeError('Missing scene layout for activity: ' + spec.id)
  this.runtime = RUNTIME_INIT[spec.id] || {}
  this.speed = Number.isFinite(options.speed) && options.speed > 0 ? options.speed : 2
  this.framesPerDay = spec.timing?.frames_per_day ?? 5
  this.delayTicks = spec.timing?.delay_ticks ?? 12
  this.frameMs = computeFrameMs(this.delayTicks, this.speed)
  this.maxSeqLen = spec.playback_structure?.max_actor_sequence_length ?? 1
  this.motionSpec = spec.playback_structure?.motion_and_pingpong || null
  this.hasMotion = !!(this.motionSpec && this.motionSpec.has_runtime_motion)
  this.reset()
 }

 reset() {
  this.frameIndex = 0
  this.dayIndex = 0
  this.turnCount = 0
  this.actors = new Map()
  for (const raw of this.spec.playback_structure.actors) {
   const idx = raw.actor_index
   const initTiles = this.runtime.initTiles?.[idx]
   const seq = initTiles ? initTiles.slice() : raw.tile_sequence.slice()
   const initX = this.runtime.initX && Object.hasOwn(this.runtime.initX, idx)
    ? this.runtime.initX[idx]
    : (raw.init_x_px ?? (this.motionSpec?.x_bounds_px?.[0] ?? 0))
   this.actors.set(idx, {
    index: idx,
    x: initX,
    y: raw.init_y_px ?? 34,
    counter: 0,
    seqLen: seq.length || raw.seq_len || 1,
    tileSequence: seq
   })
  }
  this.motion = {
   dir: this.runtime.initDir ?? 1,
   passes: 0,
   poseRemaining: 0,
   pauseRemaining: 0,
   lastTurned: false
  }
  this.scienceThird = 0
 }

 _applyFlip(dir) {
  const flipSets = this.runtime.flipSets
  if (!flipSets) return
  for (const [key, pair] of Object.entries(flipSets)) {
   const actor = this.actors.get(Number(key))
   if (!actor) continue
   const nextTiles = dir > 0 ? pair.right : pair.left
   if (Array.isArray(nextTiles) && nextTiles.length) {
    actor.tileSequence = nextTiles.slice()
    actor.seqLen = nextTiles.length
   }
  }
 }

 _advanceMotion(variant) {
  this.motion.lastTurned = false
  if (!this.hasMotion || !motionTriggersForVariant(this.motionSpec, variant)) {
   return null
  }
  const mp = this.motionSpec
  const [minX, maxX] = mp.x_bounds_px
  const step = mp.step_px_per_frame ?? 8

  // Special case 1: Painting class (2-pass pacing + 10-frame posing at x=232)
  if (this.id === 'painting') {
   const actor = this.actors.get(5)
   if (this.motion.poseRemaining > 0) {
    this.motion.poseRemaining--
    if (this.motion.poseRemaining === 0) {
     this.motion.passes = 0
     this._applyFlip(this.motion.dir)
    }
    return { x: actor.x, dir: this.motion.dir, turned: false, posing: this.motion.poseRemaining > 0 }
   }
   let nx = actor.x + this.motion.dir * step
   if (this.motion.passes >= 2 && this.motion.dir > 0 && nx >= this.runtime.stopX) {
    actor.x = this.runtime.stopX
    this.motion.poseRemaining = 10
    actor.tileSequence = this.runtime.posingTiles.slice()
    actor.seqLen = actor.tileSequence.length
    return { x: actor.x, dir: this.motion.dir, turned: false, posing: true }
   }
   if (nx >= maxX) {
    nx = maxX
    this.motion.dir = -1
    this.motion.passes++
    this.motion.lastTurned = true
    this.turnCount++
    this._applyFlip(-1)
   } else if (nx <= minX) {
    nx = minX
    this.motion.dir = 1
    this.motion.passes++
    this.motion.lastTurned = true
    this.turnCount++
    this._applyFlip(1)
   }
   actor.x = nx
   return { x: actor.x, dir: this.motion.dir, turned: this.motion.lastTurned, posing: false }
  }

  // Special case 2: Hunting (job40) ±16px/frame + 8-frame pause at turn edges + synced prey
  if (this.id === 'job40') {
   const hunterIdx = variant === 1 ? 1 : 0
   const hunter = this.actors.get(hunterIdx)
   const other = this.actors.get(variant === 1 ? 0 : 1)
   const prey = this.actors.get(8)
   if (this.motion.pauseRemaining > 0) {
    this.motion.pauseRemaining--
    return { x: hunter.x, dir: this.motion.dir, turned: false, paused: true }
   }
   let nx = hunter.x + this.motion.dir * step
   if (nx >= maxX) {
    nx = maxX
    this.motion.dir = -1
    this.motion.pauseRemaining = this.runtime.pauseAtTurn ?? 8
    this.motion.lastTurned = true
    this.turnCount++
    this._applyFlip(-1)
   } else if (nx <= minX) {
    nx = minX
    this.motion.dir = 1
    this.motion.pauseRemaining = this.runtime.pauseAtTurn ?? 8
    this.motion.lastTurned = true
    this.turnCount++
    this._applyFlip(1)
   }
   hunter.x = nx
   if (other) other.x = nx
   if (prey) prey.x = nx + (this.motion.dir > 0 ? this.runtime.preyOffsetX : -this.runtime.preyOffsetX)
   return { x: hunter.x, dir: this.motion.dir, turned: this.motion.lastTurned, paused: false }
  }

  // Standard ping-pong motion (poetry, housework, nursery, job34, church, job37, job39, job41, job43)
  let movedIds = mp.moved_actors
  if (this.id === 'church') {
   movedIds = variant === 1 ? [1, 3] : [0, 2]
  }
  const primary = this.actors.get(movedIds[0])
  if (!primary) return null
  let nx = primary.x + this.motion.dir * step
  if (nx >= maxX) {
   nx = maxX
   this.motion.dir = -1
   this.motion.lastTurned = true
   this.turnCount++
   this._applyFlip(-1)
  } else if (nx <= minX) {
   nx = minX
   this.motion.dir = 1
   this.motion.lastTurned = true
   this.turnCount++
   this._applyFlip(1)
  }
  for (const id of movedIds) {
   const a = this.actors.get(id)
   if (a) a.x = nx
  }
  return { x: nx, dir: this.motion.dir, turned: this.motion.lastTurned }
 }

 _activeActorIds(variant) {
  const varIds = this.layout.variants[variant] || this.layout.variants[0] || []
  return [...this.layout.bg, ...varIds, ...this.layout.fg]
 }

 stepFrame(variant = 0, roll) {
  const v = normalizeVariant(this.spec, variant)
  const motionInfo = this._advanceMotion(v)
  const activeIds = this._activeActorIds(v)
  const steps = []

  for (const idx of activeIds) {
   const actor = this.actors.get(idx)
   if (!actor) continue
   let tile
   if (this.id === 'science' && idx === 5 && roll !== undefined) {
    tile = 11 + this.scienceThird
    if (roll !== 1) this.scienceThird ^= 1
   } else {
    tile = actor.tileSequence[actor.counter % actor.seqLen]
   }
   actor.counter = (actor.counter + 1) % actor.seqLen
   if (Number.isInteger(tile) && tile >= 0) {
    steps.push([1, actor.x, actor.y, tile])
   }
  }

  if (this.layout.overlaySlot) {
   steps.push([this.layout.overlaySlot, 0, 0, 0])
  }

  const out = {
   frameIndex: this.frameIndex,
   dayIndex: this.dayIndex,
   variant: v,
   frameMs: this.frameMs,
   steps,
   motion: motionInfo
  }
  this.frameIndex++
  return out
 }

 stepDay(variant = 0, rolls) {
  const v = normalizeVariant(this.spec, variant)
  const day = this.dayIndex
  const frameDetails = []
  const frames = []
  for (let k = 0; k < this.framesPerDay; k++) {
   const roll = Array.isArray(rolls) ? rolls[k] : undefined
   const f = this.stepFrame(v, roll)
   frameDetails.push(f)
   frames.push(f.steps)
  }
  this.dayIndex++
  return {
   id: this.id,
   dayIndex: day,
   variant: v,
   frameMs: this.frameMs,
   delays: Array(this.framesPerDay).fill(this.delayTicks),
   frames,
   frameDetails
  }
 }

 previewCycle(variant = 0, minFrames) {
  const v = normalizeVariant(this.spec, variant)
  const defaultFrames = this.hasMotion
   ? Math.max(this.maxSeqLen, 48)
   : Math.max(this.maxSeqLen, 30)
  const count = Number.isInteger(minFrames) && minFrames > 0 ? minFrames : defaultFrames
  const frameDetails = []
  const frames = []
  for (let k = 0; k < count; k++) {
   const f = this.stepFrame(v)
   frameDetails.push(f)
   frames.push(f.steps)
  }
  return {
   id: this.id,
   variant: v,
   frameMs: this.frameMs,
   delays: Array(count).fill(this.delayTicks),
   frames,
   frameDetails
  }
 }

 snapshot() {
  const actors = {}
  for (const [idx, a] of this.actors.entries()) {
   actors[idx] = { x: a.x, y: a.y, counter: a.counter, seqLen: a.seqLen, tiles: a.tileSequence.slice() }
  }
  return {
   id: this.id,
   frameIndex: this.frameIndex,
   dayIndex: this.dayIndex,
   turnCount: this.turnCount,
   motion: { ...this.motion },
   actors
  }
 }
}

function createActivityAnimator(activityId, options) {
 return new ActivityAnimator(activityId, options)
}

module.exports = {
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
 PREVIOUSLY_UNBAKED_JOB_IDS,
 SCENE_LAYOUTS
}
