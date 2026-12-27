'use strict';
const { healthStatus } = require('./health.cjs');
const { castleOriginalVisitors, castleOriginalMenu } = require('./castle-fidelity.cjs');
const { debitWalletFloor, creditWallet } = require('./wallet.cjs');
const { starterProfile } = require('./startup-zodiac.cjs');
const { careerRatings } = require('./career-ratings.cjs');
const { resolveEnding } = require('./ending-resolver.cjs');
const { i16, add16 } = require('./win16-width.cjs');

const SPECIAL_EVENTS = Object.freeze(require('./data/special-events-table.json'));
const EVENT_BY_ID = new Map(SPECIAL_EVENTS.map(e => [e.id, e]));

// Original PM2 verified month-end dispatch priority (see rng/MONTH-ORDER.md & journey.cjs finish()).
const MONTH_END_PRIORITY = Object.freeze([
  'missing-or-egg', 'age-event', 'delinquent-arrest', 'west-spring-anniversary',
  'dragon-bounty', 'seasonal-weather', 'visiting-merchant', 'recipe-visit',
  'jester-home', 'dragon-proposal', 'daily-offer', 'settle-month'
]);

const BLESSING_SPECS = Object.freeze({
  warrior: { ratingIdx: 0, jobs: ['sword', 'combat', 'expedition-east', 'expedition-west', 'expedition-south', 'expedition-north'], reward: 10, rewardName: '威魯吉利亞劍' },
  magic:   { ratingIdx: 1, jobs: ['magic'], reward: 37, rewardName: '無敵的戒指' },
  social:  { ratingIdx: 2, jobs: ['etiquette', 'dance'], reward: 31, rewardName: '誘惑的香水' }
});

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

function evalRatings(s) {
  try { return careerRatings(s); } catch { return [s.warrior ?? 0, s.magic ?? 0, s.social ?? 0, s.housework ?? 0]; }
}

function blessingEligible(s, branch) {
  const spec = BLESSING_SPECS[branch];
  if (!spec || !s || (s.months ?? 0) <= 0) return false;
  const stage = s.blessingVisits?.[branch] ?? 0;
  if (!Number.isInteger(stage) || stage < 0 || stage >= 4) return false;
  const rating = evalRatings(s)[spec.ratingIdx] ?? 0;
  const needRating = [100, 200, 300, 400][stage];
  if (rating < needRating) return false;
  const periods = (s.log || []).filter(p => spec.jobs.includes(p.job)).length;
  const needPeriods = [10, 20, 30, 40][stage];
  return periods >= needPeriods;
}

function isMoralHighest(s) {
  const m = i16(s.moral ?? 0);
  if (m <= 0) return false;
  const others = ['stamina', 'strength', 'intelligence', 'temperament', 'charm', 'faith', 'sin', 'sense'];
  return others.every(k => m > i16(s[k] ?? 0));
}

function isLastMonthAllMagic(s) {
  const log = s.log || [];
  if (log.length < 3) return false;
  const last3 = log.slice(-3);
  return last3.every(p => p.job === 'magic');
}

