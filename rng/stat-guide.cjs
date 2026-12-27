'use strict';

const { i16 } = require('./win16-width.cjs');
const { evaluateMarriageTable } = require('./ending-resolver.cjs');
const { dragonProposalGate } = require('./butler-ending.cjs');
const { RATING_SKILL_KEYS } = require('./career-ending.cjs');
const {
  courseIds,
  courseNames,
  courseFieldMap,
  coursesOracle,
} = require('./activities.cjs');
const { workPlans } = require('./ordinary-work-day.cjs');
const { workCatalog } = require('./work-catalog.cjs');
const { STAT_LABELS } = require('./career-anchor.cjs');

const MARRIAGE_ENDINGS = Object.freeze(require('./data/marriage-endings-table.json'));

const EXTRA_STAT_LABELS = Object.freeze({
  familyRelation: '父女關係',
  butler: '吉普關係',
  officerRelation: '王子好感',
  demonBargains: '魔界契約',
  dragonBetrothed: '龍族婚約',
  marriageTrajectory: '目前婚姻走向',
});

const ALL_LABELS = Object.freeze({ ...STAT_LABELS, ...EXTRA_STAT_LABELS });

const SHORT_SPOUSE_NAMES = Object.freeze({
  officer: '王子',
  parent: '養父',
  butler: '吉普',
  demon: '魔王路西弗',
  dragon: '龍族青年',
});

const RATING_COMPONENTS = RATING_SKILL_KEYS;

const RATING_SUMMARIES = Object.freeze({
  warriorRating: '由「戰鬥技術＋攻擊能力＋防禦能力」合計，並受武鬥大賽與武者修行戰績影響。',
  magicRating: '由「魔法技術＋魔法能力＋抗魔能力」合計，並受魔法修練與武者修行影響。',
  socialRating: '由「禮儀表現＋藝術修養＋談話技巧」合計，並受王城謁見與人脈影響。',
  houseworkRating: '由「烹飪技巧＋掃地洗衣＋待人接物」合計，決定家事系職業與評等。',
});

const STAT_SUMMARIES = Object.freeze({
  stamina: '決定體能與抗疲勞能力，影響打工／課程成功率與武者修行耐久。',
  strength: '影響物理攻擊力與體力系打工條件。',
  intelligence: '影響學習與智力系職業結局，也是「養父」婚姻的重要條件。',
  temperament: '影響優雅度與王宮／藝術路線，也是「王子／養父／魔王」婚姻條件。',
  charm: '影響社交與魅力系結局，也是「王子／養父／吉普／魔王」婚姻條件。',
  moral: '維持正派品行並壓抑不良傾向，影響王宮職業與「王子／養父」婚姻。',
  faith: '影響神職與魔法抗性，也是「養父」婚姻條件；過低時魔界饗宴會大幅加罪孽。',
  sin: '累積過高會轉向闇路線或阻斷正派職業／王子／養父婚姻；魔王線則需罪孽≥2×道德。',
  sense: '影響藝術與感受力，也是「管家（吉普）」婚姻的重要門檻（≥250）。',
  stress: '高於體力時易生病，過高會降低課程與打工成功率。',
  fightHidden: '決定武鬥命中與戰士評價（戰評核心三項之一）。',
  swordHidden: '決定物理攻擊輸出與戰士評價（受裝備武器加成）。',
  defenseHidden: '決定物理減傷與戰士評價（受裝備防具加成）。',
  magicHidden: '決定施法與魔法評價（魔評核心三項之一）。',
  magicPowerHidden: '決定魔法威力與魔法評價（魔評核心三項之一）。',
  magicDefenseHidden: '決定抗魔能力與魔法評價（受神學與部分服裝加成）。',
  mannerHidden: '決定王城謁見門檻（守衛10～國王90）與社交評價。',
  artHidden: '決定藝術祭參賽表現、部分打工門檻與社交評價。',
  conversationHidden: '決定王妃／小丑謁見效果與社交評價。',
  cookingHidden: '決定料理大賽表現、餐廳打工門檻與家事評價。',
  cleaningHidden: '決定家事能力與家事評價。',
  serviceHidden: '決定國王謁見加成與家事評價。',
  familyRelation: '父女親密度（上限100），達到100且符合各項門檻時可觸發「養父」婚姻結局。',
  butler: '與管家吉普的信賴度（上限100），達到100且魅力≥200、感受≥250可觸發「吉普」婚姻結局。',
  officerRelation: '王城青年武官（王子）好感度，達≥90且符合魅力／氣質／道德／罪孽門檻時優先觸發「王子」結局（+200分）。',
  demonBargains: '於西部武者修行「魔界饗宴」接受惡魔交易的次數；≥1次且滿足魅力／氣質／罪孽門檻可觸發「魔王路西弗」結局（-200分）。',
  dragonBetrothed: '西部武者修行擊破青龍並累積老龍好感，16歲以上接受龍族青年求婚後即成立「龍族青年」婚姻結局。',
  marriageTrajectory: '依原版 PM2 優先序（1.王子 → 2.養父 → 3.吉普 → 4.魔王 → 5.龍族青年）即時判定目前結局走向。',
});

