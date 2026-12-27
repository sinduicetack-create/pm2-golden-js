'use strict';
const data = require('./data/orig-portraits.json');
const { starterProfile } = require('./startup-zodiac.cjs');

const ALL_PORTRAITS = Object.freeze(data.entries);
const GUARDIAN_PORTRAITS = Object.freeze(data.guardians);

const SHOP_PORTRAITS = Object.freeze({
  arms: { name: '武器屋傑諾', portraitId: 74, orig_id: 'F074' },
  armsClerk: { name: '武器屋安妮塔', portraitId: 98, orig_id: 'F098' },
  clothes: { name: '服裝店老闆娘瑪露', portraitId: 75, orig_id: 'F075' },
  market: { name: '雜貨店老闆夏樂姆', portraitId: 76, orig_id: 'F076' },
  marketClerk: { name: '雜貨店溫蒂', portraitId: 99, orig_id: 'F099' },
  restaurant: { name: '餐廳老闆巴魯布', portraitId: 64, orig_id: 'F064' },
  restaurantClerk: { name: '餐廳女侍瑪魯西亞', portraitId: 101, orig_id: 'F101' },
  church: { name: '麗修女', portraitId: 53, orig_id: 'F053' },
  hospital: { name: '隆巴魯迪尼醫生', portraitId: 77, orig_id: 'F077' },
  fortune: { name: '占卜師', portraitId: 130, orig_id: 'F130' },
  mystery: { name: '神秘商店老闆', portraitId: 131, orig_id: 'F131' },
});

const CUBE_PORTRAITS = Object.freeze({
  default: 39,
  happy: 40,
  smile: 41,
  worry: 42,
  wink: 43,
  surprise: 44,
  angry: 45,
  sweat: 46,
  blank: 47,
  sigh: 48,
  serious: 49,
  shy: 50,
  marriageA: 203,
  marriageB: 204,
});

const CASTLE_PORTRAITS = Object.freeze({
  guard: { name: '王城守衛', portraitId: 80, orig_id: 'F080' },
  knight: { name: '近衛騎士', portraitId: 81, orig_id: 'F081' },
  general: { name: '庫魯卡將軍', portraitId: 54, orig_id: 'F054' },
  minister: { name: '大臣', portraitId: 82, orig_id: 'F082' },
  bishop: { name: '主教', portraitId: 83, orig_id: 'F083' },
  favorite: { name: '寵妃', portraitId: 84, orig_id: 'F084' },
  queen: { name: '王妃', portraitId: 85, orig_id: 'F085' },
  king: { name: '國王', portraitId: 86, orig_id: 'F086' },
  jester: { name: '宮廷小丑', portraitId: 87, orig_id: 'F087' },
  officer: { name: '青年武官', portraitId: 88, orig_id: 'F088', expressions: [88, 89, 90, 91, 92] },
});

const TEACHER_PORTRAITS = Object.freeze({
  science: { name: '鍊金術師巴克雷歐', portraitId: 51, orig_id: 'F051' },
  poetry: { name: '詩人卡姆斯多古', portraitId: 52, orig_id: 'F052' },
  theology: { name: '麗修女', portraitId: 53, orig_id: 'F053' },
  strategy: { name: '庫魯卡將軍', portraitId: 54, orig_id: 'F054' },
  sword: { name: '劍士雷夫德魯', portraitId: 55, orig_id: 'F055' },
  combat: { name: '格鬥家卡爾霍克斯', portraitId: 56, orig_id: 'F056' },
  magic: { name: '魔法師巴托拿姆', portraitId: 57, orig_id: 'F057' },
  etiquette: { name: '老者巴多薩斯', portraitId: 58, orig_id: 'F058' },
  painting: { name: '王宮畫師斐魯金斯', portraitId: 59, orig_id: 'F059' },
  dance: { name: '舞蹈老師托貝', portraitId: 60, orig_id: 'F060' },
});

