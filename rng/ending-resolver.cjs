'use strict';
const { careerInput, occupation, careerPresentationCode } = require('./career-ending.cjs');
const {
  officerMarriageEligible,
  parentMarriageEligible,
  butlerMarriageEligible,
  demonMarriageEligible,
  dragonMarriageEligible,
  marriageCandidateOrder
} = require('./butler-ending.cjs');
const { originalReviewScore } = require('./final-review.cjs');
const { i16 } = require('./win16-width.cjs');

const CAREER_ENDINGS = Object.freeze(require('./data/career-endings-table.json'));
const MARRIAGE_ENDINGS = Object.freeze(require('./data/marriage-endings-table.json'));

const CAREER_BY_CODE = new Map(CAREER_ENDINGS.map(row => [row.code, Object.freeze(row)]));
const MARRIAGE_BY_ID = new Map(MARRIAGE_ENDINGS.map(row => [row.id, Object.freeze(row)]));

const RANK_LABELS = Object.freeze({
  0x104b: 'S 級（傳說）',
  0x1074: 'A 級（傑出）',
  0x1097: 'B 級（優秀）',
  0x10bc: 'C 級（平凡）',
  0x10db: 'D 級（尚待努力）'
});

function evaluateMarriageRule(rule, s) {
  switch (rule.key) {
    case 'officer':
      return officerMarriageEligible({ ...s, relationship: s.officerRelation });
    case 'parent':
      return parentMarriageEligible({ ...s, relationship: s.familyRelation });
    case 'butler':
      return butlerMarriageEligible({ ...s, relationship: s.butler });
    case 'demon':
      return demonMarriageEligible({ ...s, bargains: s.demonBargains });
    case 'dragon':
      return dragonMarriageEligible(s.dragonBetrothed ? 1 : 0);
    default:
      return false;
  }
}

function evaluateMarriageTable(s) {
  const ordered = MARRIAGE_ENDINGS.slice().sort((a, b) => a.priority - b.priority);
  const flags = ordered.map(rule => evaluateMarriageRule(rule, s));
  const { primary, alternative } = marriageCandidateOrder(flags);
  const spouse = primary ? MARRIAGE_BY_ID.get(primary) || null : null;
  const altSpouse = alternative ? MARRIAGE_BY_ID.get(alternative) || null : null;
  return {
    primary,
    alternative,
    flags,
    spouse,
    altSpouse,
    marriageScore: spouse ? spouse.marriageScore : 0
  };
}

function resolveEnding(s) {
  const result = s?.ending?.code ? s.ending : occupation(s);
  const careerRow = CAREER_BY_CODE.get(result.code) || {
    code: result.code,
    group: 3,
    tier: 5,
    title: '未知職業 #' + result.code,
    baseScore: result.occupationScore ?? 0,
    epilogue: '女兒迎來了十八歲成年。'
  };
  const marriage = evaluateMarriageTable(s);
  const score = originalReviewScore({
    stats: [s.stamina, s.strength, s.intelligence, (s.temperament ?? 0) + (s.weapon === 8 ? 50 : 0), s.charm, s.moral, s.faith, s.sense],
    sin: s.sin ?? 0,
    careerScore: result.occupationScore ?? careerRow.baseScore ?? 0,
    variant: result.variant ?? 2,
    partner: marriage.primary,
    moral: s.moral ?? 0,
    charm: s.charm ?? 0
  });
  const presentationCode = careerPresentationCode({ ...s, ending: result });
  const epilogueLines = [
    careerRow.epilogue,
    marriage.spouse ? marriage.spouse.epilogue : '女兒帶著父親的祝福，邁向屬於自己的獨立人生。'
  ];
  return {
    career: { ...careerRow, variant: result.variant ?? 2, occupationScore: result.occupationScore ?? careerRow.baseScore ?? 0 },
    marriage,
    score: { ...score, rankLabel: RANK_LABELS[score.rank] || 'C 級' },
    presentationCode,
    ratings: careerInput(s).ratings.map(i16),
    epilogueLines
  };
}

module.exports = {
  CAREER_ENDINGS,
  MARRIAGE_ENDINGS,
  CAREER_BY_CODE,
  MARRIAGE_BY_ID,
  evaluateMarriageTable,
  resolveEnding
};
