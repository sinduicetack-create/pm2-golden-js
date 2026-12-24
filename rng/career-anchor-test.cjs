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

// 7. v1.1 dynamic cycle: reach target -> helpsUnmet=false -> side effect drops it -> re-highlight
{
  let q = j.act(j.create('晴'), 'career-anchor:set:1');
  assert.equal(evaluateCareerAnchor(q).statMap.warriorRating.met, false);
  assert.equal(getRecommendedActivities(q).courses.sword.helpsUnmet, true, 'initial 劍術 highlights for unmet 戰士評價');

  // 戰士評價 reaches >= 421 (met) -> warrior courses stop helping unmet stats
  const warriorMet = { ...q, warrior: 450 };
  const evMet = evaluateCareerAnchor(warriorMet);
  assert.equal(evMet.statMap.warriorRating.met, true);
  assert.equal(evMet.statMap.sin.met, true);
  const recMet = getRecommendedActivities(warriorMet);
  for (const id of ['sword', 'combat', 'strategy']) {
    assert.equal(recMet.courses[id].helpsUnmet, false, id + ' no longer highlights once 戰士評價 is met');
    assert.equal(recMet.courses[id].helpsMetOnly, true, id + ' only affects already-met 戰士評價');
  }
  for (const id of ['magic', 'theology', 'etiquette', 'poetry', 'painting', 'dance']) {
    assert.equal(recMet.courses[id].helpsUnmet, true, id + ' still helps an unmet Queen stat');
  }
  assert.equal(recMet.jobs.church.helpsUnmet, false);
  assert.equal(recMet.jobs.church.helpsMetOnly, true, '教堂 only helps already-met 罪孽 < 100');
  for (const id of ['housework', 'job34', 'job37']) assert.equal(recMet.jobs[id].helpsUnmet, true, id + ' still helps unmet 家事評價');

  // Side effect (e.g. 旅館/餐廳 lowering 戰鬥技術, or expedition halving warrior) drops 戰士評價 below 421
  const warriorDropped = { ...warriorMet, warrior: 0, fightHidden: 0, swordHidden: 0, defenseHidden: 0 };
  const evDrop = evaluateCareerAnchor(warriorDropped);
  assert.equal(evDrop.statMap.warriorRating.met, false, '戰士評價 flips back to unmet');
  const recDrop = getRecommendedActivities(warriorDropped);
  for (const id of ['sword', 'combat', 'strategy']) {
    assert.equal(recDrop.courses[id].helpsUnmet, true, id + ' automatically re-highlights');
    assert.ok(recDrop.courses[id].matchedStats.some((m) => m.statKey === 'warriorRating' && m.unmet));
  }

  // Sin cap cycle: raise 罪孽 to >= 100 -> 教堂 re-highlights; lower again -> normal
  const sinHigh = { ...warriorMet, sin: 100 };
  assert.equal(evaluateCareerAnchor(sinHigh).statMap.sin.met, false, '罪孽 100 is not < 100');
  const recSinHigh = getRecommendedActivities(sinHigh);
  assert.equal(recSinHigh.jobs.church.helpsUnmet, true, '教堂 re-highlights when 罪孽 >= 100');
  assert.equal(recSinHigh.jobs.church.matchedStats[0].direction, 'down');
  assert.equal(getRecommendedActivities({ ...sinHigh, sin: 99 }).jobs.church.helpsUnmet, false, '教堂 returns to normal once 罪孽 < 100 again');

  // Live recomputation has no cache: same object mutated between calls reflects the new state
  const live = { ...warriorMet };
  assert.equal(getRecommendedActivities(live).courses.sword.helpsUnmet, false);
  live.warrior = 0; live.fightHidden = 0; live.swordHidden = 0; live.defenseHidden = 0;
  assert.equal(evaluateCareerAnchor(live).statMap.warriorRating.met, false);
  assert.equal(getRecommendedActivities(live).courses.sword.helpsUnmet, true);
}

// 8. v1.1 negative impact detection (hurtsTarget / harmedStats)
{
  const q = { ...j.act(j.create('晴'), 'career-anchor:set:1'), warrior: 450 };
  const rec = getRecommendedActivities(q);
  // lowering a >= stat directly
  assert.equal(rec.jobs.farm.hurtsTarget, true, '農場 lowers 氣質');
  assert.deepEqual(rec.jobs.farm.harmedStats.map((h) => [h.statKey, h.direction]), [['temperament', 'down']]);
  assert.match(rec.jobs.farm.warningText, /會降低 氣質（目標條件）/);
  // lowering a rating via its base skill (RATING_SKILL_KEYS)
  assert.equal(rec.jobs.job34.hurtsTarget, true, '旅館 lowers 戰鬥技術 -> 戰士評價');
  assert.ok(rec.jobs.job34.harmedStats.some((h) => h.statKey === 'warriorRating' && h.direction === 'down'));
  assert.equal(rec.courses.science.hurtsTarget, true, '科學 lowers 抗魔能力 -> 魔法評價');
  assert.ok(rec.courses.science.harmedStats.some((h) => h.statKey === 'magicRating'));
  // raising a < capped stat
  assert.equal(rec.jobs.job40.hurtsTarget, true, '狩獵區 can raise 罪孽');
  assert.ok(rec.jobs.job40.harmedStats.some((h) => h.statKey === 'sin' && h.direction === 'up'));
  assert.match(rec.jobs.nightclub.warningText, /會增加 罪孽/);
  // neutral / helpful activities carry no warning
  assert.equal(rec.courses.sword.hurtsTarget, false);
  assert.equal(rec.jobs.church.hurtsTarget, false);
  assert.equal(rec.jobs.housework.hurtsTarget, false);
  assert.equal(rec.jobs.farm.warningText.startsWith('⚠ 注意：'), true);
  // harmed stat met flag reflects current evaluation
  assert.equal(rec.jobs.job34.harmedStats.find((h) => h.statKey === 'warriorRating').met, true);
}
console.log('career-anchor v1.1 dynamic cycle + negative impact tests passed');

