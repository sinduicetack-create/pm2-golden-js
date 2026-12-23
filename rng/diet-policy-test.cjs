'use strict';
const assert = require('node:assert/strict');
const J = require('./journey.cjs');

function runOneMonth(policy) {
  let s = J.fresh('小晴', 'A', 1, 2);
  if (policy) s = J.act(s, 'diet:' + policy);
  const goldBefore = s.gold;
  const stamBefore = s.stamina;
  // 3 free periods in January 1210 (free costs 0G, stamina +0)
  for (let i = 0; i < 3; i++) s = J.act(s, 'free');
  return { s, goldDelta: s.gold - goldBefore, stamDelta: s.stamina - stamBefore, weight: J.appearance(s).weight };
}

const rNormal = runOneMonth('normal');
const rRich = runOneMonth('rich');
const rMaintain = runOneMonth('maintain');
const rSlim = runOneMonth('slim');

// Monthly fee: 30 / 80 / 10 / 5
assert.equal(rNormal.goldDelta, -30);
assert.equal(rRich.goldDelta, -80);
assert.equal(rMaintain.goldDelta, -10);
assert.equal(rSlim.goldDelta, -5);

// Monthly stamina delta: 0 / +10 / -5 / -20
assert.equal(rNormal.stamDelta, 0);
assert.equal(rRich.stamDelta, 10);
assert.equal(rMaintain.stamDelta, -5);
assert.equal(rSlim.stamDelta, -20);

// Monthly weight ordering: rich > normal > maintain > slim
assert.ok(rRich.weight > rNormal.weight, 'rich should gain more weight than normal');
assert.ok(rNormal.weight > rMaintain.weight, 'normal should gain more weight than maintain');
assert.ok(rMaintain.weight > rSlim.weight, 'maintain should weigh more than slim');

// Save / Load deterministic persistence
const raw = J.save(rRich.s);
const loaded = J.load(raw);
assert.equal(loaded.diet, 'rich');
assert.equal(loaded.dietPolicy, 1);
assert.deepEqual(loaded.dietHistory, [1]);
assert.equal(J.appearance(loaded).weight, rRich.weight);
assert.equal(J.save(loaded), raw);

console.log('PASS diet-policy-test.cjs');
