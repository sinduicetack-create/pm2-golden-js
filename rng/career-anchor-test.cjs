'use strict';
const assert = require('node:assert/strict');
const j = require('./journey.cjs');
const {
  CAREER_CATEGORIES,
  listAnchorableCareers,
  listAnchorableCareersByCategory,
  evaluateCareerAnchor,
  getRecommendedActivities,
} = require('./career-anchor.cjs');
const {
  occupation,
  TIER_THRESHOLDS,
  GROUP_THRESHOLDS,
  BRANCH_THRESHOLDS,
} = require('./career-ending.cjs');

// 1. Completeness & Traditional Chinese metadata
const all = listAnchorableCareers();
assert.equal(all.length, 74, 'must list all 74 original PM2 career endings');
const byCat = listAnchorableCareersByCategory();
assert.equal(byCat.length, CAREER_CATEGORIES.length);
assert.equal(byCat.reduce((sum, c) => sum + c.careers.length, 0), 74);

const queen = all.find((c) => c.code === 1);
assert.equal(queen.name, '女王');
assert.equal(queen.category, 'palace');

// Single-source-of-truth threshold verification against career-ending.cjs constants
const queenTempReq = queen.requirements.find((r) => r.statKey === 'temperament');
assert.equal(queenTempReq.comparator, '>=');
assert.equal(queenTempReq.target, BRANCH_THRESHOLDS.queenTemperament);
assert.equal(queenTempReq.displayTarget, '≥800');

const queenSinReq = queen.requirements.find((r) => r.statKey === 'sin');
assert.equal(queenSinReq.comparator, '<');
assert.equal(queenSinReq.target, GROUP_THRESHOLDS.darkSinZeroMoral);
assert.equal(queenSinReq.displayTarget, '＜100');

for (const rk of ['warriorRating', 'magicRating', 'socialRating', 'houseworkRating']) {
  const r = queen.requirements.find((x) => x.statKey === rk);
  assert.equal(r.comparator, '>=');
  assert.equal(r.target, TIER_THRESHOLDS[0]);
}

// 2. Default state has NO anchoredCareerId (old save & SHA-256 compat)
let s = j.create('晴');
assert.equal(Object.hasOwn(s, 'anchoredCareerId'), false);
assert.equal(evaluateCareerAnchor(s), null);
assert.equal(getRecommendedActivities(s), null);

// 3. Setting, switching, clearing via pure Journey actions (plan, town, fortune)
s = j.act(s, 'fortune');
assert.equal(s.phase, 'fortune');
s = j.act(s, 'career-anchor:set:1');
assert.equal(s.anchoredCareerId, '1');
s = j.act(s, 'back');
assert.equal(s.phase, 'plan');

// Town -> Fortune -> Back returns to town
s = j.act(s, 'town');
assert.equal(s.phase, 'town');
s = j.act(s, 'fortune');
assert.equal(s.phase, 'fortune');
s = j.act(s, 'career-anchor:set:74'); // 魔王
assert.equal(s.anchoredCareerId, '74');
s = j.act(s, 'back');
assert.equal(s.phase, 'town');
s = j.act(s, 'back');
assert.equal(s.phase, 'plan');

// Invalid career id throws
assert.throws(() => j.act(s, 'career-anchor:set:999'), /無效/);

// 4. Boundary evaluation for Queen (#1) & Demon Lord (#74) & consistency with occupation(s)
s = j.act(s, 'career-anchor:set:1');
const evInitial = evaluateCareerAnchor(s);
assert.equal(evInitial.name, '女王');
assert.equal(evInitial.statMap.sin.met, true, 'sin 0 < 100 is already met');
assert.equal(evInitial.statMap.temperament.met, false, 'initial temperament < 800');
assert.equal(evInitial.allMet, false);

// Boundary check: temperament 799 vs 800, sin 99 vs 100
const nearQueen = {
  ...s,
  temperament: 799,
  sin: 100,
  moral: 50,
  warrior: 421,
  magic: 421,
  socialFestivalBonus: 421,
  householdFestivalBonus: 421,
};
const evNear = evaluateCareerAnchor(nearQueen);
assert.equal(evNear.statMap.temperament.met, false);
assert.equal(evNear.statMap.sin.met, false);
assert.equal(evNear.allMet, false);

