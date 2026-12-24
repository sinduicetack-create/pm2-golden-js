'use strict';

const { i16 } = require('./win16-width.cjs');
const {
  careerInput,
  TIER_THRESHOLDS,
  GROUP_THRESHOLDS,
  RATING_SKILL_KEYS,
  WORK_EXP_KEYS,
  BRANCH_THRESHOLDS,
  workRequiredCount,
} = require('./career-ending.cjs');
const {
  courseIds,
  courseNames,
  courseFieldMap,
  coursesOracle,
} = require('./activities.cjs');
const { workCatalog } = require('./work-catalog.cjs');
const { workPlans } = require('./ordinary-work-day.cjs');

const CAREER_ENDINGS = Object.freeze(require('./data/career-endings-table.json'));
const CAREER_BY_CODE = new Map(CAREER_ENDINGS.map((row) => [row.code, Object.freeze(row)]));

const [T1_MIN, T2_MIN, T3_MIN, T4_MIN] = TIER_THRESHOLDS;
const {
  darkSinZeroMoral: SIN_SAFE_CAP,
  darkSinLowMoral: DARK_SIN_MIN,
  darkMoralCap: DARK_MORAL_CAP,
  artMin: ART_MIN,
  balancedSpreadMax: SPREAD_MIN,
} = GROUP_THRESHOLDS;

const CAREER_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'palace', label: '王宮・平衡' }),
  Object.freeze({ id: 'warrior', label: '戰士路線' }),
  Object.freeze({ id: 'magic', label: '魔法路線' }),
  Object.freeze({ id: 'social', label: '社交路線' }),
  Object.freeze({ id: 'housework', label: '家事路線' }),
  Object.freeze({ id: 'art', label: '藝術路線' }),
  Object.freeze({ id: 'dark', label: '闇・特殊路線' }),
  Object.freeze({ id: 'citizen', label: '市民・打工路線' }),
]);

const CATEGORY_LABEL_MAP = Object.freeze(
  Object.fromEntries(CAREER_CATEGORIES.map((c) => [c.id, c.label]))
);

const STAT_LABELS = Object.freeze({
  stamina: '體力',
  strength: '腕力',
  intelligence: '智力',
  temperament: '氣質',
  charm: '魅力',
  moral: '道德',
  faith: '信仰',
  sin: '罪孽',
  sense: '感受',
  stress: '疲勞',
  fightHidden: '戰鬥技術',
  swordHidden: '攻擊能力',
  defenseHidden: '防禦能力',
  magicHidden: '魔法技術',
  magicPowerHidden: '魔法能力',
  magicDefenseHidden: '抗魔能力',
  warriorRating: '戰士評價',
  magicRating: '魔法評價',
  socialRating: '社交評價',
  houseworkRating: '家事評價',
  mannerHidden: '禮儀表現',
  artHidden: '藝術修養',
  conversationHidden: '談話技巧',
  cookingHidden: '烹飪技巧',
  cleaningHidden: '掃地洗衣',
  serviceHidden: '待人接物',
  experience: '保姆次數',
  innExp: '旅館次數',
  farmExp: '農場次數',
  churchExp: '教堂次數',
  restaurantExp: '餐廳次數',
  lumberExp: '伐木次數',
  hairdresserExp: '美容院次數',
  constructionExp: '工地次數',
  huntingExp: '狩獵次數',
  graveyardExp: '守墓次數',
  tutorExp: '家教次數',
  tavernExp: '酒館次數',
  cabaretExp: '舞廳次數',
  nightclubExp: '夜店次數',
});

const STAT_SHORT_LABELS = Object.freeze({
  stamina: '體力',
  strength: '腕力',
  intelligence: '智力',
  temperament: '氣質',
  charm: '魅力',
  moral: '道德',
  faith: '信仰',
  sin: '罪孽',
  sense: '感受',
  fightHidden: '戰技',
  swordHidden: '攻擊',
  defenseHidden: '防禦',
  magicHidden: '魔技',
  magicPowerHidden: '魔力',
  magicDefenseHidden: '抗魔',
  warriorRating: '戰評',
  magicRating: '魔評',
  socialRating: '社評',
  houseworkRating: '家評',
  mannerHidden: '禮儀',
  artHidden: '藝術',
  conversationHidden: '談話',
  cookingHidden: '烹飪',
  cleaningHidden: '掃地',
  serviceHidden: '待人',
});

const RATING_INDEX = Object.freeze({
  warriorRating: 0,
  magicRating: 1,
  socialRating: 2,
  houseworkRating: 3,
});