const EXTRA_EFFECTS = Object.freeze({
  stamina: {
    raise: ['飲食「增強體力」（每月+10）', '餐廳「雞肉特餐」（+15）', '西部魔界饗宴交易（+44～59）'],
    lower: ['飲食「節約飲食」（每月-5）', '飲食「減肥節食」（每月-20）'],
  },
  strength: { raise: ['西部魔界饗宴交易（+44～59）'], lower: [] },
  intelligence: { raise: ['雜貨店「書」（持有+8）', '西部魔界饗宴交易（+44～59）'], lower: [] },
  temperament: { raise: ['雜貨店「茶杯」（持有+10）', '西部魔界饗宴交易（+44～59）', '洋裝／禮服類服裝加成'], lower: [] },
  charm: { raise: ['海邊渡假精靈事件（+50）', '西部魔界饗宴交易（+44～59）', '服裝加成（傾國／禮服等）'], lower: [] },
  moral: { raise: ['部分正派服裝加成'], lower: [] },
  faith: { raise: [], lower: ['西部魔界饗宴交易（-9～19）'] },
  sin: { raise: ['西部魔界饗宴交易（+25；信仰<20時+80）'], lower: [] },
  sense: { raise: ['雜貨店「洋娃娃」（+5）／「詩集」（+12）', '山上渡假（每日+1～2）', '海邊渡假精靈（+20）', '王城謁見小丑（+15）', '西區龍泉週年（+100）'], lower: [] },
  stress: {
    raise: ['所有課程（每日+1）', '各項打工（每日+1～12）'],
    lower: ['自由行動（每日-5）', '山上／海邊渡假（每日-2～6）', '餐廳「蛋糕」（-50）／「海鮮特餐」（-30）', '雜貨店「洋娃娃」（-40）', '給零用錢／醫院治療／在家休養／療養院'],
  },
  fightHidden: { raise: ['武者修行戰鬥成長'], lower: [] },
  swordHidden: { raise: ['裝備武器（武器店／武者修行獲得）'], lower: [] },
  defenseHidden: { raise: ['裝備防具（防具店／武者修行獲得）'], lower: [] },
  magicHidden: { raise: ['武者修行施法與魔法修練'], lower: [] },
  magicPowerHidden: { raise: ['魔法課程修練'], lower: [] },
  magicDefenseHidden: { raise: ['部分防具與龍之衣等特殊服裝加成'], lower: [] },
  mannerHidden: { raise: ['王城謁見（禮儀達標後可逐步拜見更高階人物）'], lower: [] },
  artHidden: { raise: ['繪畫／詩詞／舞蹈課程修練'], lower: [] },
  conversationHidden: { raise: ['酒店打工實務鍛鍊'], lower: [] },
  cookingHidden: { raise: ['收穫祭料理大賽檢定相關'], lower: [] },
  cleaningHidden: { raise: ['家務與旅館打工鍛鍊'], lower: [] },
  serviceHidden: { raise: ['家庭管理實務鍛鍊'], lower: [] },
  warriorRating: { raise: ['收穫祭武鬥大賽勝場與武者修行戰績'], lower: [] },
  magicRating: { raise: ['魔法系修練與武者修行'], lower: [] },
  socialRating: { raise: ['王城謁見累積人脈'], lower: ['王城謁見小丑（每次扣減社交評價最多15）'] },
  houseworkRating: { raise: ['家事技能合計提升'], lower: [] },
  familyRelation: { raise: ['父女談話（每日首次+1）', '山上／海邊渡假結束（+3）'], lower: ['嚴格監視（每日-2）'] },
  butler: { raise: ['嚴格監視觸發管家介入（+5）', '收穫祭／冒險零勝安慰事件（+5）', '西部魔族交易勝利（+2）'], lower: [] },
  officerRelation: { raise: ['每年1/31王城謁見「青年武官（王子）」並接受邀約（每次+12）'], lower: [] },
  demonBargains: { raise: ['西部武者修行營地（座標x:77~91, y:61~72）觸發「魔界饗宴」並接受交易（+1次）'], lower: [] },
  dragonBetrothed: { raise: ['西部武者修行擊破青龍 → 拜訪老龍累積好感≥2 → 年滿16歲後接受龍族青年求婚'], lower: [] },
});

