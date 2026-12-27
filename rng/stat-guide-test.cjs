'use strict';

const assert = require('node:assert/strict');
const Journey = require('./journey.cjs');
const { evaluateMarriageTable } = require('./ending-resolver.cjs');
const {
  MARRIAGE_METRIC_KEYS,
  GUIDE_STAT_KEYS,
  evaluateMarriageStatus,
  getStatGuide,
  listStatGuides,
} = require('./stat-guide.cjs');

// 1. Default fresh state -> no special marriage met
{
  const s = Journey.fresh('瑪麗亞');
  const ms = evaluateMarriageStatus(s);
  const direct = evaluateMarriageTable(s);
  assert.equal(ms.primary, direct.primary);
  assert.equal(ms.currentTrajectory.id, 0);
  assert.equal(ms.currentTrajectory.met, false);
  assert.equal(ms.metrics.length, MARRIAGE_METRIC_KEYS.length);
  assert.equal(ms.routes.length, 5);
}

// 2. Officer (Prince) route matches ending-resolver exact priority
{
  const s = { ...Journey.fresh('瑪麗亞'), officerRelation: 90, charm: 220, temperament: 260, moral: 40, sin: 10, butler: 100, sense: 260 };
  const ms = evaluateMarriageStatus(s);
  const direct = evaluateMarriageTable(s);
  assert.equal(ms.primary, 1);
  assert.equal(ms.primary, direct.primary);
  assert.equal(ms.alternative, 3);
  assert.equal(ms.currentTrajectory.key, 'officer');
  assert.equal(ms.currentTrajectory.marriageScore, 200);
  assert.equal(ms.currentTrajectory.alternative.key, 'butler');
}

// 3. Parent route (exact familyRelation=100, doubled threshold)
{
  const s = { ...Journey.fresh('瑪麗亞'), familyRelation: 100, moral: 120, faith: 150, sin: 50, intelligence: 300, temperament: 300, charm: 300 };
  const ms = evaluateMarriageStatus(s);
  const direct = evaluateMarriageTable(s);
  assert.equal(ms.primary, 2);
  assert.equal(ms.primary, direct.primary);
  assert.equal(ms.currentTrajectory.key, 'parent');
}

// 4. Butler (Cube) route
{
  const s = { ...Journey.fresh('瑪麗亞'), butler: 100, charm: 210, sense: 260 };
  const ms = evaluateMarriageStatus(s);
  assert.equal(ms.primary, 3);
  assert.equal(ms.currentTrajectory.key, 'butler');
}

// 5. Demon route
{
  const s = { ...Journey.fresh('瑪麗亞'), demonBargains: 1, charm: 320, temperament: 220, moral: 50, sin: 100 };
  const ms = evaluateMarriageStatus(s);
  assert.equal(ms.primary, 4);
  assert.equal(ms.currentTrajectory.key, 'demon');
  assert.equal(ms.currentTrajectory.marriageScore, -200);
}

// 6. Dragon route
{
  const s = { ...Journey.fresh('瑪麗亞'), dragonBetrothed: true };
  const ms = evaluateMarriageStatus(s);
  assert.equal(ms.primary, 5);
  assert.equal(ms.currentTrajectory.key, 'dragon');
  const dm = ms.metrics.find((m) => m.key === 'dragonBetrothed');
  assert.equal(dm.displayValue, '已訂婚');
  assert.equal(dm.met, true);
}

// 7. Stat guide covers all 32 keys cleanly
{
  const s = Journey.fresh('瑪麗亞');
  const all = listStatGuides(s);
  assert.equal(all.length, GUIDE_STAT_KEYS.length);
  for (const g of all) {
    assert.ok(g && g.key && g.label && g.summary, 'missing guide fields for ' + (g && g.key));
    assert.ok(Array.isArray(g.raise.courses));
    assert.ok(Array.isArray(g.lower.jobs));
  }
  const tp = getStatGuide('temperament', s);
  assert.ok(tp.raise.courses.includes('禮儀'));
  assert.ok(tp.raise.courses.includes('詩詞'));
  assert.ok(tp.lower.jobs.some((j) => j.startsWith('農場')));
  assert.ok(tp.lower.jobs.some((j) => j.startsWith('伐木場')));
  const sin = getStatGuide('sin', s);
  assert.ok(sin.lower.jobs.some((j) => j.startsWith('教堂')));
  assert.ok(sin.raise.jobs.some((j) => j.startsWith('狩獵區')));
  assert.ok(sin.raise.jobs.some((j) => j.startsWith('大夜總會')));
  const wr = getStatGuide('warriorRating', s);
  assert.equal(wr.category, 'rating');
  assert.equal(wr.componentSkills.length, 3);
  assert.ok(wr.raise.courses.includes('劍術'));
  assert.ok(wr.raise.courses.includes('格鬥術'));
  assert.ok(wr.raise.courses.includes('軍學'));
  const mt = getStatGuide('marriageTrajectory', s);
  assert.equal(mt.category, 'marriage');
  assert.ok(mt.marriageInfo && mt.marriageInfo.triggerConditions.length === 5);
  assert.equal(getStatGuide('nonexistent_stat', s), null);
}

console.log('stat-guide-test: ALL PASSED');