function matchesTrigger(trigger, s, cachedHealth) {
  if (!trigger || !s) return false;
  if (trigger.phase && s.phase !== trigger.phase) return false;
  if (trigger.minAge && (s.age ?? 10) < trigger.minAge) return false;
  if (trigger.minMonths && (s.months ?? 0) < trigger.minMonths) return false;
  if (trigger.onBirthday) {
    const deferred = Number.isInteger(s.pendingBirthdayAge) && s.pendingBirthdayAge === s.age;
    const onDay = !!(s.birth && s.date && s.date.month === s.birth.month && s.date.day === s.birth.day);
    // Age advances on the birthday itself, so once the daughter is 11 or older the
    // birthday of her current age has already happened. The interactive plan screen
    // usually sits on a month edge, so a mid-period birthday is offered at the next plan.
    const reached = (s.age ?? 10) >= 11 && !!s.birth;
    if (!onDay && !deferred && !reached) return false;
  }
  if (trigger.notTriggeredThisAge) {
    if (s.specialEventFlags?.birthdayAge === s.age) return false;
  }
  if (trigger.onFatherBirthday) {
    if ((s.months ?? 0) <= 0 || !s.date) return false;
    // Father's birthday (default 1/1) falls inside a scheduled period, never on the
    // plan screen date, so it is offered at the first plan after that date this year.
    const pm = s.parentMonth ?? 1, pd = s.parentDay ?? 1;
    const passed = s.date.month > pm || (s.date.month === pm && s.date.day >= pd);
    if (!passed) return false;
  }
  if (trigger.minFamilyRelation !== undefined && i16(s.familyRelation ?? 0) < trigger.minFamilyRelation) return false;
  if (trigger.notTriggeredFatherBirthdayThisYear) {
    if (s.specialEventFlags?.fatherBirthdayYear === s.date?.year) return false;
  }
  if (trigger.lastMonthAllMagic && !isLastMonthAllMagic(s)) return false;
  if (trigger.maxFayMagicVisits !== undefined && (s.specialEventFlags?.fayMagicVisits ?? 0) >= trigger.maxFayMagicVisits) return false;
  if (trigger.moralIsHighest && !isMoralHighest(s)) return false;
  if (trigger.suitorEligible) {
    if ((s.age ?? 10) < 14 || (s.months ?? 0) <= 0) return false;
    const hasPerfume = (s.bag || []).includes(31);
    const charm = i16(s.charm ?? 0);
    if (!(charm >= 200 || (hasPerfume && charm >= 100))) return false;
  }
  if (trigger.fortuneTellerEligible) {
    if ((s.age ?? 10) < 12 || (s.months ?? 0) <= 0 || !s.date) return false;
    if (s.date.month !== 1 && s.date.month !== 7) return false;
  }
  if (trigger.blessingBranch && !blessingEligible(s, trigger.blessingBranch)) return false;
  if (trigger.notTriggeredThisMonthKey && s.specialEventFlags?.[trigger.notTriggeredThisMonthKey] === monthKey(s)) return false;
  if (trigger.notTriggeredThisYearKey && s.specialEventFlags?.[trigger.notTriggeredThisYearKey] === s.date?.year) return false;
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
  if (trigger.npc) return false;
  return true;
}

function choiceCost(c, s) {
  if (c.costByAge) return c.costByAge * (s.age ?? 10);
  return c.cost ?? 0;
}

function dispatchSpecialEvents(s) {
  if (!s) return [];
  const h = healthStatus(s);
  return SPECIAL_EVENTS
    .filter(ev => matchesTrigger(ev.trigger, s, h))
    .sort((a, b) => (b.priority || 0) - (a.priority || 0))
    .map(ev => ({
      ...ev,
      portraitId: (ev.category === 'birthday' || ev.category === 'father_birthday') ? (s.age < 14 ? 18 : 37) : ev.portraitId,
      choices: (ev.choices || []).map((c, idx) => {
        const cost = choiceCost(c, s);
        return { ...c, cost, index: idx, affordable: (s.gold ?? 0) >= cost };
      })
    }));
}