const MARRIAGE_METRIC_KEYS = Object.freeze([
  'familyRelation',
  'butler',
  'officerRelation',
  'demonBargains',
  'dragonBetrothed',
]);

function buildCourseEffectIndex() {
  const index = Object.create(null);
  const ensure = (k) => {
    if (!index[k]) index[k] = { raise: [], lower: [] };
    return index[k];
  };
  courseIds.forEach((id, i) => {
    const c = coursesOracle[i];
    if (!c) return;
    const name = courseNames[id] || c.name || id;
    const raiseSet = new Set();
    const lowerSet = new Set();
    for (const tier of c.tiers || []) {
      for (const x of tier.statChangeInputs || []) {
        const key = courseFieldMap[x.field];
        if (!key || x.max <= 0) continue;
        if (x.operation === 'add') raiseSet.add(key);
        else lowerSet.add(key);
      }
    }
    for (const key of raiseSet) ensure(key).raise.push(name);
    for (const key of lowerSet) ensure(key).lower.push(name);
  });
  return index;
}

function buildJobEffectIndex() {
  const index = Object.create(null);
  const ensure = (k) => {
    if (!index[k]) index[k] = { raise: [], lower: [] };
    return index[k];
  };
  for (const row of workCatalog) {
    const spec = workPlans[row.key];
    if (!spec) continue;
    const fields = spec[1];
    for (const pair of fields) {
      const key = pair[0], op = pair[1];
      if (key === 'hidden') continue;
      if (typeof op === 'number') {
        if (op > 0) ensure(key).raise.push(row.name + '(+' + op + ')');
        else if (op < 0) ensure(key).lower.push(row.name + '(' + op + ')');
      } else if (typeof op === 'string') {
        if (op.startsWith('+')) ensure(key).raise.push(row.name);
        else if (op.startsWith('-')) ensure(key).lower.push(row.name);
      }
    }
  }
  return index;
}

const COURSE_INDEX = buildCourseEffectIndex();
const JOB_INDEX = buildJobEffectIndex();

function uniqueList(arr) {
  return [...new Set(arr.filter(Boolean))];
}

