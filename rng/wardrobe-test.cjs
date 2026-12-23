'use strict';
const assert = require('node:assert/strict');
const Journey = require('./journey.cjs');
const Wardrobe = require('./wardrobe.cjs');
const Town = require('./town.cjs');
const dissolve = require('../webtest/outfit-dissolve.cjs');
const serveLocal = require('../webtest/serve-local.cjs');

// 1. Default wardrobe state (lazy on untouched state to keep v1 save SHA-256 intact) & original PM2 catalog integrity
const s0 = Journey.create('小櫻', false, 'A', 1, 2);
const w0 = Journey.normalizeWardrobe(s0);
assert.equal(w0.baseColor, 'pink');
assert.deepEqual(w0.unlockedBaseColors, ['navy', 'white', 'pink']);
assert.deepEqual(w0.ownedOutfits, []);
assert.equal(w0.equippedExpansionOutfitId, null);
assert.equal(w0.outerRemoved, false);

// Original PM2 clothingStock remains 100% untouched (IDs 44..49)
assert.deepEqual(
  Town.clothingStock.map(([id]) => id),
  [44, 45, 46, 47, 48, 49],
  'original PM2 clothingStock IDs untouched'
);

// 2. Legacy v1 save backward compatibility (no wardrobe field in saved JSON)
const legacyDoc = JSON.parse(Journey.save(s0));
assert.equal(Object.hasOwn(legacyDoc.state, 'wardrobe'), false, 'untouched state omits wardrobe for v1 save hash compatibility');
const loadedLegacy = Journey.load(JSON.stringify(legacyDoc));
const wLegacy = Journey.normalizeWardrobe(loadedLegacy);
assert.equal(wLegacy.baseColor, 'pink');
assert.deepEqual(wLegacy.unlockedBaseColors, ['navy', 'white', 'pink']);

// 3. Base underwear color switching & invalid color rejection
let s = Journey.act(s0, 'wardrobe');
assert.equal(s.phase, 'wardrobe');
for (const color of ['navy', 'white', 'pink']) {
  s = Journey.act(s, 'wardrobe:base:' + color);
  assert.equal(s.wardrobe.baseColor, color, 'should switch baseColor to ' + color);
}
for (const bad of ['red', '', '../navy', 'PINK', 'navy/10_medium_base.png']) {
  assert.throws(() => Journey.act(s, 'wardrobe:base:' + bad), /無效的基底內衣顏色/, 'should reject invalid color ' + bad);
}

// 4. Expansion catalog filtering (ready vs coming_soon) & clothing store purchase
const activeShelf = Wardrobe.expansionClothingStock('clothes');
assert.ok(activeShelf.some(x => x.id === 'outfit-gym-candidate'), 'outfit-gym-candidate is listed on clothes shelf');
assert.ok(activeShelf.every(x => x.status === 'ready' && x.shopListed === true), 'only ready + shopListed items appear on shelf');
assert.ok(Wardrobe.EXPANSION_OUTFITS.some(x => x.status === 'coming_soon'), 'reserved coming_soon mount points exist in catalog');

// Buy outfit-gym-candidate at clothes shop (price 180G, starting gold is 500G)
s = Journey.act(s, 'back');
assert.equal(s.phase, 'plan');
s = Journey.act(s, 'town');
s = Journey.act(s, 'clothes');
const goldBefore = s.gold;
s = Journey.act(s, 'buy-exp:outfit-gym-candidate');
assert.equal(s.gold, goldBefore - 180, 'gold deducted via wallet.cjs');
assert.deepEqual(s.wardrobe.ownedOutfits, ['outfit-gym-candidate']);

// Duplicate purchase rejected
assert.throws(() => Journey.act(s, 'buy-exp:outfit-gym-candidate'), /已經擁有這件服裝/);

// Coming-soon / unknown expansion outfit rejected
assert.throws(() => Journey.act(s, 'buy-exp:outfit-ribbon-onepiece'), /服裝店沒有這件擴充商品/);
assert.throws(() => Journey.act(s, 'buy-exp:does-not-exist'), /服裝店沒有這件擴充商品/);

// Insufficient funds rejection
const poorState = { ...Journey.act(Journey.act(s0, 'town'), 'clothes'), gold: 50 };
assert.throws(() => Wardrobe.buyExpansionOutfit(poorState, 'outfit-gym-candidate'), /金錢不足/);

// Discount formula matches original PM2 effectiveDiscountWord (5% per 100, capped 50%)
assert.equal(Wardrobe.expansionOutfitPrice('outfit-gym-candidate', 0), 180);
assert.equal(Wardrobe.expansionOutfitPrice('outfit-gym-candidate', 200), 162); // 10% off
assert.equal(Wardrobe.expansionOutfitPrice('outfit-gym-candidate', 1000), 90); // 50% cap

