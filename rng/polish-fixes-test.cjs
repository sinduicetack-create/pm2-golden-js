'use strict';
// Polish regression: street mystery-shop entry route + activity dialogue / 略過 layout.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Journey = require('./journey.cjs');

const classic = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'pm2-classic-640.js'), 'utf8');
const journeyUi = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'journey.js'), 'utf8');
const template = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'journey-template.html'), 'utf8');
const built = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'Journey.html'), 'utf8');

// 1. Street 神秘商店 button routes through the existing enterMysteryShop path.
assert.ok(classic.includes("{act:'mystery',label:'神秘商店'"), 'street hub still lists 神秘商店');
assert.ok(classic.includes("if(d.act==='mystery'&&typeof bridge.enterMysteryShop==='function')bridge.enterMysteryShop();else bridge.takeAction(d.act);"), 'street 神秘商店 uses enterMysteryShop');
assert.ok(!classic.includes("b.append(cv,sp);b.onclick=()=>globalThis.PM2Bridge.takeAction(d.act);"), 'street buttons no longer call engine mystery directly');
assert.ok(journeyUi.includes('enterMysteryShop:()=>enterMysteryShop(current)'), 'bridge exposes enterMysteryShop');
assert.ok(built.includes('enterMysteryShop:()=>enterMysteryShop(current)'), 'built Journey.html exposes enterMysteryShop');
assert.ok(/function enterMysteryShop\(state\)\{[\s\S]*?Journey\.act\(next,'town-z'\)[\s\S]*?takeAction\(next,'mystery'\)/.test(journeyUi), 'enterMysteryShop re-enters via town-z');

// Engine: plain street (special=false) rejects direct mystery; the town-z route opens the shop and leaving returns to the street.
{
  let street = Journey.act(Journey.fresh('小晴', 'A'), 'town');
  assert.equal(street.phase, 'town');
  assert.equal(!!street.special, false);
  assert.throws(() => Journey.act(street, 'mystery'), 'direct mystery from the plain street is rejected');
  let z = Journey.act(Journey.act(street, 'back'), 'town-z');
  assert.equal(z.phase, 'town');
  assert.equal(z.special, true);
  let shop = Journey.act(z, 'mystery');
  assert.equal(shop.phase, 'mystery');
  shop = Journey.act(shop, 'mystery-upper');
  assert.equal(shop.phase, 'mystery-upper');
  shop = Journey.act(shop, 'back');
  assert.equal(shop.phase, 'mystery');
  const left = Journey.act(shop, 'back');
  assert.equal(left.phase, 'town', 'leaving mystery shop returns to the street');
}

// 2. Activity dialogue: 略過 sits at the top-right (beside the short day banner), text uses compact font/line-height.
for (const [name, src] of [['template', template], ['built', built]]) {
  const dlg = /#s640AnimDialogue\{([^}]*)\}/.exec(src)?.[1] || '';
  const skip = /#s640AnimSkip\{([^}]*)\}/.exec(src)?.[1] || '';
  assert.ok(/height:141px/.test(dlg) && /width:243px/.test(dlg), name + ' dialogue box keeps original size');
  assert.ok(/font:700 12px\/17px/.test(dlg), name + ' dialogue uses 12px/17px text');
  assert.ok(/overflow:hidden/.test(dlg), name + ' dialogue clips nothing outside');
  assert.ok(/top:4px/.test(skip) && /bottom:auto/.test(skip), name + ' 略過 moved to top-right');
  assert.ok(!/bottom:6px/.test(skip), name + ' 略過 no longer anchored at bottom');
}

console.log('Polish fixes (street mystery shop route + activity dialogue layout) verified');
