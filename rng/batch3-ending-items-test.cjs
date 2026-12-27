'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { openGoldenISO, careerLastStem, MARRIAGE_EVENT_SPECS } = require('./iso-media.cjs');
const Journey = require('./journey.cjs');

// 1. Career LAST/Zxxx stem mapping
assert.equal(careerLastStem(1), 'Z001');
assert.equal(careerLastStem(2), 'Z002');
assert.equal(careerLastStem(60), 'Z060');
assert.equal(careerLastStem(74), 'Z060');
assert.equal(careerLastStem(38), null);
assert.equal(careerLastStem(44), null);
assert.equal(careerLastStem(61), null);
assert.equal(careerLastStem(999), null);

// 2. Marriage event CG & 8bpp face mapping
assert.equal(MARRIAGE_EVENT_SPECS[1].event, 'Z068');
assert.deepEqual([...MARRIAGE_EVENT_SPECS[1].faces], ['F199', 'F088', 'F200']);
assert.equal(MARRIAGE_EVENT_SPECS[2].event, 'Z069');
assert.deepEqual([...MARRIAGE_EVENT_SPECS[2].faces], ['F199', 'F201']);
assert.equal(MARRIAGE_EVENT_SPECS[3].event, 'Z070');
assert.deepEqual([...MARRIAGE_EVENT_SPECS[3].faces], ['F203', 'F204']);
assert.equal(MARRIAGE_EVENT_SPECS[4].event, 'Z072');
assert.equal(MARRIAGE_EVENT_SPECS[5].event, 'Z071');

// 3. Original home item dialogue & full bag classification
assert.equal(Journey.formatHomeItemUseLine(39, '奧莉薇'), '奧莉薇使用了營養素。\n體重加了十公斤。');
assert.equal(Journey.formatHomeItemUseLine(104, '奧莉薇'), '奧莉薇喝下了古代的牛奶。\n體重減輕了一公斤。');
assert.equal(Journey.formatHomeItemUseLine(105, '奧莉薇'), '奧莉薇使用了豐乳丸。\n胸圍增加了二公分。');
assert.equal(Journey.classifyBagItem(16).kind, 'adventure');
assert.equal(Journey.classifyBagItem(16).canUseHome, false);
assert.equal(Journey.classifyBagItem(17).kind, 'adventure');
for (const id of [18, 19, 20, 21]) {
  const c = Journey.classifyBagItem(id);
  assert.equal(c.kind, 'souvenir');
  assert.equal(c.canUseHome, false);
}
assert.equal(Journey.classifyBagItem(39).kind, 'consumable');
assert.equal(Journey.classifyBagItem(1).kind, 'gear');

// 4. Static regression guards on UI layer
const classicSrc = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'pm2-classic-640.js'), 'utf8');
assert.equal(classicSrc.includes('oa?.background||oa?.picture'), false, 'must not read wrong occupationArt fields');
assert.equal(classicSrc.includes('marriageArt(s.sign'), false, 'must pass s.planet, not s.sign, to marriageArt');
assert.equal(classicSrc.includes('disc.marriageArt(s.planet??0)'), true, 'must pass s.planet to marriageArt');
assert.equal(classicSrc.includes('disc.endingOpeningArt'), true, 'must call endingOpeningArt');
assert.equal(classicSrc.includes('disc.marriageEventArt'), true, 'must call marriageEventArt');
assert.equal(classicSrc.includes('playPm2Se('), true, 'must trigger SE feedback');

const tplSrc = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'journey-template.html'), 'utf8');
assert.equal(tplSrc.includes('grid-template-columns:repeat(2,minmax(0,1fr))'), true, 'catalog grid must prevent horizontal overflow');
assert.equal(tplSrc.includes('#s640TalkText{white-space:pre-line'), true, 'pre-line must be on #s640TalkText not #s640TalkDialogue');

// 5. Real ISO verification when local ISO is present
const isoPath = path.join(__dirname, '..', 'webtest', 'local-iso', 'PM1&2_v10_repaired.iso');
(async () => {
  if (fs.existsSync(isoPath)) {
    const fd = fs.openSync(isoPath, 'r');
    const stat = fs.fstatSync(fd);
    const isoFile = {
      size: stat.size,
      slice(start, end, type) {
        const len = Math.max(0, Math.min(end, stat.size) - start);
        const buf = Buffer.alloc(len);
        fs.readSync(fd, buf, 0, len, start);
        return new Blob([buf], { type: type || 'application/octet-stream' });
      }
    };
    try {
      const disc = await openGoldenISO(isoFile);

      // 18-year-old prelude END1/END2/END3
      const e1 = await disc.endingOpeningArt({ sin: 0, daughter: '奧莉薇' });
      const e2 = await disc.endingOpeningArt({ sin: 50, daughter: '奧莉薇' });
      const e3 = await disc.endingOpeningArt({ sin: 200, daughter: '奧莉薇' });
      assert.equal(e1.asset, 'END1'); assert.equal(e1.art.width, 640); assert.equal(e1.art.height, 480);
      assert.equal(e2.asset, 'END2'); assert.equal(e2.art.width, 640); assert.equal(e2.art.height, 480);
      assert.equal(e3.asset, 'END3'); assert.equal(e3.art.width, 640); assert.equal(e3.art.height, 480);

      // Queen career card: W017C + LAST/Z001 + LAST/Z001M
      const queen = await disc.occupationArt({ daughter: '奧莉薇', parent: '父親', planet: 0, ending: { code: 1, variant: 1 } });
      assert.equal(queen.cardAsset, 'W017C/Z001');
      assert.equal(queen.card.width, 640);
      assert.equal(queen.card.height, 480);
      assert.ok(queen.lines.length >= 4, 'Queen must decode original multi-segment lines');
      assert.equal(queen.pic.width, 96);
      assert.equal(queen.pic.height, 104);

      // Prince marriage: EVENT/Z068 + F199/F088/F200
      const prince = await disc.marriageEventArt({ daughter: '奧莉薇', parent: '父親', planet: 0 }, 1);
      assert.equal(prince.eventAsset, 'Z068');
      assert.equal(prince.eventPic.width, 280);
      assert.equal(prince.eventPic.height, 180);
      assert.deepEqual(prince.faces.map(f => f.id), ['F199', 'F088', 'F200']);
      assert.equal(prince.scene.width, 640);
      assert.equal(prince.scene.height, 480);
      assert.ok(prince.lines.length >= 1, 'Prince marriage must decode original segment 85 lines');

      // Father marriage: EVENT/Z069 + F199/F201
      const father = await disc.marriageEventArt({ daughter: '奧莉薇', parent: '父親', planet: 0 }, 2);
      assert.equal(father.eventAsset, 'Z069');
      assert.equal(father.eventPic.width, 280);
      assert.equal(father.eventPic.height, 180);
      assert.deepEqual(father.faces.map(f => f.id), ['F199', 'F201']);
      assert.equal(father.scene.width, 640);
      assert.equal(father.scene.height, 480);
      assert.ok(father.lines.length >= 1, 'Father marriage must decode original segment 85 lines');

      // Butler marriage: EVENT/Z070 + F203/F204
      const butler = await disc.marriageEventArt({ daughter: '奧莉薇', parent: '父親', planet: 0 }, 3);
      assert.equal(butler.eventAsset, 'Z070');
      assert.deepEqual(butler.faces.map(f => f.id), ['F203', 'F204']);
    } finally {
      fs.closeSync(fd);
    }
  }
  console.log('batch3-ending-items-test: ALL PASSED');
})().catch(err => { console.error(err); process.exit(1); });
