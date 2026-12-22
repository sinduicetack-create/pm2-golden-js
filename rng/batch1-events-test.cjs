'use strict';
const assert = require('node:assert/strict');
const J = require('./journey.cjs');
const { purchase, buyClothing, buyMysteryGood } = require('./town.cjs');
const { mealPurchase } = require('./restaurant.cjs');
const { hospitalQuote } = require('./care.cjs');
const { danceScores } = require('./dance-festival.cjs');
const { saleCatalog, sellItem } = require('./shop-sale.cjs');
const { dispatchSpecialEvents, applyEventChoice } = require('./event-dispatcher.cjs');

// 1. Connections & shop/restaurant/hospital discounts (#11, #31)
const base = J.fresh('小晴', 'A', 1, 2);
assert.equal(J.connections(base), 10);
assert.equal(J.effectiveDiscountWord(base), 0);
const connected = { ...base, gold: 2000, guardRelationship: 30, castleOriginalRelations: { knight: 50, general: 50, minister: 100 } };
assert.equal(J.connections(connected), 240);
assert.equal(J.effectiveDiscountWord(connected), 240); // 10% off
// Buy weapon ID 5 (base 500G -> 450G at 10% off)
assert.equal(purchase(connected, 5).gold, 2000 - 450);
// Buy clothing ID 46 (base 500G -> 450G at 10% off)
assert.equal(buyClothing(connected, 46).gold, 2000 - 450);
// Restaurant meal ID 41 (base 200G -> 180G at 10% off)
assert.equal(mealPurchase(connected, 41).receipt.cost, 180);
// Hospital quote with 10% off
const sickConn = { ...connected, stamina: 20, stress: 70 }; // illness=50 -> list 100G -> 90G
assert.equal(hospitalQuote(sickConn).cost, 90);

// 2. Minister relation bonus in Royal Dance Festival (#30, #32, #34)
const constDraw = (lo) => lo;
const d0 = danceScores({ ...base, artHidden: 50, charm: 50, castleOriginalRelations: { minister: 0 } }, [1], constDraw)[0];
const d80 = danceScores({ ...base, artHidden: 50, charm: 50, castleOriginalRelations: { minister: 80 } }, [1], constDraw)[0];
assert.equal(d80.total - d0.total, 80);

// 3. Invincible Ring (Item 37) freePlayerMagic (#9, #10)
const srcJourney = require('node:fs').readFileSync(require('node:path').join(__dirname, 'journey.cjs'), 'utf8');
assert.ok(srcJourney.includes('freePlayerMagic:Number((s.bag??[]).includes(37))'));

// 4. Selling carry-effect items: Royal Harp ID 38 removes artHidden +50 & names populated (#12)
const withHarp = buyMysteryGood({ ...base, gold: 2000, artHidden: 20 }, 38, 'mystery-lower');
assert.equal(withHarp.artHidden, 70);
const harpCat = saleCatalog({ ...withHarp, bag: [31, 32, 34, 37, 38] });
for (const row of harpCat) assert.ok(row.name && row.name.length > 0, 'missing name for item ' + row.id);
const soldHarp = sellItem(withHarp, withHarp.bag.indexOf(38));
assert.equal(soldHarp.artHidden, 20);

// 5. Venus Accessory birthday blessing (Item 25), deferred birthday, and father birthday (#14, #17, #18, #19)
const bdayVenus = { ...base, age: 12, date: { year: 1212, month: 1, day: 2 }, bag: [25], temperament: 30, charm: 30, sense: 30, familyRelation: 50 };
const bRes = applyEventChoice(bdayVenus, 'birthday_gift', 0);
assert.equal(bRes.venusBlessing, true);
assert.equal(bRes.state.temperament, 42);
assert.equal(bRes.state.sense, 42);
assert.equal(bRes.state.familyRelation, 55);
// Deferred birthday triggers on plan even if date moved past birthday
const deferred = { ...base, age: 12, date: { year: 1212, month: 1, day: 15 }, pendingBirthdayAge: 12 };
assert.ok(dispatchSpecialEvents(deferred).some(e => e.id === 'birthday_gift'));
const defDone = applyEventChoice(deferred, 'birthday_gift', 0);
assert.equal(defDone.state.pendingBirthdayAge, undefined);
// Father birthday (Event 57)
const fBday = { ...base, months: 12, date: { year: 1211, month: base.parentMonth, day: base.parentDay }, familyRelation: 65 };
assert.ok(dispatchSpecialEvents(fBday).some(e => e.id === 'father_birthday'));
const fDone = applyEventChoice(fBday, 'father_birthday', 0);
assert.equal(fDone.state.familyRelation, 70);
assert.equal(dispatchSpecialEvents(fDone.state).some(e => e.id === 'father_birthday'), false);

