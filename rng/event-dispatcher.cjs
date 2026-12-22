'use strict';
const { healthStatus } = require('./health.cjs');
const { castleVisitors, castleDateRoster } = require('./castle.cjs');
const { i16, add16 } = require('./win16-width.cjs');

const SPECIAL_EVENTS = Object.freeze(require('./data/special-events-table.json'));
const EVENT_BY_ID = new Map(SPECIAL_EVENTS.map(e => [e.id, e]));

function clampStat(key, val) {
  if (key === 'gold') return Math.max(0, val);
  if (key === 'stress' || key === 'familyRelation' || key === 'butler' || key === 'officerRelation') {
    return Math.max(0, Math.min(100, val));
  }
  return Math.max(0, Math.min(999, val));
}

function monthKey(s) {
  return s?.date ? s.date.year + '-' + s.date.month : '0-0';
}

function computeWallPainting(s) {
  if (!s) return 1;
  if (Number.isInteger(s.wallPainting) && s.wallPainting >= 1 && s.wallPainting <= 6) {
    return s.wallPainting;
  }
  const paintPeriods = (s.log || []).filter(p => p.job === 'painting').length;
  const art = i16(s.artHidden ?? s.art ?? 0);
  if (art >= 90 || paintPeriods >= 10) return 6;
  if (art >= 70 || paintPeriods >= 7) return 5;
  if (art >= 50 || paintPeriods >= 5) return 4;
  if (art >= 30 || paintPeriods >= 3) return 3;
  if (art >= 15 || paintPeriods >= 1) return 2;
  return 1;
}

function matchesTrigger(trigger, s) {
  if (!trigger || !s) return false;
  if (trigger.phase && s.phase !== trigger.phase) return false;
  if (trigger.onBirthday) {
    if (!s.birth || !s.date) return false;
    if (s.date.month !== s.birth.month || s.date.day !== s.birth.day) return false;
  }
  if (trigger.notTriggeredThisAge) {
    if (s.specialEventFlags?.birthdayAge === s.age) return false;
  }
  if (trigger.sick || trigger.bad) {
    const h = healthStatus(s);
    if (trigger.sick && !h.sick) return false;
    if (trigger.bad && !h.bad) return false;
  }
  if (trigger.notTriggeredThisMonth) {
    const key = trigger.sick ? 'sickMonth' : 'delinquentMonth';
    if (s.specialEventFlags?.[key] === monthKey(s)) return false;
  }
  if (trigger.npc) return false; // palace events are queried explicitly via getPalaceRoster
  return true;
}

function dispatchSpecialEvents(s) {
  if (!s) return [];
  return SPECIAL_EVENTS
    .filter(ev => matchesTrigger(ev.trigger, s))
    .sort((a, b) => (b.priority || 0) - (a.priority || 0))
    .map(ev => ({
      ...ev,
      portraitId: ev.category === 'birthday' ? (s.age < 14 ? 18 : 37) : ev.portraitId,
      choices: (ev.choices || []).map((c, idx) => ({
        ...c,
        index: idx,
        affordable: (s.gold ?? 0) >= (c.cost ?? 0)
      }))
    }));
}

function applyEventChoice(s, eventId, choiceIndex) {
  const ev = EVENT_BY_ID.get(eventId);
  if (!ev) throw new Error('Unknown special event: ' + eventId);
  const choice = ev.choices?.[choiceIndex];
  if (!choice) throw new Error('Invalid choice index for ' + eventId);
  const cost = choice.cost ?? 0;
  if ((s.gold ?? 0) < cost) throw new Error('金錢不足');
  const next = {
    ...s,
    gold: Math.max(0, (s.gold ?? 0) - cost),
    specialEventFlags: { ...(s.specialEventFlags || {}) }
  };
  for (const [k, delta] of Object.entries(choice.deltas || {})) {
    next[k] = clampStat(k, add16(next[k] ?? 0, delta));
  }
  if (ev.category === 'birthday') next.specialEventFlags.birthdayAge = s.age;
  if (ev.category === 'health') next.specialEventFlags.sickMonth = monthKey(s);
  if (ev.category === 'delinquent') next.specialEventFlags.delinquentMonth = monthKey(s);
  next.wallPainting = computeWallPainting(next);
  return {
    state: next,
    reply: choice.reply || '',
    voiceId: choice.voiceId ?? ev.voiceId ?? null,
    portraitId: ev.category === 'birthday' ? (s.age < 14 ? 18 : 37) : ev.portraitId
  };
}

function getPalaceRoster(s) {
  const dateInfo = s?.date ? castleDateRoster(s.date, s.jesterHomeVisits ?? 0) : { jester: true, officer: false };
  return SPECIAL_EVENTS
    .filter(ev => ev.category === 'palace')
    .filter(ev => ev.npcKey !== 'jester' || dateInfo.jester)
    .map(ev => {
      const ref = castleVisitors[ev.npcKey];
      return {
        ...ev,
        mannersMin: ref ? ref.manners : ev.mannersMin,
        cap: ref ? ref.cap : ev.cap,
        perVisit: ref ? ref.perVisit : ev.perVisit,
        action: 'castle-' + ev.npcKey
      };
    });
}

module.exports = {
  SPECIAL_EVENTS,
  EVENT_BY_ID,
  computeWallPainting,
  dispatchSpecialEvents,
  applyEventChoice,
  getPalaceRoster
};
