'use strict';
// Batch 2D regression: parity playtest 3xP1 + 5xP2 (classic 640 stage).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Journey = require('./journey.cjs');

const classic = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'pm2-classic-640.js'), 'utf8');
const journeyUi = fs.readFileSync(path.join(__dirname, '..', 'webtest', 'journey.js'), 'utf8');

// P1-1: original teacher/boss line wins over the #activityResult stat summary; system notices still win.
assert.ok(classic.includes("(extraLine||(origActLine?(speakerPrefix+origActLine):'')||$('activityResult')?.textContent||'')"), 'P1-1 activity text priority');
assert.ok(!classic.includes("extraLine||$('activityResult')?.textContent||(speakerPrefix+origActLine)"), 'P1-1 old short-circuit removed');
assert.ok(classic.includes("if(scene?.insufficientGold)extraLine='金額不足！'"), 'P1-1 insufficient gold notice kept');

// P1-2: father reply continue / ESC returns to plan (two engine backs), engine semantics confirmed.
assert.ok(classic.includes("$('s640TalkContinue').onclick=()=>finishFatherReply();"), 'P1-2 continue wired');
assert.ok(classic.includes("if(lastState.phase==='father-reply'){finishFatherReply();return;}"), 'P1-2 ESC wired');
assert.ok(/function finishFatherReply\(\)\{[\s\S]*?phase==='father-reply'\)bridge\.takeAction\('back'\);[\s\S]*?phase==='father-talk'\)bridge\.takeAction\('back'\);/.test(classic), 'P1-2 helper backs out twice');
{
  let s = Journey.fresh('小晴', 'A');
  s = Journey.act(s, 'father-talk');
  assert.equal(s.phase, 'father-talk');
  s = Journey.act(s, 'father-recent');
  assert.equal(s.phase, 'father-reply');
  s = Journey.act(s, 'back');
  assert.equal(s.phase, 'father-talk', 'one back from father-reply lands on father-talk');
  s = Journey.act(s, 'back');
  assert.equal(s.phase, 'plan', 'second back returns to plan');
}

// P1-3: no written stat summary appended to original father / palace dialogue.
assert.ok(!classic.includes("(lastFatherLine?lastFatherLine+'\\n':'')+summary"), 'P1-3 father summary removed');
assert.ok(classic.includes("$('s640TalkText').textContent=lastFatherLine||'';"), 'P1-3 father reply shows only original line');
assert.ok(classic.includes("const line=dlgObj?.lines?.length?origText:(origText+"), 'P1-3 palace uses pure original text');
assert.ok(!classic.includes("const line=origText+(evText"), 'P1-3 palace old concatenation removed');

// P2-1: fortune house shows in-world fortune teller lines, hints live in panel subtitle.
assert.ok(!classic.includes('請在上方挑選想鎖定的目標職業'), 'P2-1 tutorial text removed');
assert.ok(!classic.includes('水晶球已鎖定【'), 'P2-1 anchored tutorial text removed');
assert.ok(classic.includes('要不要讓我看看妳的未來呢？'), 'P2-1 fortune teller greeting');

// P2-2: wardrobe dialogue without UI explanation.
assert.ok(!classic.includes('切換時會播放點陣換裝轉場'), 'P2-2 UI explanation removed');
assert.ok(!classic.includes('【洋娃娃換裝屋】現在穿著'), 'P2-2 label-style text removed');
assert.ok(!classic.includes('點陣換裝過場基底'), 'P2-2 section label cleaned');

// P2-3: empty schedule slots become free; itinerary overlay never shows notebook fallback.
assert.ok(classic.includes("const slots=sched.periods.map((_,i)=>sched.slots[i]||'free');"), 'P2-3 empty slots filled with free');
assert.ok(/if\(s\.phase==='itinerary'\)\{\s*\/\/ Never expose[\s\S]*?scheduleItineraryContinue\(\);/.test(classic), 'P2-3 itinerary overlay guarded');
assert.ok(journeyUi.includes('本期已結束。剩餘安排：'), 'P2-3 notebook text still exists only in hidden notebook UI');

// P2-4: illness ending footer without reverse-engineering label.
assert.ok(!classic.includes('Seg 17'), 'P2-4 Seg label removed');

// P2-5: mystery shop catalog skips debug grants and QA enable buttons.
assert.ok(classic.includes("if(orig.id==='grant1'||orig.id==='grant10'||orig.id.endsWith('-enable'))continue;"), 'P2-5 catalog filter');
assert.ok(journeyUi.includes("if(!qaMode)options=options.filter(id=>!['grant1','grant10'].includes(id))"), 'P2-5 formal mode hides grants');

console.log('Batch 2D parity fixes (3xP1 + 5xP2) verified');