function evaluateRouteConditions(rule, s) {
  const conds = [];
  const push = (key, label, current, target, met) => {
    conds.push({ key, label, current, target, met: !!met });
  };
  switch (rule.key) {
    case 'officer': {
      const rel = i16(s.officerRelation ?? 0);
      const ch = i16(s.charm ?? 0);
      const tp = i16(s.temperament ?? 0);
      const mo = i16(s.moral ?? 0);
      const si = i16(s.sin ?? 0);
      push('officerRelation', '王子好感', rel, '≥90', rel >= 90);
      push('charm', '魅力', ch, '≥200', ch >= 200);
      push('temperament', '氣質', tp, '≥250', tp >= 250);
      push('moral', '道德', mo, '≥30', mo >= 30);
      push('sin', '罪孽', si, '<100', si < 100);
      break;
    }
    case 'parent': {
      const rel = i16(s.familyRelation ?? 0);
      const mo = i16(s.moral ?? 0);
      const fa = i16(s.faith ?? 0);
      const si = i16(s.sin ?? 0);
      const thr = i16(2 * Math.max(mo, fa));
      const intel = i16(s.intelligence ?? 0);
      const tp = i16(s.temperament ?? 0);
      const ch = i16(s.charm ?? 0);
      push('familyRelation', '父女關係', rel, '=100', rel === 100);
      push('moral', '道德', mo, '≥100', mo >= 100);
      push('faith', '信仰', fa, '≥100', fa >= 100);
      push('sin', '罪孽', si, '<100', si < 100);
      push('intelligence', '智力', intel, '≥' + thr, intel >= thr);
      push('temperament', '氣質', tp, '≥' + thr, tp >= thr);
      push('charm', '魅力', ch, '≥' + thr, ch >= thr);
      break;
    }
    case 'butler': {
      const rel = i16(s.butler ?? 0);
      const ch = i16(s.charm ?? 0);
      const se = i16(s.sense ?? 0);
      push('butler', '吉普關係', rel, '=100', rel === 100);
      push('charm', '魅力', ch, '≥200', ch >= 200);
      push('sense', '感受', se, '≥250', se >= 250);
      break;
    }
    case 'demon': {
      const bg = i16(s.demonBargains ?? 0);
      const ch = i16(s.charm ?? 0);
      const tp = i16(s.temperament ?? 0);
      const mo = i16(s.moral ?? 0);
      const si = i16(s.sin ?? 0);
      const sinThr = i16(2 * mo);
      push('demonBargains', '魔界契約', bg, '≥1次', bg > 0);
      push('charm', '魅力', ch, '≥300', ch >= 300);
      push('temperament', '氣質', tp, '≥200', tp >= 200);
      push('sin', '罪孽', si, '≥' + sinThr + '(2×道德)', si >= sinThr);
      break;
    }
    case 'dragon': {
      const betrothed = !!s.dragonBetrothed;
      push('dragonBetrothed', '龍族婚約', betrothed ? '已訂婚' : '未訂婚', '已訂婚', betrothed);
      break;
    }
  }
  return conds;
}

function evaluateMarriageStatus(state) {
  const s = state || {};
  const tableResult = evaluateMarriageTable(s);
  const ordered = MARRIAGE_ENDINGS.slice().sort((a, b) => a.priority - b.priority);

  const routes = ordered.map((rule, idx) => {
    const eligible = !!tableResult.flags[idx];
    const conditions = evaluateRouteConditions(rule, s);
    const metCount = conditions.filter((c) => c.met).length;
    return {
      id: rule.id,
      priority: rule.priority,
      key: rule.key,
      spouse: rule.spouse,
      shortName: SHORT_SPOUSE_NAMES[rule.key] || rule.spouse,
      marriageScore: rule.marriageScore,
      eligible,
      conditions,
      metCount,
      totalCount: conditions.length,
      epilogue: rule.epilogue,
    };
  });

  const primarySpouse = tableResult.spouse;
  const altSpouse = tableResult.altSpouse;
  const currentTrajectory = primarySpouse
    ? {
        id: primarySpouse.id,
        key: primarySpouse.key,
        name: primarySpouse.spouse,
        shortName: SHORT_SPOUSE_NAMES[primarySpouse.key] || primarySpouse.spouse,
        category: 'special',
        marriageScore: primarySpouse.marriageScore,
        met: true,
        epilogue: primarySpouse.epilogue,
        alternative: altSpouse
          ? { id: altSpouse.id, key: altSpouse.key, name: altSpouse.spouse }
          : null,
        summary: '依原版優先序第 ' + primarySpouse.priority + ' 位達成「' + primarySpouse.spouse + '」婚姻結局',
      }
    : {
        id: 0,
        key: 'none',
        name: '獨身（無特殊婚姻）',
        shortName: '獨身（未達）',
        category: 'none',
        marriageScore: 0,
        met: false,
        epilogue: '目前尚未符合五大特殊婚姻結局門檻，將以職業結局為主。',
        alternative: null,
        summary: '尚未滿足任何特殊婚姻路線門檻',
      };

  const fam = i16(s.familyRelation ?? 0);
  const but = i16(s.butler ?? 0);
  const off = i16(s.officerRelation ?? 0);
  const dem = i16(s.demonBargains ?? 0);
  const drag = !!s.dragonBetrothed;
  const westCleared = !!s.westDragonCleared;
  const westElder = i16(s.westElderAffinity ?? 0);
  const proposalReady = dragonProposalGate(s);

  const metrics = [
    { key: 'familyRelation', label: '父女關係', value: fam, max: 100, displayValue: String(fam), targetHint: '養父=100', met: fam === 100, relatedRoutes: ['parent'] },
    { key: 'butler', label: '吉普關係', value: but, max: 100, displayValue: String(but), targetHint: '吉普=100', met: but === 100, relatedRoutes: ['butler'] },
    { key: 'officerRelation', label: '王子好感', value: off, max: 100, displayValue: String(off), targetHint: '王子≥90', met: off >= 90, relatedRoutes: ['officer'] },
    { key: 'demonBargains', label: '魔界契約', value: dem, max: 5, displayValue: dem + '次', targetHint: '魔王≥1次', met: dem >= 1, relatedRoutes: ['demon'] },
    { key: 'dragonBetrothed', label: '龍族婚約', value: drag ? 1 : 0, max: 1, displayValue: drag ? '已訂婚' : proposalReady ? '可求婚' : westCleared ? ('好感' + westElder) : '未觸發', targetHint: '龍族訂婚', met: drag, relatedRoutes: ['dragon'], extra: { westDragonCleared: westCleared, westElderAffinity: westElder, proposalReady } },
  ];

  return {
    currentTrajectory,
    primary: tableResult.primary,
    alternative: tableResult.alternative,
    marriageScore: tableResult.marriageScore,
    metrics,
    routes,
  };
}

