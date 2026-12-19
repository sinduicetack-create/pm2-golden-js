'use strict';
const assert = require('node:assert/strict');
const {simulateMartialBattle} = require('./martial-battle.cjs');
const {rows} = require('./martial-battle-oracle.json');
const fields = ['hp','mp','will','eHp','eMp','eWill','result','turnIndex','physicalTotal','magicTotal','playerCritRate'];
let n=0,stageCount=0,drawCount=0,results={};
for(const [idx,r] of rows.entries()){
  let d=0,p=0;
  const got=simulateMartialBattle(r.input,()=>r.choices[p++]??0,()=>r.draws[d++]?.raw);
  assert.deepEqual(got.draws,r.draws.map(({round,raw})=>({round,raw})),String(idx));
  assert.deepEqual(got.answers,r.answers,String(idx));
  assert.equal(got.stages.length,r.observations.length,String(idx));
  for(const [j,x] of got.stages.entries()){
    const ref=r.observations[j];
    const check = [...fields,...(['drawPanel','nextTurn'].includes(x.type)?['hitFlag','blocked','scoreA','scoreB','pDamage','eDamage','pAction','eAction']:[]),...(x.type==='winner'?['winner']:[])];
    assert.equal(x.type,ref.type,`${idx}:${j}`);
    for(const k of check){assert.equal(x[k]??0,ref[k],`${idx}:${j}:${x.type}:${k}`);}
    stageCount++;
  }
  for(const k of [...fields,'winner'])assert.equal(got.output[k],r.output[k],`${idx}:output:${k}`);
  n++;drawCount+=d;
  results[r.output.result]=(results[r.output.result]??0)+1;
}
console.log({n,stageCount,drawCount,results});