function req(statKey, comparator, target, extra) {
  const label = STAT_LABELS[statKey] || statKey;
  let displayTarget;
  if (comparator === '>=') displayTarget = '≥' + target;
  else if (comparator === '<') displayTarget = '＜' + target;
  else if (comparator === '<=') displayTarget = '≤' + target;
  else if (comparator === 'highest') displayTarget = '最高';
  else if (comparator === '>=stat') displayTarget = '≥' + (STAT_SHORT_LABELS[extra.otherKey] || STAT_LABELS[extra.otherKey] || extra.otherKey);
  else if (comparator === '>stat') displayTarget = '＞' + (STAT_SHORT_LABELS[extra.otherKey] || STAT_LABELS[extra.otherKey] || extra.otherKey);
  else displayTarget = String(target);
  return Object.freeze({
    statKey,
    label,
    comparator,
    target,
    displayTarget,
    ...(extra || {}),
  });
}

function balancedRatings(minVal) {
  return [
    req('warriorRating', '>=', minVal),
    req('magicRating', '>=', minVal),
    req('socialRating', '>=', minVal),
    req('houseworkRating', '>=', minVal),
  ];
}

function categoryForCode(code) {
  if (code >= 1 && code <= 8) return 'palace';
  if (code >= 9 && code <= 38) return 'citizen';
  if (code >= 39 && code <= 46) return 'warrior';
  if (code >= 47 && code <= 54) return 'magic';
  if (code >= 55 && code <= 62) return 'social';
  if (code === 63) return 'housework';
  if (code >= 64 && code <= 67) return 'art';
  return 'dark';
}

