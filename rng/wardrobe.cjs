'use strict';
// Pure zero-DOM data-driven Wardrobe & Outfit Expansion module.
// Preserves all original PM2 outfit IDs (43-53) and stats untouched while adding:
// - 3-color base underwear selection (navy / white / pink) with save/load persistence
// - Expansion outer outfits catalog (data-driven from rng/data/wardrobe-expansion.json)
// - Clothing store expansion shelf & purchase via wallet.cjs
const WARDROBE_EXPANSION = require('./data/wardrobe-expansion.json');
const { debitWalletFloor } = require('./wallet.cjs');
const { effectiveDiscountWord } = require('./castle-fidelity.cjs');

const BASE_UNDERWEAR_LIST = Object.freeze(
  WARDROBE_EXPANSION.baseUnderwear.map(item => Object.freeze({ ...item }))
);
const BASE_UNDERWEAR_BY_ID = Object.freeze(
  Object.fromEntries(BASE_UNDERWEAR_LIST.map(item => [item.id, item]))
);
const BASE_COLORS = Object.freeze(BASE_UNDERWEAR_LIST.map(item => item.id));
const DEFAULT_BASE_COLOR = Object.hasOwn(BASE_UNDERWEAR_BY_ID, WARDROBE_EXPANSION.defaultBaseColor)
  ? WARDROBE_EXPANSION.defaultBaseColor
  : 'pink';

const EXPANSION_OUTFITS = Object.freeze(
  WARDROBE_EXPANSION.outfits.map(item => Object.freeze({
    ...item,
    bonuses: Object.freeze({ ...(item.bonuses || {}) }),
    availableSlots: Object.freeze([...(item.availableSlots || [])])
  }))
);
const EXPANSION_OUTFITS_BY_ID = Object.freeze(
  Object.fromEntries(EXPANSION_OUTFITS.map(item => [item.id, item]))
);

function isValidBaseColor(color) {
  return typeof color === 'string' && Object.hasOwn(BASE_UNDERWEAR_BY_ID, color);
}

function defaultWardrobeState() {
  return {
    baseColor: DEFAULT_BASE_COLOR,
    unlockedBaseColors: BASE_UNDERWEAR_LIST.filter(x => x.unlockedByDefault !== false).map(x => x.id),
    ownedOutfits: [],
    equippedExpansionOutfitId: null,
    outerRemoved: false
  };
}

function normalizeWardrobe(s) {
  const raw = s && typeof s.wardrobe === 'object' && s.wardrobe !== null ? s.wardrobe : null;
  const def = defaultWardrobeState();
  if (!raw) return def;
  const unlocked = Array.isArray(raw.unlockedBaseColors)
    ? [...new Set(raw.unlockedBaseColors.filter(isValidBaseColor))]
    : def.unlockedBaseColors;
  for (const id of def.unlockedBaseColors) {
    if (!unlocked.includes(id)) unlocked.push(id);
  }
  const baseColor = isValidBaseColor(raw.baseColor) && unlocked.includes(raw.baseColor)
    ? raw.baseColor
    : def.baseColor;
  const ownedOutfits = Array.isArray(raw.ownedOutfits)
    ? [...new Set(raw.ownedOutfits.filter(id => typeof id === 'string' && Object.hasOwn(EXPANSION_OUTFITS_BY_ID, id)))]
    : [];
  const equippedExpansionOutfitId =
    typeof raw.equippedExpansionOutfitId === 'string' && ownedOutfits.includes(raw.equippedExpansionOutfitId)
      ? raw.equippedExpansionOutfitId
      : null;
  const outerRemoved = equippedExpansionOutfitId ? false : Boolean(raw.outerRemoved);
  return {
    baseColor,
    unlockedBaseColors: unlocked,
    ownedOutfits,
    equippedExpansionOutfitId,
    outerRemoved
  };
}

function getExpansionOutfit(id) {
  return typeof id === 'string' && Object.hasOwn(EXPANSION_OUTFITS_BY_ID, id)
    ? EXPANSION_OUTFITS_BY_ID[id]
    : null;
}

function expansionClothingStock(shop = 'clothes') {
  return EXPANSION_OUTFITS.filter(
    item => item.shop === shop && item.shopListed === true && item.status === 'ready'
  );
}

function expansionOutfitPrice(id, discountWord = 0) {
  const item = getExpansionOutfit(id);
  if (!item) throw Error('服裝店沒有這件擴充商品');
  if (!Number.isInteger(discountWord)) throw Error('商品或折扣欄位錯誤');
  const off = Math.min(50, Math.max(0, Math.trunc(discountWord / 100) * 5));
  return item.price - Math.trunc(item.price * off / 100);
}

function buyExpansionOutfit(s, id) {
  const item = getExpansionOutfit(id);
  if (!item || item.shop !== 'clothes' || !item.shopListed || item.status !== 'ready') {
    throw Error('服裝店沒有這件擴充商品');
  }
  const w = normalizeWardrobe(s);
  if (w.ownedOutfits.includes(id)) {
    throw Error('已經擁有這件服裝');
  }
  const cost = expansionOutfitPrice(id, effectiveDiscountWord(s));
  if ((s.gold ?? 0) < cost) {
    throw Error('金錢不足');
  }
  return {
    ...s,
    gold: debitWalletFloor(s.gold, cost),
    wardrobe: {
      ...w,
      ownedOutfits: [...w.ownedOutfits, id]
    }
  };
}

