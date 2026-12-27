'use strict';
const data = require('./data/orig-dialogues.json');

const ALL_DIALOGUES = Object.freeze(data.dialogues);
const BY_ID = Object.create(null);
for (const rec of ALL_DIALOGUES) {
  BY_ID[rec.id] = rec;
}

const JOB_KEY_TO_DIALOGUE_KEY = Object.freeze({
  housework: 'housework',
  nursery: 'nursery',
  job34: 'inn',
  inn: 'inn',
  farm: 'farm',
  church: 'church',
  job37: 'restaurant',
  restaurant: 'restaurant',
  job38: 'lumber',
  lumber: 'lumber',
  hairdresser: 'hairdresser',
  job39: 'mason',
  mason: 'mason',
  job40: 'hunter',
  hunter: 'hunter',
  job41: 'graveyard',
  graveyard: 'graveyard',
  job42: 'tutor',
  tutor: 'tutor',
  job43: 'pub',
  pub: 'pub',
  job44: 'cabaret',
  cabaret: 'cabaret',
  nightclub: 'nightclub',
});

const ERRANTRY_KEY_MAP = Object.freeze({
  'expedition-east': 'east',
  'expedition-west': 'west',
  'expedition-south': 'south',
  'expedition-north': 'north',
  east: 'east',
  west: 'west',
  south: 'south',
  north: 'north',
});

const REST_KEY_MAP = Object.freeze({
  free: 'free',
  'vacation-mountain': 'vacation',
  'vacation-coast': 'vacation',
  vacation: 'vacation',
  surveillance: 'surveillance',
  'care-family': 'care_home',
  'care-steward': 'care_home',
  'care-sanatorium': 'care_sanatorium',
  'care-hospital': 'care_sanatorium',
});

const DIET_KEY_MAP = Object.freeze({
  normal: 'menu.diet.normal_desc',
  rich: 'menu.diet.rich_desc',
  maintain: 'menu.diet.maintain_desc',
  slim: 'menu.diet.slim_desc',
});

function getRecord(id) {
  return BY_ID[id] || null;
}

function getDialogue(id) {
  const rec = BY_ID[id];
  return rec && typeof rec.origText === 'string' ? rec.origText : '';
}

function formatText(template, args) {
  if (!template) return '';
  if (!args || !args.length) return template;
  let i = 0;
  return template.replace(/%s/g, () => (i < args.length ? String(args[i++]) : ''));
}

function formatDialogue(id, ...args) {
  return formatText(getDialogue(id), args);
}

function getDialogueWithPortrait(id, ...args) {
  const rec = BY_ID[id];
  if (!rec) return { id, text: '', speaker: '', portraitId: null };
  return {
    id: rec.id,
    text: formatText(rec.origText || '', args),
    speaker: rec.speaker || '',
    portraitId: rec.portraitId ?? null,
  };
}

function getCourseDesc(courseId) {
  return getDialogue('menu.course.desc.' + courseId);
}

function getJobDesc(jobKey) {
  const dk = JOB_KEY_TO_DIALOGUE_KEY[jobKey] || jobKey;
  return getDialogue('menu.job.desc.' + dk);
}

function getErrantryDesc(regionKey) {
  const k = ERRANTRY_KEY_MAP[regionKey] || regionKey;
  return getDialogue('menu.errantry.desc.' + k);
}

function getErrantryDepart(regionKey, daughter) {
  const k = ERRANTRY_KEY_MAP[regionKey] || regionKey;
  return formatDialogue('menu.errantry.depart.' + k, daughter || '女兒');
}

function getRestDesc(restKey) {
  const k = REST_KEY_MAP[restKey] || restKey;
  return getDialogue('menu.rest.desc.' + k);
}

function getDietDesc(dietKey) {
  const id = DIET_KEY_MAP[dietKey] || DIET_KEY_MAP.normal;
  return getDialogue(id);
}

function getShopDialogue(shop, key, opts) {
  const { clerk = false, args = [] } = opts || {};
  const roleSuffix = clerk ? '.clerk' : '.owner';
  const base = 'shop.' + shop + '.' + key;
  const id = BY_ID[base + roleSuffix] ? base + roleSuffix : base;
  return getDialogueWithPortrait(id, ...args);
}

function getCastleLines(npcKey, branch, args) {
  const prefix = 'castle.castle.' + npcKey + '.' + branch + '.';
  const matched = ALL_DIALOGUES.filter(r => r.id.startsWith(prefix));
  if (!matched.length) {
    const exact = BY_ID['castle.castle.' + npcKey + '.' + branch];
    if (exact) return [formatText(exact.origText || '', args)];
    return [];
  }
  matched.sort((a, b) => {
    const na = Number(a.id.slice(prefix.length)) || 0;
    const nb = Number(b.id.slice(prefix.length)) || 0;
    return na - nb;
  });
  return matched.map(r => formatText(r.origText || '', args));
}

function getCastleDialogue(npcKey, branch, opts) {
  const { args = [] } = opts || {};
  const lines = getCastleLines(npcKey, branch, args);
  return {
    npcKey,
    branch,
    lines,
    text: lines.join('\n'),
  };
}

function getClassDialogue(courseId, kind, ...args) {
  const id = 'class.' + courseId + '.' + kind;
  return getDialogueWithPortrait(id, ...args);
}

function getJobDialogue(jobKey, kind, ...args) {
  const dk = JOB_KEY_TO_DIALOGUE_KEY[jobKey] || jobKey;
  const id = 'job.' + dk + '.' + kind;
  return getDialogueWithPortrait(id, ...args);
}

function getSystemDialogue(kind, ...args) {
  return getDialogueWithPortrait('menu.system.' + kind, ...args);
}

function getVacationDialogue(dest, phase, ...args) {
  const key = 'menu.rest.' + (dest === 'mountain' ? 'mountain' : 'coast') + '_' + phase;
  return getDialogueWithPortrait(key, ...args);
}

module.exports = {
  ALL_DIALOGUES,
  BY_ID,
  JOB_KEY_TO_DIALOGUE_KEY,
  ERRANTRY_KEY_MAP,
  REST_KEY_MAP,
  DIET_KEY_MAP,
  getRecord,
  getDialogue,
  formatDialogue,
  getDialogueWithPortrait,
  getCourseDesc,
  getJobDesc,
  getErrantryDesc,
  getErrantryDepart,
  getRestDesc,
  getDietDesc,
  getShopDialogue,
  getCastleLines,
  getCastleDialogue,
  getClassDialogue,
  getJobDialogue,
  getSystemDialogue,
  getVacationDialogue,
};