// Derive every career's exact stat threshold list directly from career-ending.cjs constants.
function buildRequirementsForCode(code) {
  const B = BRANCH_THRESHOLDS;
  const safeSin = req('sin', '<', SIN_SAFE_CAP);

  // Group 3: Palace / Balanced (1-8)
  if (code === 1) return [...balancedRatings(T1_MIN), req('temperament', '>=', B.queenTemperament), safeSin];
  if (code === 2) return [...balancedRatings(T1_MIN), req('temperament', '<', B.queenTemperament), safeSin];
  if (code === 3) return [...balancedRatings(T2_MIN), req('faith', 'highest', 0, { compareAgainst: ['intelligence', 'moral'], strictAgainst: ['intelligence', 'moral'] }), safeSin];
  if (code === 4) return [...balancedRatings(T2_MIN), req('moral', 'highest', 0, { compareAgainst: ['intelligence', 'faith'], strictAgainst: ['intelligence'] }), safeSin];
  if (code === 5) return [...balancedRatings(T2_MIN), req('intelligence', 'highest', 0, { compareAgainst: ['moral', 'faith'], strictAgainst: [] }), safeSin];
  if (code === 6) return [...balancedRatings(T3_MIN), req('faith', 'highest', 0, { compareAgainst: ['intelligence', 'moral'], strictAgainst: ['intelligence', 'moral'] }), safeSin];
  if (code === 7) return [...balancedRatings(T3_MIN), req('moral', 'highest', 0, { compareAgainst: ['intelligence', 'faith'], strictAgainst: ['intelligence'] }), safeSin];
  if (code === 8) return [...balancedRatings(T3_MIN), req('intelligence', 'highest', 0, { compareAgainst: ['moral', 'faith'], strictAgainst: [] }), safeSin];

  // Group 3: Tier 4 Citizen/Work (9-23)
  if (code >= 9 && code <= 22) {
    const workIdx = code - 9;
    return [...balancedRatings(T4_MIN), req(WORK_EXP_KEYS[workIdx], '>=', workRequiredCount(workIdx)), safeSin];
  }
  if (code === 23) return [...balancedRatings(T4_MIN), safeSin];

  // Group 3: Tier 5 Citizen/Work (24-38)
  if (code >= 24 && code <= 37) {
    const workIdx = code - 24;
    return [req('warriorRating', '<', T4_MIN), req(WORK_EXP_KEYS[workIdx], '>=', workRequiredCount(workIdx)), safeSin];
  }
  if (code === 38) return [req('warriorRating', '<', T4_MIN), safeSin];

  // Group 4: Warrior (39-46)
  if (code === 39) return [req('warriorRating', '>=', T1_MIN), req('moral', '>=', B.warriorMoralMin), req('sense', 'highest', 0, { compareAgainst: ['intelligence', 'faith'], strictAgainst: ['intelligence', 'faith'] }), safeSin];
  if (code === 40) return [req('warriorRating', '>=', T1_MIN), req('moral', '>=', B.warriorMoralMin), safeSin];
  if (code === 41) return [req('warriorRating', '>=', T2_MIN), req('moral', '>=', B.warriorMoralMin), req('temperament', '>=', B.guardTemperamentMin), safeSin];
  if (code === 42) return [req('warriorRating', '>=', T3_MIN), req('moral', '>=', B.warriorMoralMin), req('temperament', '<', B.guardTemperamentMin), safeSin];
  if (code === 43) return [req('warriorRating', '>=', T3_MIN), req('moral', '>=', B.warriorMoralMin), req('temperament', '>=', B.knightTemperamentMin), safeSin];
  if (code === 44) return [req('warriorRating', '>=', T4_MIN), req('moral', '>=', B.warriorMoralMin), safeSin];
  if (code === 45) return [req('warriorRating', '>=', T3_MIN), req('moral', '<', B.warriorMoralMin), safeSin];
  if (code === 46) return [req('warriorRating', '>=', SPREAD_MIN), req('moral', '<', B.soldierTier5MoralMin), safeSin];

  // Group 5: Magic (47-54)
  if (code === 47) return [req('magicRating', '>=', T1_MIN), req('moral', '>=', B.magicMoralMin), req('sense', 'highest', 0, { compareAgainst: ['intelligence', 'faith'], strictAgainst: ['intelligence', 'faith'] }), safeSin];
  if (code === 48) return [req('magicRating', '>=', T1_MIN), req('moral', '>=', B.magicMoralMin), safeSin];
  if (code === 49) return [req('magicRating', '>=', T2_MIN), req('moral', '>=', B.magicMoralMin), safeSin];
  if (code === 50) return [req('magicRating', '>=', T2_MIN), req('moral', '<', B.magicMoralMin), safeSin];
  if (code === 51) return [req('magicRating', '>=', T3_MIN), safeSin];
  if (code === 52) return [req('magicRating', '>=', T4_MIN), safeSin];
  if (code === 53) return [req('magicRating', '>=', SPREAD_MIN), req('temperament', '>=', B.magicianTemperamentMin), safeSin];
  if (code === 54) return [req('magicRating', '>=', SPREAD_MIN), req('temperament', '<', B.magicianTemperamentMin), safeSin];

  // Group 6: Social (55-62)
  if (code === 55) return [req('socialRating', '>=', T1_MIN), req('charm', '>=', B.socialQueenCharmMin), safeSin];
  if (code === 56) return [req('socialRating', '>=', T1_MIN), req('charm', '<', B.socialQueenCharmMin), safeSin];
  if (code === 57) return [req('socialRating', '>=', T3_MIN), req('temperament', '>=stat', 0, { otherKey: 'charm' }), safeSin];
  if (code === 58) return [req('socialRating', '>=', T3_MIN), req('charm', '>stat', 0, { otherKey: 'temperament' }), safeSin];
  if (code === 59) return [req('socialRating', '>=', T4_MIN), req('intelligence', '>=stat', 0, { otherKey: 'sense' }), safeSin];
  if (code === 60) return [req('socialRating', '>=', T4_MIN), req('sense', '>stat', 0, { otherKey: 'intelligence' }), safeSin];
  if (code === 61) return [req('socialRating', '>=', SPREAD_MIN), req('charm', '>=', B.mistressCharmMin), safeSin];
  if (code === 62) return [req('socialRating', '>=', SPREAD_MIN), req('charm', '<', B.mistressCharmMin), safeSin];

  // Group 7: Housework (63)
  if (code === 63) return [req('houseworkRating', '>=', SPREAD_MIN), safeSin];

  // Group 1: Art (64-67)
  if (code === 64) return [req('artHidden', '>=', ART_MIN), req('conversationHidden', '>=', B.artJesterConvMin), safeSin];
  if (code === 65) return [req('artHidden', '>=', ART_MIN), req('intelligence', '>=', B.artWriterIntelMin), safeSin];
  if (code === 66) return [req('artHidden', '>=', ART_MIN), req('intelligence', '<', B.artWriterIntelMin), safeSin];
  if (code === 67) return [req('artHidden', '>=', ART_MIN), req('intelligence', '<', B.artWriterIntelMin), safeSin];

  // Group 2: Dark / Special (68-74)
  if (code === 74) return [req('sin', '>=', B.demonSinMin), req('moral', '<', DARK_MORAL_CAP), req('warriorRating', '>=', B.demonWarriorMin), req('magicRating', '>=', B.demonMagicMin)];
  if (code === 68) return [req('sin', '>=', DARK_SIN_MIN), req('moral', '<', DARK_MORAL_CAP), req('warriorRating', '>=', B.darkWarriorMin), req('temperament', '>=', B.darkTempMin), req('charm', '>=', B.darkCharmMin)];
  if (code === 69) return [req('sin', '>=', DARK_SIN_MIN), req('moral', '<', DARK_MORAL_CAP), req('warriorRating', '>=', B.darkWarriorMin), req('temperament', '>=', B.darkTempMin), req('charm', '<', B.darkCharmMin)];
  if (code === 70) return [req('sin', '>=', DARK_SIN_MIN), req('moral', '<', DARK_MORAL_CAP), req('warriorRating', '>=', B.darkWarriorMin), req('temperament', '<', B.darkTempMin)];
  if (code === 71) return [req('sin', '>=', DARK_SIN_MIN), req('moral', '<', DARK_MORAL_CAP), req('warriorRating', '<', B.darkWarriorMin), req('temperament', '>=', B.darkTempMin), req('conversationHidden', '>=', B.darkConvMin), req('charm', '>=', B.darkCharmMin), req('serviceHidden', '>=', B.darkServiceMin)];
  if (code === 72) return [req('sin', '>=', DARK_SIN_MIN), req('moral', '<', DARK_MORAL_CAP), req('warriorRating', '<', B.darkWarriorMin), req('charm', '<', B.darkCharmMin), req('conversationHidden', '>=', B.darkConvMin)];
  if (code === 73) return [req('sin', '>=', DARK_SIN_MIN), req('moral', '<', DARK_MORAL_CAP), req('warriorRating', '<', B.darkWarriorMin), req('conversationHidden', '<', B.darkConvMin)];

  return [];
}