// Also buy original outfit #46 (棉紗的洋裝, 500G) after topping up via mystery grant to verify coexistence
// First buy #44 (夏服 100G) which fits in remaining 320G!
s = Journey.act(s, 'buy44');
assert.ok(s.bag.includes(44), 'original clothing purchase still works');

// 5. Wardrobe equip/unequip original + expansion outfits & stat bonuses
s = Journey.act(s, 'back'); // town
s = Journey.act(s, 'back'); // plan
s = Journey.act(s, 'wardrobe');

const baseStats = Journey.equippedStats(s);
// Equip expansion outfit: charm +8, sense +5
s = Journey.act(s, 'wardrobe:equip:outfit-gym-candidate');
assert.equal(s.wardrobe.equippedExpansionOutfitId, 'outfit-gym-candidate');
assert.equal(s.wardrobe.outerRemoved, false);
const expStats = Journey.equippedStats(s);
assert.equal(expStats.charm, baseStats.charm + 8, 'expansion outfit charm bonus applied');
assert.equal(expStats.sense, baseStats.sense + 5, 'expansion outfit sense bonus applied');
assert.equal(Journey.equipmentBonusLabel('outfit-gym-candidate'), '魅力+8 感受+5');
assert.equal(Journey.activeOutfitSummary(s).kind, 'expansion');
assert.equal(Journey.activeOutfitSummary(s).outfitKey, 'exp:outfit-gym-candidate');

// Unequip outer outfit -> base underwear mode, bonuses cleared
s = Journey.act(s, 'wardrobe:unequip');
assert.equal(s.wardrobe.outerRemoved, true);
assert.equal(s.wardrobe.equippedExpansionOutfitId, null);
const unequipStats = Journey.equippedStats(s);
assert.equal(unequipStats.charm, baseStats.charm, 'unequipping outer outfit clears expansion charm bonus');
assert.equal(unequipStats.sense, baseStats.sense, 'unequipping outer outfit clears expansion sense bonus');
assert.equal(Journey.activeOutfitSummary(s).kind, 'base');
assert.equal(Journey.activeOutfitSummary(s).outfitKey, 'base:pink');

// Switch base underwear to navy while outer is removed
s = Journey.act(s, 'wardrobe:base:navy');
assert.equal(Journey.activeOutfitSummary(s).outfitKey, 'base:navy');

// Re-equip original outfit #44 -> clears outerRemoved and equippedExpansionOutfitId
s = Journey.act(s, 'wardrobe:equip:44');
assert.equal(s.outfit, 44);
assert.equal(s.wardrobe.outerRemoved, false);
assert.equal(s.wardrobe.equippedExpansionOutfitId, null);
assert.equal(Journey.activeOutfitSummary(s).kind, 'original');
assert.equal(Journey.activeOutfitSummary(s).outfitKey, 'orig:44');

// Equipping unowned expansion outfit throws
assert.throws(() => Journey.act(s, 'wardrobe:equip:outfit-ribbon-onepiece'), /衣櫃裡沒有這件擴充服裝/);

// 6. Save / load round-trip preserves full wardrobe state
s = Journey.act(s, 'wardrobe:equip:outfit-gym-candidate');
s = Journey.act(s, 'wardrobe:base:white');
const savedJson = Journey.save(s);
const reloaded = Journey.load(savedJson);
assert.deepEqual(reloaded.wardrobe, s.wardrobe, 'save/load round-trip preserves wardrobe state');
assert.equal(reloaded.wardrobe.baseColor, 'white');
assert.equal(reloaded.wardrobe.equippedExpansionOutfitId, 'outfit-gym-candidate');

// 7. Route whitelist & path-traversal validation for /local-outfit-base/ and /local-outfit-exp/
for (const color of ['navy', 'white', 'pink']) {
  assert.equal(dissolve.baseSpriteUrl(10, 'medium', color), '/local-outfit-base/' + color + '/10_medium_base.png');
  assert.equal(dissolve.isValidBaseRoutePath(color + '/14_medium_base.png'), true);
  const cands = serveLocal.resolveBaseOutfitCandidates(color + '/14_medium_base.png');
  assert.ok(Array.isArray(cands) && cands.length > 0, 'serve-local resolves ' + color + '/14_medium_base.png');
}
// Backward-compatible default path still accepted
assert.equal(dissolve.baseSpriteUrl(14, 'medium'), '/local-outfit-base/14_medium_base.png');
assert.ok(Array.isArray(serveLocal.resolveBaseOutfitCandidates('14_medium_base.png')));

