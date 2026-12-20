'use strict';
// Martial tournament only. Scope: ordinary nonnegative in-game stats; not other battle engines.
const {i16,u16,percentLow16}=require('./win16-width.cjs');
const div = (x, y) => Math.trunc(x / y);
function simulateMartialBattle(input, choose, nextRaw, observe) {
  const q = {...input, result: 0, winner: 0, turnIndex: 0};
  const stages = [], draws = [], answers = [];
  const snap = type => {const frame={type,...q};stages.push(frame);observe?.(frame);};
  const range = (lo, hi) => {
    const raw = nextRaw();
    if (!Number.isInteger(raw) || raw < 0 || raw > 32767) throw new RangeError('invalid game draw');
    draws.push({round:q.turnIndex,raw});
    return lo + Math.trunc(raw * i16(hi - lo + 1) / 32768);
  };
  const variation = (value,pct) => {
    // 13:0E25 CWD discards the high product word before signed division.
    const span = percentLow16(value,pct*2);
    return Math.max(0,i16(range(0,span) - div(span,2) + i16(value)));
  };
  const hit = (atkSkill, defSkill, critRate, attack, armor, isPlayer) => {
    q.scoreA = variation(atkSkill,30); q.scoreB = variation(defSkill,30);
    q.hitFlag = q.scoreA > q.scoreB ? 1 : 2;
    const crit = critRate >= range(1,100);
    q[isPlayer ? 'criticalP' : 'criticalE'] = +crit;
    const difference = i16(variation(attack,20) - i16(armor));
    const damage = difference < 0 ? 1 : difference; // exact zero remains zero
    q.blocked = +(difference < 0);
    q.pDamage = q.eDamage = damage;
    if (q.hitFlag !== 1) return;
    const amount = i16(damage * (crit ? 3 : 1));
    q[isPlayer ? 'pDamage' : 'eDamage'] = u16(amount);
    if (isPlayer) {
      const counter = q.pAction === 1 ? 'physicalTotal' : 'magicTotal';
      q[counter] = u16(q[counter] + amount);
    }
    const hp = isPlayer ? 'eHp' : 'hp', will = isPlayer ? 'eWill' : 'will';
    q[hp] = Math.max(0,i16(q[hp] - amount));
    if (q[hp] === 0) q.result = isPlayer ? 1 : 2;
    else {
      q[will] = Math.max(0,i16(q[will] - amount));
      if (q[will] === 0) q.result = isPlayer ? 4 : 3;
    }
  };
  q.playerCritRate = q.pCritFlag === 0 ? 3 : 6;
  for (;;) {
    snap('playerStart');
    let pick; do {
      pick = choose(q.turnIndex,{hp:q.hp,mp:q.mp,will:q.will,opponentHp:q.eHp,opponentMp:q.eMp,opponentWill:q.eWill});
      if (pick !== 0 && pick !== 1) throw new RangeError('invalid action');
      answers.push({round:q.turnIndex,choice:pick});
    } while (pick === 1 && q.mp < 10);
    q.pAction = pick + 1;
    snap('pChoice'); // after original inc, before its stores have different staging
    if (pick === 0) hit(q.pSkill,q.eSkill,q.playerCritRate,q.pAtk,q.eDef,true);
    else {
      if (!q.freePlayerMagic) q.mp -= 10;
      hit(q.pMSkill,q.eMSkill,q.playerCritRate,q.pMAtk,q.eMDef,true);
    }
    snap('drawPanel');
    if (q.result) break;
    snap('enemyStart');
    const denominator = i16(q.eHp + q.eMp);
    const ratio = denominator === 0 ? 100 : div(q.eMp * 100, denominator);
    const eMagic = ratio >= range(1,100) && q.eMp >= 10;
    q.eAction = eMagic ? 2 : 1;
    snap('eChoice');
    if (eMagic) {
      q.eMp -= 10;
      hit(q.eMSkill,q.pMSkill,q.eCrit,q.eMAtk,q.pMDef,false);
    } else {
      hit(q.eSkill,q.pSkill,q.eCrit,q.eAtk,q.pDef,false);
    }
    snap('drawPanel');
    if (q.result) break;
    snap('nextTurn');
    q.turnIndex++;
    if (q.turnIndex >= 10) break;
  }
  snap('endTurns');
  q.winner = q.result === 0 ? (q.hp >= q.eHp ? 1 : 2) : ([1,4].includes(q.result) ? 1 : 2);
  snap('winner');
  return {output:q,stages,draws,answers};
}
module.exports = {simulateMartialBattle};