function getMarriageInfoForKey(statKey, state) {
  const status = evaluateMarriageStatus(state);
  const routeByKey = Object.fromEntries(status.routes.map((r) => [r.key, r]));

  if (statKey === 'marriageTrajectory') {
    return {
      currentTrajectory: status.currentTrajectory,
      triggerConditions: status.routes.map((r) => {
        const tag = r.eligible ? '★已達標' : (r.metCount + '/' + r.totalCount);
        return r.priority + '. ' + r.spouse + '（' + tag + '）';
      }),
      howToAdvance: [
        '原版婚姻依優先序 1→5 判定，同時符合多條時取順位最前者',
        '王子線 +200 分、魔王線 -200 分，其餘路線 0 分',
      ],
      routes: status.routes,
    };
  }

  const keyToRoute = {
    familyRelation: 'parent',
    butler: 'butler',
    officerRelation: 'officer',
    demonBargains: 'demon',
    dragonBetrothed: 'dragon',
  };
  const routeKey = keyToRoute[statKey];
  if (!routeKey) return null;
  const route = routeByKey[routeKey];
  if (!route) return null;

  const condTexts = route.conditions.map(
    (c) => (c.met ? '✓' : '·') + ' ' + c.label + ' ' + c.target + '（目前 ' + c.current + '）'
  );
  const howToAdvance = [];
  if (routeKey === 'officer') {
    howToAdvance.push('每年 1/31 前往王城謁見「青年武官（王子）」並接受邀約（好感 +12）');
    howToAdvance.push('維持魅力≥200、氣質≥250、道德≥30、罪孽<100');
  } else if (routeKey === 'parent') {
    howToAdvance.push('透過父女談話、家庭管理、渡假將父女關係升至 100');
    howToAdvance.push('道德與信仰皆≥100、罪孽<100，且智力／氣質／魅力皆≥2×max(道德,信仰)');
  } else if (routeKey === 'butler') {
    howToAdvance.push('累積吉普關係至 100（嚴格監視事件、冒險／祭典零勝安慰等）');
    howToAdvance.push('魅力≥200 且感受≥250');
  } else if (routeKey === 'demon') {
    howToAdvance.push('西部武者修行於魔界營地(x:77~91, y:61~72)接受魔界饗宴交易≥1次');
    howToAdvance.push('魅力≥300、氣質≥200，且罪孽≥2×道德');
  } else if (routeKey === 'dragon') {
    howToAdvance.push('西部武者修行擊破青龍，並拜訪老龍提升好感至≥2');
    howToAdvance.push('年滿 16 歲後觸發龍族青年求婚事件並選擇接受');
  }

  return {
    routeKey,
    spouse: route.spouse,
    eligible: route.eligible,
    triggerConditions: condTexts,
    howToAdvance,
    routes: [route],
  };
}