const ANCHORABLE_CAREERS = Object.freeze(
  CAREER_ENDINGS.map((row) => {
    const category = categoryForCode(row.code);
    return Object.freeze({
      id: String(row.code),
      code: row.code,
      name: row.title,
      category,
      categoryLabel: CATEGORY_LABEL_MAP[category] || category,
      group: row.group,
      tier: row.tier,
      baseScore: row.baseScore,
      requirements: Object.freeze(buildRequirementsForCode(row.code)),
    });
  })
);

const CAREER_SPEC_BY_ID = new Map(ANCHORABLE_CAREERS.map((c) => [c.id, c]));

function normalizeCareerId(careerId) {
  if (careerId === null || careerId === undefined || careerId === '') return null;
  const raw = String(careerId).replace(/^career:/, '').trim();
  return CAREER_SPEC_BY_ID.has(raw) ? raw : null;
}

function getCareerSpec(careerId) {
  const id = normalizeCareerId(careerId);
  return id ? CAREER_SPEC_BY_ID.get(id) : null;
}

function listAnchorableCareers() {
  return ANCHORABLE_CAREERS;
}

function listAnchorableCareersByCategory() {
  return CAREER_CATEGORIES.map((cat) => ({
    ...cat,
    careers: ANCHORABLE_CAREERS.filter((c) => c.category === cat.id),
  }));
}

function readStatValue(state, statKey, ratings) {
  if (Object.hasOwn(RATING_INDEX, statKey)) {
    return i16(ratings[RATING_INDEX[statKey]] ?? 0);
  }
  if (statKey === 'artHidden') {
    return i16(state.artHidden ?? state.art ?? 0);
  }
  return i16(state[statKey] ?? 0);
}

function evaluateSingleRequirement(r, state, ratings) {
  const current = readStatValue(state, r.statKey, ratings);
  let met = false;
  let target = r.target;
  if (r.comparator === '>=') {
    met = current >= r.target;
  } else if (r.comparator === '<') {
    met = current < r.target;
  } else if (r.comparator === '<=') {
    met = current <= r.target;
  } else if (r.comparator === 'highest') {
    const others = (r.compareAgainst || []).map((k) => ({
      key: k,
      val: readStatValue(state, k, ratings),
      strict: (r.strictAgainst || []).includes(k),
    }));
    met = others.every((o) => (o.strict ? current > o.val : current >= o.val));
    target = others.reduce((m, o) => Math.max(m, o.strict ? o.val + 1 : o.val), 0);
  } else if (r.comparator === '>=stat') {
    const otherVal = readStatValue(state, r.otherKey, ratings);
    met = current >= otherVal;
    target = otherVal;
  } else if (r.comparator === '>stat') {
    const otherVal = readStatValue(state, r.otherKey, ratings);
    met = current > otherVal;
    target = otherVal + 1;
  }
  return {
    statKey: r.statKey,
    label: r.label,
    current,
    target,
    comparator: r.comparator,
    displayTarget: r.displayTarget,
    met,
  };
}