const JOB_EMPLOYER_PORTRAITS = Object.freeze({
  housework: { name: '管家吉普', portraitId: 39, orig_id: 'F039' },
  nursery: { name: '育幼院負責人拉達尼亞', portraitId: 61, orig_id: 'F061' },
  job34: { name: '旅館老闆迪亞賽', portraitId: 62, orig_id: 'F062' },
  inn: { name: '旅館老闆迪亞賽', portraitId: 62, orig_id: 'F062' },
  farm: { name: '農場地主彭哥雷', portraitId: 63, orig_id: 'F063' },
  church: { name: '麗修女', portraitId: 53, orig_id: 'F053' },
  job37: { name: '餐廳老闆巴魯布', portraitId: 64, orig_id: 'F064' },
  restaurant: { name: '餐廳老闆巴魯布', portraitId: 64, orig_id: 'F064' },
  job38: { name: '伐木師傅荷仕', portraitId: 65, orig_id: 'F065' },
  lumber: { name: '伐木師傅荷仕', portraitId: 65, orig_id: 'F065' },
  hairdresser: { name: '美髮師莎拉', portraitId: 66, orig_id: 'F066' },
  job39: { name: '泥水工師傅多斯卡魯', portraitId: 67, orig_id: 'F067' },
  mason: { name: '泥水工師傅多斯卡魯', portraitId: 67, orig_id: 'F067' },
  job40: { name: '獵人克武', portraitId: 68, orig_id: 'F068' },
  hunter: { name: '獵人克武', portraitId: 68, orig_id: 'F068' },
  job41: { name: '守墓者巴朗', portraitId: 69, orig_id: 'F069' },
  graveyard: { name: '守墓者巴朗', portraitId: 69, orig_id: 'F069' },
  job42: { name: '伯爵夫人', portraitId: 70, orig_id: 'F070' },
  tutor: { name: '伯爵夫人', portraitId: 70, orig_id: 'F070' },
  job43: { name: '酒場老闆多米托利', portraitId: 71, orig_id: 'F071' },
  pub: { name: '酒場老闆多米托利', portraitId: 71, orig_id: 'F071' },
  job44: { name: '酒店經理薩巴', portraitId: 72, orig_id: 'F072' },
  cabaret: { name: '酒店經理薩巴', portraitId: 72, orig_id: 'F072' },
  nightclub: { name: '提雷馬克男爵', portraitId: 73, orig_id: 'F073' },
});

function guardianPortraitForState(s) {
  let planet = null;
  if (s && Number.isInteger(s.planet) && s.planet >= 0 && s.planet <= 9) {
    planet = s.planet;
  } else if (s && Number.isInteger(s.birthMonth) && Number.isInteger(s.birthDay)) {
    try {
      planet = starterProfile(s.birthMonth, s.birthDay).planet;
    } catch (_) {
      planet = 3;
    }
  } else if (s && Array.isArray(s.birth) && s.birth.length >= 2) {
    try {
      planet = starterProfile(s.birth[0], s.birth[1]).planet;
    } catch (_) {
      planet = 3;
    }
  } else {
    planet = 3; // Default Moon guardian F190
  }
  const entry = GUARDIAN_PORTRAITS[planet] || GUARDIAN_PORTRAITS[3];
  return { planet: entry.planet, portraitId: entry.faceId, orig_id: entry.orig_id, name: entry.name };
}

function cubePortraitForState(s, mood) {
  if (mood && CUBE_PORTRAITS[mood] !== undefined) return CUBE_PORTRAITS[mood];
  if (s && (s.sick || s.illness >= 100 || (s.stress ?? 0) >= (s.stamina ?? 100))) return CUBE_PORTRAITS.worry;
  if (s && s.delinquent) return CUBE_PORTRAITS.angry;
  return CUBE_PORTRAITS.default;
}

function activityPortraitForKind(kind) {
  if (TEACHER_PORTRAITS[kind]) return TEACHER_PORTRAITS[kind];
  if (JOB_EMPLOYER_PORTRAITS[kind]) return JOB_EMPLOYER_PORTRAITS[kind];
  return { name: '管家吉普', portraitId: CUBE_PORTRAITS.default, orig_id: 'F039' };
}

function shopPortraitForPhase(phase, opts) {
  const clerk = !!(opts && opts.clerk);
  switch (phase) {
    case 'arms': return clerk ? SHOP_PORTRAITS.armsClerk : SHOP_PORTRAITS.arms;
    case 'clothes': return SHOP_PORTRAITS.clothes;
    case 'market':
    case 'market-offer':
    case 'shop-sell':
    case 'shop-sale-offer':
    case 'shop-sale-result':
      return clerk ? SHOP_PORTRAITS.marketClerk : SHOP_PORTRAITS.market;
    case 'restaurant':
    case 'restaurant-offer':
    case 'restaurant-result':
      return clerk ? SHOP_PORTRAITS.restaurantClerk : SHOP_PORTRAITS.restaurant;
    case 'church-visit': return SHOP_PORTRAITS.church;
    case 'hospital':
    case 'hospital-result':
      return SHOP_PORTRAITS.hospital;
    case 'fortune': return SHOP_PORTRAITS.fortune;
    case 'mystery':
    case 'mystery-upper':
    case 'mystery-lower':
      return SHOP_PORTRAITS.mystery;
    default:
      return null;
  }
}

function castlePortraitForNpc(npcKey, exprIndex) {
  const rec = CASTLE_PORTRAITS[npcKey] || CASTLE_PORTRAITS.guard;
  if (npcKey === 'officer' && Number.isInteger(exprIndex) && rec.expressions[exprIndex]) {
    return { ...rec, portraitId: rec.expressions[exprIndex] };
  }
  return rec;
}

module.exports = {
  ALL_PORTRAITS,
  GUARDIAN_PORTRAITS,
  SHOP_PORTRAITS,
  CUBE_PORTRAITS,
  CASTLE_PORTRAITS,
  TEACHER_PORTRAITS,
  JOB_EMPLOYER_PORTRAITS,
  guardianPortraitForState,
  cubePortraitForState,
  activityPortraitForKind,
  shopPortraitForPhase,
  castlePortraitForNpc,
};