function applyEventChoice(s, eventId, choiceIndex) {
  const ev = EVENT_BY_ID.get(eventId);
  if (!ev) throw new Error('Unknown special event: ' + eventId);
  if (!matchesTrigger(ev.trigger, s)) throw new Error('目前不符合事件觸發條件: ' + eventId);
  const choice = ev.choices?.[choiceIndex];
  if (!choice) throw new Error('Invalid choice index for ' + eventId);
  const cost = choiceCost(choice, s);
  if ((s.gold ?? 0) < cost) throw new Error('金錢不足');
  const next = {
    ...s,
    gold: cost > 0 ? debitWalletFloor(s.gold ?? 0, cost) : (s.gold ?? 0),
    specialEventFlags: { ...(s.specialEventFlags || {}) }
  };
  let reply = choice.reply || '';
  for (const [k, delta] of Object.entries(choice.deltas || {})) {
    next[k] = clampStat(k, add16(next[k] ?? 0, delta));
  }
  if (choice.addInitialCharm && s.birth) {
    const initCharm = starterProfile(s.birth.month, s.birth.day).charm;
    next.charm = clampStat('charm', add16(next.charm ?? 0, initCharm));
  }
  let venusBlessing = false;
  if (ev.category === 'birthday') {
    if ((s.bag || []).includes(25)) {
      const ageBonus = s.age ?? 10;
      next.temperament = clampStat('temperament', add16(next.temperament ?? 0, ageBonus));
      next.charm = clampStat('charm', add16(next.charm ?? 0, ageBonus));
      next.sense = clampStat('sense', add16(next.sense ?? 0, ageBonus));
      venusBlessing = true;
    }
    next.specialEventFlags.birthdayAge = s.age;
    delete next.pendingBirthdayAge;
    if (s.daily) next.daily = { ...s.daily, age: s.age };
  }
  if (ev.category === 'father_birthday') {
    next.specialEventFlags.fatherBirthdayYear = s.date?.year;
    if (s.daily) next.daily = { ...s.daily, parentYear: s.date?.year };
  }
  if (choice.pctBoost) {
    const cur = i16(next[choice.pctBoost] ?? 0);
    const add = Math.trunc(cur * (choice.pct || 20) / 100);
    next[choice.pctBoost] = clampStat(choice.pctBoost, add16(cur, add));
    next.specialEventFlags.fayMagicVisits = (next.specialEventFlags.fayMagicVisits ?? 0) + 1;
    next.specialEventFlags.fayMagicMonth = monthKey(s);
  }
  if (choice.sellMoral) {
    const gain = i16(s.moral ?? 0) * 10;
    next.gold = creditWallet(next.gold ?? 0, gain);
    next.moral = 0;
  }
  if (choice.suitorRefuse) {
    const gift = 500 + (((s.seed ?? 1) >>> 0) % 501);
    next.gold = creditWallet(next.gold ?? 0, gift);
    reply = reply + '（獲得 ' + gift + 'G）';
  }
  if (choice.fortuneRead) {
    const pred = resolveEnding(next);
    const title = pred?.career?.title || pred?.title || '未知的未來';
    next.lastFortune = title;
    reply = '「水晶球顯示，小姐目前的未來走向是——『' + title + '』。」';
  }
  if (choice.blessingAccept) {
    const br = choice.blessingAccept;
    const spec = BLESSING_SPECS[br];
    const prevStage = s.blessingVisits?.[br] ?? 0;
    next.blessingVisits = { ...(s.blessingVisits || {}), [br]: prevStage + 1 };
    if (prevStage === 3 && (next.bag?.length ?? 0) < 50) {
      next.bag = [...(next.bag || []), spec.reward];
      reply = reply + '（獲得「' + spec.rewardName + '」！）';
    }
  }
  if (ev.trigger?.notTriggeredThisMonthKey) next.specialEventFlags[ev.trigger.notTriggeredThisMonthKey] = monthKey(s);
  if (ev.trigger?.notTriggeredThisYearKey) next.specialEventFlags[ev.trigger.notTriggeredThisYearKey] = s.date?.year;
  if (ev.category === 'health') next.specialEventFlags.sickMonth = monthKey(s);
  if (ev.category === 'delinquent') next.specialEventFlags.delinquentMonth = monthKey(s);
  return {
    state: next,
    reply,
    venusBlessing,
    voiceId: choice.voiceId ?? ev.voiceId ?? null,
    portraitId: (ev.category === 'birthday' || ev.category === 'father_birthday') ? (s.age < 14 ? 18 : 37) : ev.portraitId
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

function buildRoyalSwordSoldEvent(kingDrop, generalDrop) {
  return {
    id: 'royal_sword_sold',
    category: 'shop_penalty',
    title: '恩賜之劍的賣出',
    speaker: '國王與將軍',
    portraitId: 87,
    deltas: { warrior: -30, socialRatingPenalty: 30, kingRelation: -kingDrop, generalRelation: -generalDrop },
    lines: [
      '「竟然把陛下親賜的恩賜之劍拿去變賣……！」',
      '國王與將軍得知此事後震怒：戰士評價 −30、社交評價 −30，國王與將軍的人脈各減半。'
    ]
  };
}

module.exports = { SPECIAL_EVENTS, EVENT_BY_ID, MONTH_END_PRIORITY, BLESSING_SPECS, computeWallPainting, matchesTrigger, dispatchSpecialEvents, applyEventChoice, getPalaceRoster, buildRoyalSwordSoldEvent };