// Reject path traversal & invalid colors
for (const bad of [
  'red/10_medium_base.png',
  '../navy/10_medium_base.png',
  'navy/../10_medium_base.png',
  'navy/10_medium_base.png?x=1',
  'navy/9_medium_base.png',
  'navy/18_heavy_base.png',
  'navy/10_slim_base.png',
  'navy\\10_medium_base.png',
  ''
]) {
  assert.equal(dissolve.isValidBaseRoutePath(bad), false, 'dissolve should reject base route ' + bad);
  assert.equal(serveLocal.resolveBaseOutfitCandidates(bad), null, 'serve-local should reject base route ' + bad);
}

// Expansion route whitelist
assert.equal(Wardrobe.expansionSpriteUrl('outfit-gym-candidate', 14, 'medium'), '/local-outfit-exp/outfit-gym-candidate/14_medium_base.png');
assert.ok(Array.isArray(serveLocal.resolveExpansionOutfitCandidates('outfit-gym-candidate/14_medium_base.png')));
for (const bad of [
  '../outfit-gym-candidate/14_medium_base.png',
  'outfit-ribbon-onepiece/14_medium_base.png',
  'outfit-gym-candidate/../14_medium_base.png',
  'outfit-gym-candidate/14_medium_51.png',
  'unknown-dir/10_medium_base.png'
]) {
  assert.equal(serveLocal.resolveExpansionOutfitCandidates(bad), null, 'serve-local should reject exp route ' + bad);
}

// 8. Dissolve trigger works for outfitKey transitions (orig -> exp -> base:navy -> base:pink)
const metaOrig = { outfitId: 43, outfitKey: 'orig:43', age: 10, form: 'medium', pose: 'standing', phase: 'wardrobe' };
const metaExp = { outfitId: 43, outfitKey: 'exp:outfit-gym-candidate', age: 10, form: 'medium', pose: 'standing', phase: 'wardrobe' };
const metaBaseNavy = { outfitId: 43, outfitKey: 'base:navy', age: 10, form: 'medium', pose: 'standing', phase: 'wardrobe' };
const metaBasePink = { outfitId: 43, outfitKey: 'base:pink', age: 10, form: 'medium', pose: 'standing', phase: 'wardrobe' };
assert.equal(dissolve.shouldTriggerDissolve(metaOrig, metaExp), true);
assert.equal(dissolve.shouldTriggerDissolve(metaExp, metaBaseNavy), true);
assert.equal(dissolve.shouldTriggerDissolve(metaBaseNavy, metaBasePink), true);
assert.equal(dissolve.shouldTriggerDissolve(metaBasePink, metaBasePink), false);


// ---------------------------------------------------------------------------
// T-32: directDissolve flags (original #44/#47/#50, expansion default false)
// ---------------------------------------------------------------------------
{
  const catalog = require('./wardrobe-catalog.json');
  const direct = catalog.filter(x => x.directDissolve === true).map(x => x.id);
  assert.deepEqual(direct, [44, 47, 50], 'only #44, #47, #50 are directDissolve');
  for (const row of catalog) {
    assert.equal(Wardrobe.isDirectDissolveOutfit(row.id), [44, 47, 50].includes(row.id));
    // original ids, prices unchanged
    assert.equal(typeof row.price, 'number');
  }
  assert.deepEqual(catalog.map(x => [x.id, x.price]), [[43,0],[44,70],[45,120],[46,500],[47,2000],[48,3000],[49,2800],[50,4000],[51,5000],[52,3000],[53,1200]], 'original ids/prices untouched');
  const Journey2 = require('./journey.cjs');
  assert.equal(typeof Journey2.shouldUseDirectDissolve, 'function', 'Journey exposes shouldUseDirectDissolve');
  assert.equal(Journey2.isDirectDissolveOutfit('orig:44'), true);
  assert.equal(Journey2.shouldUseDirectDissolve({kind:'original',outfitKey:'orig:43'}, {kind:'original',outfitKey:'orig:50'}), true);
  assert.equal(Journey2.shouldUseDirectDissolve({kind:'original',outfitKey:'orig:43'}, {kind:'original',outfitKey:'orig:46'}), false);
  assert.equal(Journey2.shouldUseDirectDissolve({kind:'original',outfitKey:'orig:43'}, {kind:'original',outfitKey:'orig:46'}, {hasBase:false}), true);
  assert.equal(Journey2.shouldUseDirectDissolve({kind:'base',outfitKey:'base:navy'}, {kind:'base',outfitKey:'base:white'}), true);
  const exp = require('./data/wardrobe-expansion.json');
  for (const o of exp.outfits) assert.equal(Wardrobe.isDirectDissolveOutfit(o.id), o.directDissolve === true);
  // omitted directDissolve defaults to false
  assert.equal(Wardrobe.isDirectDissolveOutfit('not-in-catalog'), false);
}

console.log('wardrobe-test: all assertions passed');
