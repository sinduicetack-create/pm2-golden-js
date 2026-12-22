'use strict';
const assert = require('node:assert/strict');
const J = require('./journey.cjs');
const { castleVisitors } = require('./castle.cjs');
const {
  SPECIAL_EVENTS,
  computeWallPainting,
  dispatchSpecialEvents,
  applyEventChoice,
  getPalaceRoster
} = require('./event-dispatcher.cjs');

// 1. Birthday event triggers on daughter's birthday & respects gold budget
const bday = J.fresh('小晴', 'A', 1, 2);
const evs = dispatchSpecialEvents(bday);
assert.ok(evs.some(e => e.id === 'birthday_gift'));
const bEv = evs.find(e => e.id === 'birthday_gift');
assert.equal(bEv.choices.length, 3);
assert.equal(bEv.choices[0].affordable, true);

const afterGift = applyEventChoice(bday, 'birthday_gift', 0);
assert.equal(afterGift.state.gold, bday.gold - 100);
assert.ok(afterGift.state.familyRelation > (bday.familyRelation ?? 0));
assert.equal(dispatchSpecialEvents(afterGift.state).some(e => e.id === 'birthday_gift'), false);

// Budget gate when gold < 100
const poor = { ...bday, gold: 40 };
const poorEv = dispatchSpecialEvents(poor).find(e => e.id === 'birthday_gift');
assert.equal(poorEv.choices[0].affordable, false);
assert.equal(poorEv.choices[2].affordable, true);

// 2. Forced sick & delinquent events trigger from healthStatus() with priority ordering
const sickState = { ...bday, date: { year: 1210, month: 2, day: 1 }, stamina: 20, stress: 60 };
const sickEvs = dispatchSpecialEvents(sickState);
assert.equal(sickEvs[0].id, 'forced_sick');
const cured = applyEventChoice(sickState, 'forced_sick', 0);
assert.ok(cured.state.stress < sickState.stress);
assert.equal(dispatchSpecialEvents(cured.state).some(e => e.id === 'forced_sick'), false);

const badState = { ...bday, date: { year: 1210, month: 3, day: 1 }, stamina: 90, moral: 10, faith: 10, stress: 50 };
assert.equal(dispatchSpecialEvents(badState)[0].id, 'forced_delinquent');

// 3. Palace roster parity with castle.cjs
const roster = getPalaceRoster(bday);
assert.ok(roster.length >= 8);
for (const [key, ref] of Object.entries(castleVisitors)) {
  const row = roster.find(r => r.npcKey === key);
  assert.ok(row, 'missing palace NPC ' + key);
  assert.equal(row.mannersMin, ref.manners);
  assert.equal(row.cap, ref.cap);
}

// 4. Wall painting progression (P001..P006)
assert.equal(computeWallPainting(bday), 1);
assert.equal(computeWallPainting({ ...bday, log: [{ job: 'painting' }] }), 2);
assert.equal(computeWallPainting({ ...bday, artHidden: 95 }), 6);

console.log('PASS event-dispatcher-test.cjs');
