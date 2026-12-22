'use strict';
const { healthStatus } = require('./health.cjs');
const { castleOriginalVisitors, castleOriginalMenu } = require('./castle-fidelity.cjs');
const { debitWalletFloor } = require('./wallet.cjs');
const { starterProfile } = require('./startup-zodiac.cjs');
const { i16, add16 } = require('./win16-width.cjs');

const SPECIAL_EVENTS = Object.freeze(require('./data/special-events-table.json'));
const EVENT_BY_ID = new Map(SPECIAL_EVENTS.map(e => [e.id, e]));

// Original PM2 verified month-end dispatch priority (see rng/MONTH-ORDER.md & journey.cjs finish()).
const MONTH_END_PRIORITY = Object.freeze([
  'missing-or-egg', 'age-event', 'delinquent-arrest', 'west-spring-anniversary',
  'dragon-bounty', 'seasonal-weather', 'visiting-merchant', 'recipe-visit',
  'jester-home', 'dragon-proposal', 'daily-offer', 'settle-month'
]);

function clampStat(key, val) {
  const v = i16(val);
  if (key === 'gold') return Math.max(0, v);
  if (key === 'stress' || key === 'familyRelation' || key === 'butler' || key === 'officerRelation') {
    return Math.max(0, Math.min(100, v));
  }
  return Math.max(0, Math.min(999, v));
}

function monthKey(s) { return s?.date ? s.date.year + '-' + s.date.month : '0-0'; }

// Original PM2 wall painting (P001..P006): P001 when no artwork; P002..P006 for artwork.grade 0..4.
function computeWallPainting(s) {
  if (!s || !s.artwork || !Number.isInteger(s.artwork.grade)) return 1;
  return Math.max(2, Math.min(6, s.artwork.grade + 2));
}

function matchesTrigger(trigger, s, cachedHealth) {
  if (!trigger || !s) return false;
  if (trigger.phase && s.phase !== trigger.phase) return false;
  if (trigger.minAge && (s.age ?? 10) < trigger.minAge) return false;
  if (trigger.onBirthday) {
    if (!s.birth || !s.date) return false;
    if (s.date.month !== s.birth.month || s.date.day !== s.birth.day) return false;
  }
  if (trigger.notTriggeredThisAge) {
    if (s.specialEventFlags?.birthdayAge === s.age) return false;
  }
  if (trigger.sick || trigger.bad) {
    const h = cachedHealth || healthStatus(s);
    if (trigger.sick && !h.sick) return false;
    // Original PM2 sickTakesPrecedence: delinquent notice does not trigger while sick.
    if (trigger.bad && (!h.bad || h.sick)) return false;
  }
  if (trigger.notTriggeredThisMonth) {
    const mk = monthKey(s);
    if (trigger.sick && s.specialEventFlags?.sickMonth === mk) return false;
    if (trigger.bad && (s.specialEventFlags?.delinquentMonth === mk || s.specialEventFlags?.sickMonth === mk)) return false;
  }
  if (trigger.npc) return false; // palace events are queried explicitly via getPalaceRoster
  return true;
}

function dispatchSpecialEvents(s) {
  if (!s) return [];
  const h = healthStatus(s);
  return SPECIAL_EVENTS
    .filter(ev => matchesTrigger(ev.trigger, s, h))
    .sort((a, b) => (b.priority || 0) - (a.priority || 0))
    .map(ev => ({
      ...ev,
      portraitId: ev.category === 'birthday' ? (s.age < 14 ? 18 : 37) : ev.portraitId,
      choices: (ev.choices || []).map((c, idx) => ({
        ...c, index: idx, affordable: (s.gold ?? 0) >= (c.cost ?? 0)
      }))
    }));
}

function applyEventChoice(s, eventId, choiceIndex) {
  const ev = EVENT_BY_ID.get(eventId);
  if (!ev) throw new Error('Unknown special event: ' + eventId);
  if (!matchesTrigger(ev.trigger, s)) throw new Error('目前不符合事件觸發條件: ' + eventId);
  const choice = ev.choices?.[choiceIndex];
  if (!choice) throw new Error('Invalid choice index for ' + eventId);
  const cost = choice.cost ?? 0;
  if ((s.gold ?? 0) < cost) throw new Error('金錢不足');
  const next = {
    ...s,
    gold: cost > 0 ? debitWalletFloor(s.gold ?? 0, cost) : (s.gold ?? 0),
    specialEventFlags: { ...(s.specialEventFlags || {}) }
  };
  for (const [k, delta] of Object.entries(choice.deltas || {})) {
    next[k] = clampStat(k, add16(next[k] ?? 0, delta));
  }
  if (choice.addInitialCharm && s.birth) {
    const initCharm = starterProfile(s.birth.month, s.birth.day).charm;
    next.charm = clampStat('charm', add16(next.charm ?? 0, initCharm));
  }
  if (ev.category === 'birthday') {
    next.specialEventFlags.birthdayAge = s.age;
    if (s.daily) next.daily = { ...s.daily, age: s.age };
  }
  if (ev.category === 'health') next.specialEventFlags.sickMonth = monthKey(s);
  if (ev.category === 'delinquent') next.specialEventFlags.delinquentMonth = monthKey(s);
  return {
    state: next,
    reply: choice.reply || '',
    voiceId: choice.voiceId ?? ev.voiceId ?? null,
    portraitId: ev.category === 'birthday' ? (s.age < 14 ? 18 : 37) : ev.portraitId
  };
}

function getPalaceRoster(s) {
  const allowed = s?.date ? castleOriginalMenu(s.date, s.jesterHomeVisits ?? 0) : ['guard', 'knight', 'general', 'minister', 'bishop', 'favorite', 'queen', 'king', 'jester'];
  const byNpc = new Map(SPECIAL_EVENTS.filter(ev => ev.category === 'palace').map(ev => [ev.npcKey, ev]));
  const out = [];
  for (const key of allowed) {
    const ev = byNpc.get(key);
    if (!ev) continue;
    const ref = castleOriginalVisitors[key];
    out.push({
      ...ev,
      mannersMin: ref ? ref.manners : (key === 'guard' ? 10 : ev.mannersMin),
      cap: ref ? ref.cap : ev.cap,
      perVisit: ref ? ref.perVisit : ev.perVisit,
      action: 'castle-' + key
    });
  }
  return out;
}

module.exports = { SPECIAL_EVENTS, EVENT_BY_ID, MONTH_END_PRIORITY, computeWallPainting, matchesTrigger, dispatchSpecialEvents, applyEventChoice, getPalaceRoster };