function getStatGuide(statKey, state) {
  const label = ALL_LABELS[statKey];
  if (!label) return null;

  let category = 'basic';
  if (Object.hasOwn(RATING_COMPONENTS, statKey)) category = 'rating';
  else if (['fightHidden', 'swordHidden', 'defenseHidden', 'magicHidden', 'magicPowerHidden', 'magicDefenseHidden'].includes(statKey)) category = 'combat';
  else if (['mannerHidden', 'artHidden', 'conversationHidden', 'cookingHidden', 'cleaningHidden', 'serviceHidden'].includes(statKey)) category = 'skill';
  else if (statKey === 'marriageTrajectory' || MARRIAGE_METRIC_KEYS.includes(statKey)) category = 'marriage';

  let raiseCourses = [];
  let lowerCourses = [];
  let raiseJobs = [];
  let lowerJobs = [];
  let componentSkills = null;

  if (Object.hasOwn(RATING_COMPONENTS, statKey)) {
    const comps = RATING_COMPONENTS[statKey];
    componentSkills = comps.map((k) => ({ key: k, label: ALL_LABELS[k] || k }));
    for (const k of comps) {
      raiseCourses.push(...(COURSE_INDEX[k]?.raise || []));
      lowerCourses.push(...(COURSE_INDEX[k]?.lower || []));
      raiseJobs.push(...(JOB_INDEX[k]?.raise || []));
      lowerJobs.push(...(JOB_INDEX[k]?.lower || []));
    }
  } else {
    raiseCourses = [...(COURSE_INDEX[statKey]?.raise || [])];
    lowerCourses = [...(COURSE_INDEX[statKey]?.lower || [])];
    raiseJobs = [...(JOB_INDEX[statKey]?.raise || [])];
    lowerJobs = [...(JOB_INDEX[statKey]?.lower || [])];
  }

  const extra = EXTRA_EFFECTS[statKey] || { raise: [], lower: [] };
  const marriageInfo = category === 'marriage' ? getMarriageInfoForKey(statKey, state) : null;

  return {
    key: statKey,
    label,
    category,
    summary: RATING_SUMMARIES[statKey] || STAT_SUMMARIES[statKey] || '',
    componentSkills,
    raise: {
      courses: uniqueList(raiseCourses),
      jobs: uniqueList(raiseJobs),
      actionsItemsEvents: [...extra.raise],
    },
    lower: {
      courses: uniqueList(lowerCourses),
      jobs: uniqueList(lowerJobs),
      actionsItemsEvents: [...extra.lower],
    },
    marriageInfo,
  };
}

const GUIDE_STAT_KEYS = Object.freeze([
  'stamina', 'strength', 'intelligence', 'temperament', 'charm',
  'moral', 'faith', 'sin', 'sense', 'stress',
  'fightHidden', 'swordHidden', 'defenseHidden',
  'magicHidden', 'magicPowerHidden', 'magicDefenseHidden',
  'warriorRating', 'magicRating', 'socialRating', 'houseworkRating',
  'mannerHidden', 'artHidden', 'conversationHidden',
  'cookingHidden', 'cleaningHidden', 'serviceHidden',
  'familyRelation', 'butler', 'officerRelation', 'demonBargains', 'dragonBetrothed',
  'marriageTrajectory',
]);

function listStatGuides(state) {
  return GUIDE_STAT_KEYS.map((k) => getStatGuide(k, state));
}

module.exports = {
  MARRIAGE_METRIC_KEYS,
  GUIDE_STAT_KEYS,
  evaluateMarriageStatus,
  getStatGuide,
  listStatGuides,
};