function setBaseColor(s, color) {
  if (!isValidBaseColor(color)) throw Error('無效的基底內衣顏色');
  const w = normalizeWardrobe(s);
  if (!w.unlockedBaseColors.includes(color)) throw Error('尚未解鎖此基底內衣');
  return {
    ...s,
    wardrobe: {
      ...w,
      baseColor: color
    }
  };
}

function equipExpansionOutfit(s, id) {
  const item = getExpansionOutfit(id);
  const w = normalizeWardrobe(s);
  if (!item || !w.ownedOutfits.includes(id)) {
    throw Error('衣櫃裡沒有這件擴充服裝');
  }
  return {
    ...s,
    wardrobe: {
      ...w,
      equippedExpansionOutfitId: id,
      outerRemoved: false
    }
  };
}

function clearExpansionWearState(s) {
  const w = normalizeWardrobe(s);
  if (!w.equippedExpansionOutfitId && !w.outerRemoved && s.wardrobe) return s;
  return {
    ...s,
    wardrobe: {
      ...w,
      equippedExpansionOutfitId: null,
      outerRemoved: false
    }
  };
}

function unequipOuterOutfit(s) {
  const w = normalizeWardrobe(s);
  return {
    ...s,
    wardrobe: {
      ...w,
      equippedExpansionOutfitId: null,
      outerRemoved: true
    }
  };
}

// Returns bonus override object when outerRemoved ({}) or expansion outfit is worn,
// or null to fall back cleanly to original PM2 outfitEffects[s.outfit ?? 43].
function expansionOutfitBonus(s) {
  const w = normalizeWardrobe(s);
  if (w.outerRemoved) return {};
  if (w.equippedExpansionOutfitId) {
    const item = getExpansionOutfit(w.equippedExpansionOutfitId);
    return item ? { ...item.bonuses } : {};
  }
  return null;
}

function expansionSpriteUrl(id, age, form) {
  const item = getExpansionOutfit(id);
  if (!item) return null;
  const clampedAge = Math.max(10, Math.min(17, Math.floor(Number.isFinite(Number(age)) ? Number(age) : 10)));
  const safeForm = form === 'heavy' ? 'heavy' : 'medium';
  const baseRoute = item.assetRoute.endsWith('/') ? item.assetRoute : item.assetRoute + '/';
  return baseRoute + clampedAge + '_' + safeForm + '_base.png';
}

function activeOutfitSummary(s, outfitNames = {}) {
  const w = normalizeWardrobe(s);
  const baseInfo = BASE_UNDERWEAR_BY_ID[w.baseColor] || BASE_UNDERWEAR_BY_ID[DEFAULT_BASE_COLOR];
  if (w.outerRemoved) {
    return {
      kind: 'base',
      id: 'base:' + w.baseColor,
      name: baseInfo.name + '（未穿外衣）',
      baseColor: w.baseColor,
      baseName: baseInfo.shortName,
      outfitKey: 'base:' + w.baseColor
    };
  }
  if (w.equippedExpansionOutfitId) {
    const item = getExpansionOutfit(w.equippedExpansionOutfitId);
    return {
      kind: 'expansion',
      id: item.id,
      name: item.name,
      baseColor: w.baseColor,
      baseName: baseInfo.shortName,
      outfitKey: 'exp:' + item.id
    };
  }
  const origId = s?.outfit ?? 43;
  return {
    kind: 'original',
    id: origId,
    name: outfitNames[origId] || ('服裝 #' + origId),
    baseColor: w.baseColor,
    baseName: baseInfo.shortName,
    outfitKey: 'orig:' + origId
  };
}

function listOwnedOutfits(s, outfitNames = {}) {
  const w = normalizeWardrobe(s);
  const original = [43, ...new Set((s?.bag ?? []).filter(id => Object.hasOwn(outfitNames, id) && id !== 43))];
  const expansion = w.ownedOutfits.map(id => getExpansionOutfit(id)).filter(Boolean);
  return {
    original,
    expansion,
    baseColor: w.baseColor,
    unlockedBaseColors: [...w.unlockedBaseColors],
    outerRemoved: w.outerRemoved,
    equippedExpansionOutfitId: w.equippedExpansionOutfitId
  };
}

module.exports = {
  WARDROBE_EXPANSION,
  BASE_COLORS,
  DEFAULT_BASE_COLOR,
  BASE_UNDERWEAR_LIST,
  BASE_UNDERWEAR_BY_ID,
  EXPANSION_OUTFITS,
  EXPANSION_OUTFITS_BY_ID,
  isValidBaseColor,
  defaultWardrobeState,
  normalizeWardrobe,
  getExpansionOutfit,
  expansionClothingStock,
  expansionOutfitPrice,
  buyExpansionOutfit,
  setBaseColor,
  equipExpansionOutfit,
  clearExpansionWearState,
  unequipOuterOutfit,
  expansionOutfitBonus,
  expansionSpriteUrl,
  activeOutfitSummary,
  listOwnedOutfits
};
