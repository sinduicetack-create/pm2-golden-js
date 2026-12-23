'use strict';
const assert = require('node:assert/strict');
const J = require('./journey.cjs');
const { careerInput, occupation } = require('./career-ending.cjs');
const { marriageCandidates } = require('./butler-ending.cjs');
const { CAREER_ENDINGS, MARRIAGE_ENDINGS, evaluateMarriageTable, resolveEnding } = require('./ending-resolver.cjs');

// 1. Data tables cover all 74 careers and all 5 marriage candidates
assert.equal(CAREER_ENDINGS.length, 74);
for (let c = 1; c <= 74; c++) {
  assert.ok(CAREER_ENDINGS.some(r => r.code === c && r.title.length > 0 && r.epilogue.length > 0), 'missing career ' + c);
}
assert.equal(MARRIAGE_ENDINGS.length, 5);
assert.deepEqual(MARRIAGE_ENDINGS.map(m => m.id), [1, 2, 3, 4, 5]);

// 2. Marriage priority parity: Prince (1) > Father (2) > Butler (3) > Demon (4) > Dragon (5)
const base = J.fresh('小晴', 'A', 1, 2);
const fatherEligible = {
  ...base, familyRelation: 100, moral: 150, faith: 150, sin: 0,
  intelligence: 400, temperament: 400, charm: 400, butler: 100, sense: 300
};
const mFather = evaluateMarriageTable(fatherEligible);
assert.equal(mFather.primary, 2);
assert.equal(mFather.alternative, 3);
assert.equal(mFather.spouse.spouse, '養父');
assert.equal(mFather.primary, marriageCandidates(fatherEligible).primary);

const princeWins = { ...fatherEligible, officerRelation: 95 };
assert.equal(evaluateMarriageTable(princeWins).primary, 1);
assert.equal(evaluateMarriageTable(princeWins).marriageScore, 200);

const demonWins = { ...base, demonBargains: 1, charm: 350, temperament: 250, moral: 50, sin: 150, dragonBetrothed: true };
assert.equal(evaluateMarriageTable(demonWins).primary, 4);
assert.equal(evaluateMarriageTable(demonWins).alternative, 5);

// 3. Career tiers & parity with occupation()
const queenState = {
  ...base, stamina: 500, strength: 500, intelligence: 500, temperament: 850, charm: 500, moral: 500, faith: 500, sense: 500,
  fightHidden: 90, swordHidden: 90, defenseHidden: 90, magicHidden: 90, magicPowerHidden: 90, magicDefenseHidden: 90, mannerHidden: 90, artHidden: 70, conversationHidden: 90, cookingHidden: 90, cleaningHidden: 90, serviceHidden: 90, warrior: 200, magic: 200, socialFestivalBonus: 200, householdFestivalBonus: 200
};
const qRes = resolveEnding(queenState);
assert.equal(qRes.career.code, occupation(queenState).code);
assert.equal(qRes.career.code, 1);
assert.equal(qRes.career.title, '女王');

// 4. Full age 10->18 closure reaching phase='ending'
const at18 = { ...queenState, age: 18, monthClosed: true, phase: 'plan' };
const ended = J.act(at18, 'adulthood');
assert.equal(ended.phase, 'ending');
const finalView = resolveEnding(ended);
assert.equal(finalView.career.code, ended.ending.code);
assert.ok(finalView.score.total > 0);
assert.ok(finalView.epilogueLines.length === 2);

console.log('PASS ending-resolver-test.cjs');
