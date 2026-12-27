'use strict';
const a = require('node:assert/strict');
const J = require('./journey.cjs');
const { eastDragonSettlement } = require('./east-dragons-study.cjs');
const { forestTreeBranch } = require('./forest-story-study.cjs');
const { mysteryGoods, forestGearAllowed, equippedStats, equip } = require('./town.cjs');
const { sellItem, saleCatalog } = require('./shop-sale.cjs');
const { hospitalQuote } = require('./care.cjs');
const { resolveEnding } = require('./ending-resolver.cjs');

// 1. Camping: East Fairy Ball (sense >= 200, stump) & Fairy Tea Party (sense >= 150, ruins)
{
  let s = J.create('Batch2', true);
  s.sense = 220; s.stamina = 80; s.art = 10; s.cook = 15; s.stress = 60;
  s = J.act(s, 'expedition-east');
  const day = s.date.day;
  s = J.act(s, 'expedition-camp:' + day + ':stump');
  a.equal(s.stress, 0, 'East Fairy Ball resets stress to 0');
  a.ok(s.stamina >= 74 && s.stamina <= 78, 'East Fairy Ball stamina -2..6');
  a.ok(s.art >= 15 && s.art <= 20, 'East Fairy Ball art +5..10');
  a.equal(s.expedition.fairyBallSeen, true);
  a.throws(() => J.act(s, 'expedition-camp:' + day + ':stump'), 'Once per expedition');

  s.stress = 45;
  s = J.act(s, 'expedition-camp:' + day + ':ruins');
  a.equal(s.stress, 0, 'East Fairy Tea Party resets stress to 0');
  a.ok(s.cook >= 40 && s.cook <= 50, 'East Fairy Tea Party cook +25..35');
  a.equal(s.expedition.fairyTeaSeen, true);
  let tape = J.act(J.create('CampTape', true), 'expedition-east');
  tape = J.act(tape, 'expedition-camp:' + tape.date.day + ':rest');
  a.deepEqual(J.load(J.save(tape)), tape, 'Camp state persists through save/load');
}

// 2. Camping: South Fairy Ball (sense >= 200) & Fairy Tea Party (sense >= 50)
{
  let s = J.create('Batch2S', true);
  s.sense = 60; s.cook = 10; s.stress = 50;
  s = J.act(s, 'expedition-south');
  const day = s.date.day;
  a.throws(() => J.act(s, 'expedition-camp:' + day + ':island-ball'), 'South Fairy Ball needs sense >= 200');
  s = J.act(s, 'expedition-camp:' + day + ':island-tea');
  a.equal(s.stress, 0);
  a.ok(s.cook >= 15 && s.cook <= 25, 'South Fairy Tea Party cook +5..15');

  s.sense = 210; s.stamina = 90; s.art = 20; s.stress = 40;
  s = J.act(s, 'expedition-camp:' + day + ':island-ball');
  a.equal(s.stress, 0);
  a.ok(s.stamina >= 80 && s.stamina <= 85, 'South Fairy Ball stamina -5..10');
  a.ok(s.art >= 28 && s.art <= 35, 'South Fairy Ball art +8..15');
}

// 3. Camping: Unicorn (all regions, item 23 return vs keep)
{
  let s = J.create('Unicorn', true);
  s.bag = [23]; s.sense = 100; s.temperament = 81;
  s = J.act(s, 'expedition-north');
  const day = s.date.day;
  const ret = J.act(s, 'expedition-camp:' + day + ':unicorn-return');
  a.equal(ret.sense, 150, 'Returning Unicorn Flute gives sense +50 (72:08CA)');
  a.equal(ret.bag.includes(23), false, 'Item 23 consumed on return');
  a.equal(ret.unicornDecision.choice, 'return');

  const keep = J.act(s, 'expedition-camp:' + day + ':unicorn-keep');
  a.equal(keep.bag.includes(23), true, 'Item 23 kept');
  a.equal(keep.temperament, 41, 'Keeping halves temperament (81 - floor(81/2) = 41, 72:0A3F)');
  a.equal(J.unicornCampResult('keep', 100, 1).temperament, 0, 'Temperament 1 drops to 0 (72:0A4C)');
}