function evaluateCareerAnchor(state) {
  if (!state) return null;
  const spec = getCareerSpec(state.anchoredCareerId);
  if (!spec) return null;
  const ratings = careerInput(state).ratings;
  const requirements = spec.requirements.map((r) => evaluateSingleRequirement(r, state, ratings));
  const metCount = requirements.filter((r) => r.met).length;
  const totalCount = requirements.length;
  const allMet = totalCount > 0 && metCount === totalCount;
  const progressPercent = totalCount > 0 ? Math.round((metCount / totalCount) * 100) : 0;
  const statMap = Object.fromEntries(requirements.map((r) => [r.statKey, r]));
  return {
    careerId: spec.id,
    code: spec.code,
    name: spec.name,
    category: spec.category,
    categoryLabel: spec.categoryLabel,
    requirements,
    metCount,
    totalCount,
    allMet,
    progressPercent,
    statMap,
  };
}

// Precompute course stat effects directly from course-oracle.json + activities.cjs
const COURSE_EFFECTS = Object.freeze(
  courseIds.map((id, idx) => {
    const oracle = coursesOracle[idx];
    const up = new Set();
    const down = new Set();
    for (const tier of oracle.tiers) {
      for (const ch of tier.statChangeInputs) {
        const key = courseFieldMap[ch.field];
        if (!key) continue;
        if (ch.operation === 'add') up.add(key);
        else down.add(key);
      }
    }
    return Object.freeze({
      id,
      name: courseNames[id] || oracle.name,
      up: Object.freeze([...up]),
      down: Object.freeze([...down]),
    });
  })
);

// Precompute job stat effects directly from ordinary-work-day.cjs + work-catalog.cjs
const JOB_EFFECTS = Object.freeze(
  workCatalog.map((row) => {
    const plan = workPlans[row.key];
    const up = new Set();
    const down = new Set();
    if (plan) {
      const fields = plan[1] || [];
      for (const [key, op] of fields) {
        if (typeof op === 'number') {
          if (op > 0) up.add(key);
          else if (op < 0) down.add(key);
        } else if (typeof op === 'string') {
          if (op.startsWith('+')) up.add(key);
          else if (op.startsWith('-')) down.add(key);
        }
      }
    }
    return Object.freeze({
      id: row.key,
      name: row.name,
      experienceKey: row.experienceKey,
      up: Object.freeze([...up]),
      down: Object.freeze([...down]),
    });
  })
);

function buildDesiredNeeds(evalResult) {
  const needs = [];
  for (const r of evalResult.requirements) {
    const direction = r.comparator === '<' || r.comparator === '<=' ? 'down' : 'up';
    const baseKeys = RATING_SKILL_KEYS[r.statKey] ? [...RATING_SKILL_KEYS[r.statKey]] : [r.statKey];
    needs.push({
      statKey: r.statKey,
      label: r.label,
      shortLabel: STAT_SHORT_LABELS[r.statKey] || r.label,
      unmet: !r.met,
      direction,
      baseKeys,
      req: r,
    });
  }
  return needs;
}