// 6. Steward health warning auto-switches diet to rich (#22)
let slimLow = J.act({ ...base, stamina: 25 }, 'diet:slim');
for (let i = 0; i < 3; i++) slimLow = J.act(slimLow, 'free');
assert.equal(slimLow.stamina, 5); // 25 - 20 < 20
assert.equal(slimLow.diet, 'rich');
assert.equal(slimLow.dietPolicy, 1);
assert.equal(slimLow.stewardDietWarning.reason, 'low-stamina');

// 7. Robbery 10x arrest (#49)
const robber = { ...base, attackCount: 10, warrior: 100, magic: 80, temperament: 60, guardRelationship: 20, castleOriginalRelations: { king: 50 } };
assert.equal(J.applyRobberyArrest(robber), true);
assert.equal(robber.temperament, 0);
assert.equal(robber.guardRelationship, 0);
assert.deepEqual(robber.castleOriginalRelations, {});
assert.ok(robber.warrior < 100 && robber.magic < 80);
assert.equal(J.applyRobberyArrest(robber), false, 'does not double-arrest at same count');

// 8. Core visitors: fortune_teller (#52), demon_envoy (#53), fay_magic_visit (#54), suitor_visit (#29, #15)
const ftState = { ...base, age: 14, months: 48, date: { year: 1214, month: 7, day: 1 }, gold: 500 };
assert.ok(dispatchSpecialEvents(ftState).some(e => e.id === 'fortune_teller'));
const ftRes = applyEventChoice(ftState, 'fortune_teller', 0);
assert.equal(ftRes.state.gold, 500 - 3 * 14);
assert.ok(ftRes.state.lastFortune && ftRes.state.lastFortune.length > 0);

const deState = { ...base, months: 14, date: { year: 1211, month: 3, day: 1 }, gold: 100, moral: 200, stamina: 50, strength: 50, intelligence: 50, temperament: 50, charm: 50, faith: 50, sin: 0, sense: 50 };
assert.ok(dispatchSpecialEvents(deState).some(e => e.id === 'demon_envoy'));
const deRes = applyEventChoice(deState, 'demon_envoy', 0);
assert.equal(deRes.state.moral, 0);
assert.equal(deRes.state.gold, 2100);

const fayState = { ...base, months: 6, date: { year: 1210, month: 7, day: 1 }, magicHidden: 50, log: [{ job: 'magic' }, { job: 'magic' }, { job: 'magic' }] };
assert.ok(dispatchSpecialEvents(fayState).some(e => e.id === 'fay_magic_visit'));
const fayRes = applyEventChoice(fayState, 'fay_magic_visit', 0);
assert.equal(fayRes.state.magicHidden, 60); // +20%
assert.equal(fayRes.state.specialEventFlags.fayMagicVisits, 1);

const suitorPerfume = { ...base, age: 15, months: 60, date: { year: 1215, month: 4, day: 1 }, charm: 120, bag: [31], gold: 100, familyRelation: 40 };
assert.ok(dispatchSpecialEvents(suitorPerfume).some(e => e.id === 'suitor_visit'));
const suiRef = applyEventChoice(suitorPerfume, 'suitor_visit', 0);
assert.ok(suiRef.state.gold >= 600 && suiRef.state.gold <= 1100);
assert.equal(suiRef.state.familyRelation, 50);

// 9. Four-stage guardian spirit blessings: Valkyrie (#5, #55), Fay (#56), Paimon (#57)
const valkReady = { ...base, months: 48, warrior: 450, log: Array.from({ length: 40 }, () => ({ job: 'sword' })), blessingVisits: { warrior: 3 }, bag: [] };
assert.ok(dispatchSpecialEvents(valkReady).some(e => e.id === 'blessing_valkyrie'));
const valk4 = applyEventChoice(valkReady, 'blessing_valkyrie', 0);
assert.equal(valk4.state.blessingVisits.warrior, 4);
assert.ok(valk4.state.bag.includes(10), '4th Valkyrie visit awards Item 10 威魯吉利亞劍');

const fayBless = { ...base, months: 48, magic: 450, log: Array.from({ length: 40 }, () => ({ job: 'magic' })), blessingVisits: { magic: 3 }, bag: [] };
const fay4 = applyEventChoice(fayBless, 'blessing_fay', 0);
assert.ok(fay4.state.bag.includes(37), '4th Fay visit awards Item 37 無敵的戒指');

const paimonBless = { ...base, months: 48, social: 450, log: Array.from({ length: 40 }, () => ({ job: 'dance' })), blessingVisits: { social: 3 }, bag: [] };
const paimon4 = applyEventChoice(paimonBless, 'blessing_paimon', 0);
assert.ok(paimon4.state.bag.includes(31), '4th Paimon visit awards Item 31 誘惑的香水');

console.log('PASS batch1-events-test.cjs');