const exactQueen = {
  ...nearQueen,
  temperament: 800,
  sin: 99,
  fightHidden: 10, swordHidden: 10, defenseHidden: 10,
  magicHidden: 10, magicPowerHidden: 10, magicDefenseHidden: 10,
  mannerHidden: 10, artHidden: 10, conversationHidden: 10,
  cookingHidden: 10, cleaningHidden: 10, serviceHidden: 10,
};
const evExact = evaluateCareerAnchor(exactQueen);
assert.equal(evExact.allMet, true);
assert.equal(evExact.progressPercent, 100);
assert.equal(occupation(exactQueen).code, 1, 'meeting all Queen anchor requirements produces Queen ending #1');

// Demon Lord (#74) upper-bound moral < 30 & lower-bound sin >= 500
const demonState = {
  ...j.act(j.create('晴'), 'career-anchor:set:74'),
  sin: 500,
  moral: 29,
  warrior: 300,
  magic: 200,
};
const evDemon = evaluateCareerAnchor(demonState);
assert.equal(evDemon.name, '魔王');
assert.equal(evDemon.allMet, true);
assert.equal(occupation(demonState).code, 74, 'meeting all Demon Lord requirements produces ending #74');
assert.equal(evaluateCareerAnchor({ ...demonState, moral: 30 }).statMap.moral.met, false);
assert.equal(evaluateCareerAnchor({ ...demonState, sin: 499 }).statMap.sin.met, false);

// 5. Recommended activities (courses & jobs) match original tables & distinguish unmet vs met
const recQueen = getRecommendedActivities(s);
assert.equal(recQueen.courses.etiquette.helpsUnmet, true, '禮儀 raises temperament & mannerHidden(socialRating)');
assert.equal(recQueen.courses.sword.helpsUnmet, true, '劍術 raises fightHidden/swordHidden(warriorRating)');
assert.equal(recQueen.courses.magic.helpsUnmet, true, '魔法 raises magicHidden/magicPowerHidden(magicRating)');
assert.equal(recQueen.courses.science.recommended, false, '科學 does not help Queen');
assert.equal(recQueen.jobs.housework.helpsUnmet, true, '家庭管理 raises houseworkRating');
assert.equal(recQueen.jobs.church.helpsUnmet, false, '教堂 lowers sin, already met when sin=0');
assert.equal(recQueen.jobs.church.helpsMetOnly, true, '教堂 is marked helpsMetOnly when sin=0');
assert.equal(recQueen.jobs.farm.recommended, false, '農場 does not help Queen');

// When sin >= 100, church immediately becomes helpsUnmet=true with direction down
const recQueenHighSin = getRecommendedActivities({ ...s, sin: 120 });
assert.equal(recQueenHighSin.jobs.church.helpsUnmet, true, '教堂 becomes helpsUnmet when sin >= 100');
assert.equal(recQueenHighSin.jobs.church.matchedStats[0].statKey, 'sin');
assert.equal(recQueenHighSin.jobs.church.matchedStats[0].direction, 'down');

// 6. Save/load round-trip & legacy v1 save backward compatibility
const savedWithAnchor = j.save(s);
const loadedWithAnchor = j.load(savedWithAnchor);
assert.equal(loadedWithAnchor.anchoredCareerId, '1');

// Legacy save without anchoredCareerId still loads cleanly
const legacyState = j.create('晴');
const legacyDoc = JSON.parse(j.save(legacyState));
assert.equal(Object.hasOwn(legacyDoc.state, 'anchoredCareerId'), false);
const loadedLegacy = j.load(JSON.stringify(legacyDoc));
assert.equal(Object.hasOwn(loadedLegacy, 'anchoredCareerId'), false);

// Clear anchor round-trip
const cleared = j.act(s, 'career-anchor:clear');
assert.equal(Object.hasOwn(cleared, 'anchoredCareerId'), false);
assert.equal(evaluateCareerAnchor(cleared), null);
assert.equal(Object.hasOwn(j.load(j.save(cleared)), 'anchoredCareerId'), false);

console.log('career-anchor-test passed (74 careers, single-source thresholds, activities, save/load)');