function scoreActivity(item, kind, needs) {
  const matchedStats = [];
  const seen = new Set();
  for (const need of needs) {
    let matched = false;
    // Direct job experience count match for citizen/work endings
    if (kind === 'job' && need.direction === 'up' && item.experienceKey && need.statKey === item.experienceKey) {
      matched = true;
    } else {
      const pool = need.direction === 'up' ? item.up : item.down;
      for (const bk of need.baseKeys) {
        if (pool.includes(bk)) {
          matched = true;
          break;
        }
      }
    }
    if (matched && !seen.has(need.statKey)) {
      seen.add(need.statKey);
      matchedStats.push({
        statKey: need.statKey,
        label: need.label,
        shortLabel: need.shortLabel,
        unmet: need.unmet,
        direction: need.direction,
      });
    }
  }
  // Put unmet stats first so concise tags always prioritize what still needs training
  matchedStats.sort((a, b) => Number(b.unmet) - Number(a.unmet));
  const recommended = matchedStats.length > 0;
  const helpsUnmet = matchedStats.some((m) => m.unmet);
  const helpsMetOnly = recommended && !helpsUnmet;
  let hintText = '';
  let detailText = '';
  if (recommended) {
    const primary = helpsUnmet ? matchedStats.filter((m) => m.unmet) : matchedStats;
    const arrow = primary[0].direction === 'down' ? '▼' : helpsUnmet ? '▲' : '✓';
    const topNames = primary.slice(0, 2).map((m) => m.shortLabel);
    hintText = arrow + topNames.join(' ') + (primary.length > 2 ? '+' : '');
    const upNames = matchedStats.filter((m) => m.direction === 'up').map((m) => m.label);
    const downNames = matchedStats.filter((m) => m.direction === 'down').map((m) => m.label);
    const parts = [];
    if (upNames.length) parts.push('提升：' + upNames.join('、'));
    if (downNames.length) parts.push('降低：' + downNames.join('、'));
    detailText = (helpsUnmet ? '【目標推薦】' : '【已達標輔助】') + parts.join('；');
  }
  return {
    id: item.id,
    name: item.name,
    kind,
    recommended,
    helpsUnmet,
    helpsMetOnly,
    matchedStats,
    hintText,
    detailText,
  };
}

// Negative impact: lowering a stat the target wants raised (directly or via a
// rating's base skills), or raising a stat the target wants kept under a cap.
function harmsNeed(item, need) {
  const r = need.req;
  const lowers = (k) => item.down.includes(k);
  const raises = (k) => item.up.includes(k);
  if (r.comparator === '<' || r.comparator === '<=') return need.baseKeys.some(raises);
  if (r.comparator === 'highest') {
    if (lowers(r.statKey)) return true;
    return (r.compareAgainst || []).some(raises);
  }
  if (r.comparator === '>=stat' || r.comparator === '>stat') {
    return lowers(r.statKey) || (r.otherKey ? raises(r.otherKey) : false);
  }
  return need.baseKeys.some(lowers);
}
function harmActivity(item, needs, result) {
  const harmedStats = [];
  for (const need of needs) {
    if (!harmsNeed(item, need)) continue;
    harmedStats.push({
      statKey: need.statKey,
      label: need.label,
      shortLabel: need.shortLabel,
      direction: need.direction === 'down' ? 'up' : 'down',
      met: !need.unmet,
    });
  }
  harmedStats.sort((a, b) => Number(a.met) - Number(b.met));
  const hurtsTarget = harmedStats.length > 0;
  let warningText = '';
  if (hurtsTarget) {
    const down = harmedStats.filter((h) => h.direction === 'down').map((h) => h.label);
    const up = harmedStats.filter((h) => h.direction === 'up').map((h) => h.label);
    const parts = [];
    if (down.length) parts.push('會降低 ' + down.join('、'));
    if (up.length) parts.push('會增加 ' + up.join('、'));
    warningText = '⚠ 注意：' + parts.join('；') + '（目標條件）';
  }
  return { ...result, hurtsTarget, harmedStats, warningText };
}

function getRecommendedActivities(state) {
  const evalResult = evaluateCareerAnchor(state);
  if (!evalResult) return null;
  const needs = buildDesiredNeeds(evalResult);
  const courseList = COURSE_EFFECTS.map((c) => harmActivity(c, needs, scoreActivity(c, 'course', needs)));
  const jobList = JOB_EFFECTS.map((j) => harmActivity(j, needs, scoreActivity(j, 'job', needs)));
  return {
    careerId: evalResult.careerId,
    name: evalResult.name,
    courses: Object.fromEntries(courseList.map((c) => [c.id, c])),
    jobs: Object.fromEntries(jobList.map((j) => [j.id, j])),
    courseList,
    jobList,
  };
}

function setCareerAnchor(state, careerId) {
  const id = normalizeCareerId(careerId);
  if (!id) throw RangeError('無效的目標職業編號：' + careerId);
  state.anchoredCareerId = id;
  return state;
}

function clearCareerAnchor(state) {
  delete state.anchoredCareerId;
  return state;
}

module.exports = {
  CAREER_CATEGORIES,
  STAT_LABELS,
  STAT_SHORT_LABELS,
  listAnchorableCareers,
  listAnchorableCareersByCategory,
  getCareerSpec,
  normalizeCareerId,
  evaluateCareerAnchor,
  getRecommendedActivities,
  setCareerAnchor,
  clearCareerAnchor,
};