// 4. West Demon Deal (item 24: power / cash 1000 / cash-haggle 1500 / refuse -> battle)
{
  let base = J.create('Demon', true);
  base.bag = [24]; base.moral = 80; base.temperament = 50; base.charm = 40; base.magicPowerHidden = 15; base.gold = 500;
  base = J.act(base, 'expedition-west');
  const day = base.date.day;

  const p = J.act(base, 'west-demon-deal:' + day + ':power');
  a.equal(p.bag.includes(24), false);
  a.equal(p.magicPowerHidden, 25, 'magicPowerHidden +10 (74:0C9A)');
  a.equal(p.temperament, 150, 'temperament +100 (74:0C9F)');
  a.equal(p.charm, 140, 'charm +100 (74:0CA4)');
  a.equal(p.moral, 0, 'moral = 0 (74:0CA9)');

  const c1 = J.act(base, 'west-demon-deal:' + day + ':cash');
  a.equal(c1.gold, base.gold + 1000, 'cash = +1000G');
  a.equal(c1.bag.includes(24), false);

  const c2 = J.act(base, 'west-demon-deal:' + day + ':cash-haggle');
  a.equal(c2.gold, base.gold + 1500, 'cash-haggle = +1500G (74:0F26)');
  a.equal(c2.bag.includes(24), false);

  const ref = J.act(base, 'west-demon-deal:' + day + ':refuse');
  a.equal(ref.phase, 'expedition-combat', 'refuse enters battle');
  a.equal(ref.expedition.battle.demonDeal, true);
  a.equal(ref.bag.includes(24), true);
  let dtape = ['town-z','mystery','grant10','town-z','mystery','mystery-lower','buy24','back','back','back','expedition-west'].reduce(J.act, J.create('DTape', true));
  dtape = J.act(dtape, 'west-demon-deal:' + dtape.date.day + ':cash-haggle');
  a.deepEqual(J.load(J.save(dtape)), dtape, 'Demon deal persists through save/load');
}

// 5. North Chests (49:2049..20ED): 1=item 36 冰魂 (type 4000), 2=item 7 東方片刃劍, 3=400G
{
  let s = J.create('NChest', true);
  s.trailCarryRules = true;
  s.stamina = 50; s.stress = 30; s.gold = 100;
  s = J.act(s, 'expedition-north');
  s = J.act(s, 'north-chest:1');
  a.ok(s.bag.includes(36), 'Chest 1 grants item 36 冰魂');
  a.equal(s.stamina, 60, 'Item 36 carry stamina +10');
  a.equal(s.stress, 20, 'Item 36 carry stress -10');
  s = J.act(s, 'north-chest:2');
  a.ok(s.bag.includes(7), 'Chest 2 grants item 7 東方片刃劍');
  const gBefore = s.gold; s = J.act(s, 'north-chest:3');
  a.equal(s.gold, gBefore + 400, 'Chest 3 grants 400G');
  a.throws(() => J.act(s, 'north-chest:3'), 'Chests are one-time');
  let ntape = ['expedition-north','north-chest:1','north-chest:2','north-chest:3'].reduce(J.act, J.create('NCTape', true));
  a.deepEqual(J.load(J.save(ntape)), ntape, 'North chests persist through save/load');
}

// 6. North Crystal Cabin (49:1469 -> 76:0A73)
{
  let s = J.create('NCry', true);
  s.bag = [27]; s.forestCrystalCount = 1;
  const hBefore = J.appearance(s).height;
  s = J.act(s, 'expedition-north');
  s = J.act(s, 'north-house-crystal:grow');
  a.equal(s.bag.includes(27), false, 'Cat eye consumed');
  a.equal(s.forestCrystalCount, 0);
  a.equal(J.appearance(s).height, hBefore + 100, 'Height +1cm (100 units)');
  a.equal(s.northCrystalVisits, 1);
  let ctape = ['town-z','mystery','grant10','town-z','mystery','mystery-upper','buy27','back','back','back','expedition-north','north-house-crystal:grow'].reduce(J.act, J.create('NCryTape', true));
  a.deepEqual(J.load(J.save(ctape)), ctape, 'North crystal cabin persists through save/load');
}

// 7. Wanted Criminals: spare sin +50 (71:041E) & defeat rescue charm >= 100 (71:094E -> butler +20, charm +25)
{
  const spare1 = eastDragonSettlement(1, { choice: 'spare', status: 0, region: 0, gold: 100, bag: 0, butler: 10, encounters: 0, direction: 1, sin: 20, charm: 50 });
  a.equal(spare1.gold, 180, 'Stage 1 spare = 80G');
  a.equal(spare1.sin, 70, 'Spare adds sin +50 (71:041E)');
  const spare2 = eastDragonSettlement(2, { choice: 'spare', status: 0, region: 2, gold: 100, bag: 0, butler: 10, encounters: 0, direction: 3, sin: 0, charm: 50 });
  a.equal(spare2.gold, 300, 'Stage 2 spare = 200G');
  a.equal(spare2.sin, 50);
  const spare3 = eastDragonSettlement(3, { choice: 'spare', status: 0, region: 3, gold: 100, bag: 0, butler: 10, encounters: 0, direction: 4, sin: 0, charm: 50 });
  a.equal(spare3.gold, 600, 'Stage 3 spare = 500G');
  a.equal(spare3.sin, 50);

  const loseLow = eastDragonSettlement(1, { choice: 'fight', status: 2, region: 0, gold: 100, bag: 0, butler: 10, encounters: 0, direction: 1, sin: 0, charm: 99 });
  a.equal(loseLow.butler, 12, 'Charm < 100 normal defeat butler +2');
  a.equal(loseLow.charm, 99);
  a.equal(loseLow.rescued, false);

  const loseHigh = eastDragonSettlement(1, { choice: 'fight', status: 2, region: 0, gold: 100, bag: 0, butler: 10, encounters: 0, direction: 1, sin: 0, charm: 100 });
  a.equal(loseHigh.butler, 30, 'Charm >= 100 butler rescue +20 (71:2B72)');
  a.equal(loseHigh.charm, 125, 'Charm >= 100 rescue charm +25 (71:2B84)');
  a.equal(loseHigh.rescued, true);
}

