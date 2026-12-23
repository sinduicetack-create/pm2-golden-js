'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const J = require('./journey.cjs');
const { starterProfile } = require('./startup-zodiac.cjs');
const { castleOriginalVisitors } = require('./castle-fidelity.cjs');
const { sellItem } = require('./shop-sale.cjs');
const { MONTH_END_PRIORITY, computeWallPainting, dispatchSpecialEvents, applyEventChoice, getPalaceRoster } = require('./event-dispatcher.cjs');

// D1 & D2: Birthday does NOT trigger on Day 1 opening (age 10); triggers on age >= 11 birthday with original ±5 & +initialCharm
const start = J.fresh('小晴', 'A', 1, 2);
assert.equal(dispatchSpecialEvents(start).some(e => e.id === 'birthday_gift'), false, 'age 10 opening must not trigger birthday_gift');
assert.throws(() => applyEventChoice(start, 'birthday_gift', 0), /不符合事件觸發條件/);

const initCharm = starterProfile(1, 2).charm;
const bday11 = { ...start, age: 11, date: { year: 1211, month: 1, day: 2 }, familyRelation: 20, charm: 30 };
const bEvs = dispatchSpecialEvents(bday11);
assert.equal(bEvs[0].id, 'birthday_gift');
assert.equal(bEvs[0].choices.length, 2);
const gave = applyEventChoice(bday11, 'birthday_gift', 0);
assert.equal(gave.state.familyRelation, 25);
assert.equal(gave.state.charm, 30 + initCharm);
assert.equal(gave.state.gold, bday11.gold);
// D2: Second application on same birthday must throw
assert.throws(() => applyEventChoice(gave.state, 'birthday_gift', 0), /不符合事件觸發條件/);
assert.equal(dispatchSpecialEvents(gave.state).some(e => e.id === 'birthday_gift'), false);

const noGift = applyEventChoice(bday11, 'birthday_gift', 1);
assert.equal(noGift.state.familyRelation, 15);
assert.equal(noGift.state.charm, 30 + initCharm);

// D3, D4, D7: Sick & delinquent are non-cheating notices; sick takes precedence over delinquent
assert.throws(() => applyEventChoice(start, 'forced_sick', 0), /不符合事件觸發條件/);
assert.throws(() => applyEventChoice(start, 'forced_delinquent', 0), /不符合事件觸發條件/);

const bothState = { ...start, date: { year: 1210, month: 2, day: 1 }, stamina: 20, moral: 10, faith: 10, stress: 60 };
const bothEvs = dispatchSpecialEvents(bothState);
assert.equal(bothEvs.length, 1, 'sickTakesPrecedence suppresses delinquent when both are true');
assert.equal(bothEvs[0].id, 'forced_sick');
const ackSick = applyEventChoice(bothState, 'forced_sick', 0);
assert.equal(ackSick.state.stress, bothState.stress, 'original sick notice does not give free stat recovery');
assert.equal(dispatchSpecialEvents(ackSick.state).length, 0, 'delinquent stays suppressed in same month after sick notice');

const badOnly = { ...start, date: { year: 1210, month: 3, day: 1 }, stamina: 90, moral: 10, faith: 10, stress: 50 };
assert.equal(dispatchSpecialEvents(badOnly)[0].id, 'forced_delinquent');
const ackBad = applyEventChoice(badOnly, 'forced_delinquent', 0);
assert.equal(ackBad.state.moral, badOnly.moral, 'original delinquent notice does not give free moral boost');
assert.equal(dispatchSpecialEvents(ackBad.state).length, 0);

// D5 & D6: Palace roster uses original shifted thresholds (general 50, king 95) and includes officer ONLY on 1/31
const jan2Roster = getPalaceRoster(start);
assert.equal(jan2Roster.some(r => r.npcKey === 'officer'), false, 'no officer on 1/2');
assert.equal(jan2Roster.find(r => r.npcKey === 'guard').mannersMin, 10);
assert.equal(jan2Roster.find(r => r.npcKey === 'general').mannersMin, 50);
assert.equal(jan2Roster.find(r => r.npcKey === 'king').mannersMin, 95);
for (const [key, ref] of Object.entries(castleOriginalVisitors)) {
  const row = jan2Roster.find(r => r.npcKey === key);
  assert.ok(row, 'missing palace NPC ' + key);
  assert.equal(row.mannersMin, ref.manners);
  assert.equal(row.cap, ref.cap);
}
const jan31Roster = getPalaceRoster({ ...start, date: { year: 1210, month: 1, day: 31 } });
assert.equal(jan31Roster.some(r => r.npcKey === 'officer'), true, 'officer appears on 1/31');

// D8: Wall painting (P001..P006) follows ONLY s.artwork.grade and is never frozen by special events
assert.equal(computeWallPainting(start), 1);
assert.equal(computeWallPainting({ ...start, artHidden: 95, log: [{ job: 'painting' }] }), 1, 'art stat alone does not change wall painting');
assert.equal(computeWallPainting({ ...start, artwork: { grade: 0, score: 40 } }), 2);
assert.equal(computeWallPainting({ ...start, artwork: { grade: 4, score: 98 } }), 6);
assert.equal(gave.state.wallPainting, undefined, 'applyEventChoice does not freeze wallPainting');

// D11: MONTH_END_PRIORITY exported
assert.ok(Array.isArray(MONTH_END_PRIORITY) && MONTH_END_PRIORITY.includes('settle-month'));

// D12: Selling Royal Sword (ID 8) records eventId and exact penalties
const sold = sellItem({ ...start, gold: 100, bag: [8], warrior: 50, castleOriginalRelations: { king: 80, general: 40 } }, 0);
assert.equal(sold.lastSale.eventId, 'royal_sword_sold');
assert.equal(sold.gold, 1350);
assert.equal(sold.warrior, 20);
assert.equal(sold.socialRatingPenalty, 30);
assert.equal(sold.castleOriginalRelations.king, 40);
assert.equal(sold.castleOriginalRelations.general, 20);

// D13: Static zero-DOM / zero-Math.random check on event-dispatcher.cjs
const src = fs.readFileSync(path.join(__dirname, 'event-dispatcher.cjs'), 'utf8');
assert.doesNotMatch(src, /\b(window|document|localStorage|Math\.random|Date\.now)\b/);

console.log('PASS event-dispatcher-test.cjs');
