'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const OD = require('./orig-dialogues.cjs');
const OP = require('./orig-portraits.cjs');

// 1. Verify all 871 original dialogue records
assert.strictEqual(OD.ALL_DIALOGUES.length, 871, 'Expected exactly 871 original dialogue records');
assert.strictEqual(Object.keys(OD.BY_ID).length, 871, 'Expected 871 unique dialogue IDs');

const byCat = {};
for (const d of OD.ALL_DIALOGUES) byCat[d.category] = (byCat[d.category] || 0) + 1;
assert.deepStrictEqual(byCat, {
  shops: 130,
  main_menu: 92,
  castle: 212,
  classes: 202,
  jobs: 235,
});

// 2. Verify all 10 course descriptions, 15 job descriptions, 4 errantry, 7 rest, 4 diet
const COURSES = ['science', 'poetry', 'theology', 'strategy', 'sword', 'combat', 'magic', 'etiquette', 'painting', 'dance'];
for (const c of COURSES) {
  const desc = OD.getCourseDesc(c);
  assert.ok(desc && desc.length >= 6, 'Missing course desc for ' + c);
  const intro = OD.getClassDialogue(c, 'intro');
  assert.ok(intro.text.length > 0, 'Missing class intro for ' + c);
  assert.strictEqual(intro.portraitId, OP.TEACHER_PORTRAITS[c].portraitId, 'Teacher portrait mismatch for ' + c);
}

const ENGINE_JOBS = ['housework', 'nursery', 'job34', 'farm', 'church', 'job37', 'job38', 'hairdresser', 'job39', 'job40', 'job41', 'job42', 'job43', 'job44', 'nightclub'];
for (const j of ENGINE_JOBS) {
  const desc = OD.getJobDesc(j);
  assert.ok(desc && desc.length >= 6, 'Missing job desc for ' + j);
  const intro = OD.getJobDialogue(j, 'intro');
  assert.ok(intro.text.length > 0, 'Missing job intro for ' + j);
  assert.strictEqual(intro.portraitId, OP.JOB_EMPLOYER_PORTRAITS[j].portraitId, 'Employer portrait mismatch for ' + j);
}

for (const r of ['expedition-east', 'expedition-west', 'expedition-south', 'expedition-north']) {
  assert.ok(OD.getErrantryDesc(r).length > 8, 'Missing errantry desc for ' + r);
  assert.ok(OD.getErrantryDepart(r, '瑪莉').includes('瑪莉'), 'Errantry depart format failed for ' + r);
}

for (const k of ['free', 'vacation-mountain', 'vacation-coast', 'surveillance', 'care-family', 'care-steward', 'care-sanatorium']) {
  assert.ok(OD.getRestDesc(k).length > 4, 'Missing rest desc for ' + k);
}

for (const d of ['normal', 'rich', 'maintain', 'slim']) {
  assert.ok(OD.getDietDesc(d).includes('伙食費'), 'Missing original diet comment for ' + d);
}

// 3. Verify shops (owner + clerk) & formatting
assert.strictEqual(OD.getDialogue('shop.street.prompt'), '到街上逛逛，要去那兒好呢？');
assert.strictEqual(OD.getShopDialogue('weapon', 'greet', { clerk: false }).portraitId, 74);
assert.strictEqual(OD.getShopDialogue('weapon', 'greet', { clerk: true }).portraitId, 98);
assert.strictEqual(OD.getShopDialogue('general', 'greet', { clerk: false }).portraitId, 76);
assert.strictEqual(OD.getShopDialogue('general', 'greet', { clerk: true }).portraitId, 99);
assert.strictEqual(OD.getShopDialogue('restaurant', 'greet', { clerk: false }).portraitId, 64);
assert.strictEqual(OD.getShopDialogue('restaurant', 'greet', { clerk: true }).portraitId, 101);
assert.strictEqual(OD.getShopDialogue('hospital', 'not_sick').text, '『這裡是醫院，請妳生病的時候再來。』');
assert.strictEqual(OD.getShopDialogue('mystery', 'greet').text, '『歡迎進入神秘商店。』');
assert.strictEqual(OD.formatDialogue('shop.general.price', '長劍', 200), '『長劍的價格是200Ｇ。』');

// 4. Verify castle dialogues across all 10 NPCs
for (const npc of ['guard', 'knight', 'general', 'minister', 'bishop', 'favorite', 'queen', 'king']) {
  for (const br of ['refused', 'full', 'zero', 'gain']) {
    const res = OD.getCastleDialogue(npc, br);
    assert.ok(res.lines.length >= 1, 'Missing castle dialogue for ' + npc + '.' + br);
  }
}
assert.ok(OD.getCastleDialogue('jester', 'socialHigh').lines.length >= 1);
assert.ok(OD.getCastleDialogue('officer', 'first.ask').lines.length >= 1);

// 5. Verify all 62 original portrait entries + 10 guardians (F187-F196)
assert.strictEqual(OP.ALL_PORTRAITS.length, 62, 'Expected 62 original portrait entries');
assert.strictEqual(OP.SHOP_PORTRAITS.fortune.portraitId, 130, 'Fortune teller must use F130');
assert.strictEqual(OP.CUBE_PORTRAITS.default, 39, 'Cube everyday default must use F039');
assert.strictEqual(OP.GUARDIAN_PORTRAITS.length, 10, 'Expected 10 guardian deity portraits F187-F196');
for (let p = 0; p < 10; p++) {
  const g = OP.guardianPortraitForState({ planet: p });
  assert.strictEqual(g.portraitId, 187 + p, 'Guardian planet ' + p + ' mismatch');
}
assert.strictEqual(OP.activityPortraitForKind('science').portraitId, 51);
assert.strictEqual(OP.activityPortraitForKind('dance').portraitId, 60);
assert.strictEqual(OP.activityPortraitForKind('nightclub').portraitId, 73);
assert.strictEqual(OP.activityPortraitForKind('housework').portraitId, 39);
assert.strictEqual(OP.shopPortraitForPhase('fortune').portraitId, 130);
assert.strictEqual(OP.shopPortraitForPhase('arms', { clerk: true }).portraitId, 98);

// 6. Verify classic 640 UI & journey.js removed fabricated descriptions and fixed portraits
const classicSrc = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'pm2-classic-640.js'), 'utf8');
const journeySrc = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'journey.js'), 'utf8');
assert.ok(!classicSrc.includes('循序漸進，便有成果。'), 'Hardcoded fallback line must be removed');
assert.ok(!classicSrc.includes("showNpcLeftDialogue('占卜師',greet,53,"), 'Fortune teller must not use F053');
assert.ok(!classicSrc.includes("void loadFaceInto($('s640ButlerFace'),50);"), 'Schedule butler face must not hardcode F050');
assert.ok(classicSrc.includes('guardianPortraitForState'), 'System menu must use guardianPortraitForState (F187-F196)');
assert.ok(!journeySrc.includes('武器屋 · 點選即購買，回育成畫面穿戴'), 'Custom arms explanation must be removed');
assert.ok(!journeySrc.includes('服裝店・選購後放入背包或衣櫃，不會自動換上。'), 'Custom clothes explanation must be removed');
assert.ok(!journeySrc.includes('醫師診察：目前不需要治療。'), 'Custom hospital explanation must be removed');

console.log('orig-dialogues-portraits-test: OK (871 dialogues, 62 portraits, 10 guardians verified)');