// 8. Sacred Tree Spirit iron equipment branch (all 6 iron IDs rejected, non-iron accepted)
{
  for (const id of [3, 4, 5, 7]) a.equal(forestTreeBranch(200, id, 0), 'rejects-iron', 'Iron weapon ' + id);
  for (const id of [12, 13]) a.equal(forestTreeBranch(200, 0, id), 'rejects-iron', 'Iron armor ' + id);
  for (const id of [1, 2, 6, 8, 9, 10]) a.equal(forestTreeBranch(200, id, 14), 'continues', 'Non-iron weapon ' + id);
}

// 9. Engine-rolled roadside pickup (east-pickup:<day>)
{
  let s = J.create('Pickup', true);
  s = J.act(s, 'expedition-east');
  const day = s.date.day;
  s = J.act(s, 'east-pickup:' + day);
  a.ok(s.expedition.lastPickup, 'Engine-rolled pickup recorded');
  a.ok(s.expedition.lastPickup.item > 0 || s.expedition.lastPickup.gold > 0);
  a.deepEqual(J.load(J.save(s)), s);
}

// 10. 恩賜之劍 (ID 8): forestGearAllowed, effective temperament +50 in guard & ending, unified royal_sword_sold event
{
  let s = J.create('Sword8', true);
  s.bag = [8, 9, 10];
  for (const id of [8, 9, 10]) {
    const eq = equip(s, id);
    a.equal(forestGearAllowed(eq), true, 'Prize sword ' + id + ' allowed in Errantry');
  }
  const s8 = equip({ ...s, temperament: 160, mannerHidden: 20, guardRelationship: 0 }, 8);
  a.equal(equippedStats(s8).temperament, 210);
  // Check ending resolver sees temperament +50
  const ePlain = resolveEnding({ ...s, temperament: 200, charm: 200, warrior: 0, magic: 0, social: 0, domestic: 0 });
  const eSword = resolveEnding({ ...s8, temperament: 150, charm: 200, warrior: 0, magic: 0, social: 0, domestic: 0 });
  a.equal(eSword.career.id, ePlain.career.id, 'Ending resolver uses ID 8 temperament +50');

  // Selling ID 8 produces unified dispatcher event
  const sold = sellItem({ ...s, bag: [8], warrior: 100, castleOriginalRelations: { king: 40, general: 20 } }, 0);
  a.equal(sold.lastEvent.id, 'royal_sword_sold');
  a.equal(sold.lastSale.event.id, 'royal_sword_sold');
  a.equal(sold.lastSale.event.title, '恩賜之劍的賣出');
}

// 11. Mystery Shop 24-slot exact pm2win.exe order (3:25B0 upper, 3:2A0B lower) & Hospital 2*illness (83:3867)
{
  a.deepEqual(
    mysteryGoods['mystery-upper'].map(([id, p]) => [id, p]),
    [[29,950],[8,2500],[25,1500],[10,5000],[37,1000],[31,800],[32,10],[53,1200],[27,600],[36,600],[30,800],[9,5000]]
  );
  a.deepEqual(
    mysteryGoods['mystery-lower'].map(([id, p]) => [id, p]),
    [[42,200],[52,3000],[26,500],[22,1000],[23,1000],[24,1200],[39,10],[34,1400],[105,1200],[104,500],[51,5000],[38,500]]
  );
  // Hospital fee verified pure 2 * illness independent of age (83:3867)
  a.equal(hospitalQuote({ age: 10, stress: 80, stamina: 30, moral: 50, faith: 50 }).listPrice, 100);
  a.equal(hospitalQuote({ age: 17, stress: 80, stamina: 30, moral: 50, faith: 50 }).listPrice, 100);
}

console.log('Batch 2 original PM2 events & binary verifications passed');
