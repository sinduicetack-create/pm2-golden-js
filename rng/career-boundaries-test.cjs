'use strict';
const assert = require('node:assert/strict');
const {career63} = require('./career-ending.cjs');
const {fixedRatingsAfterFirst, rows} = require('./career-boundaries-oracle.json');

const reference = {skills:[15,4,0,15,8,5,20,10,11,19,22,28],
                   sin:0,moral:41,art:10,marriagePrimary:0};
for (const [rating, xp, group, code] of rows) {
  const got = career63({...reference, ratings:[rating,...fixedRatingsAfterFirst]});
  // These other occupation codes are intentionally not playable until verified in the original UI.
  assert.equal(got.code, group === 7 ? code : null, `rating ${rating}, XP ${xp}`);
}
