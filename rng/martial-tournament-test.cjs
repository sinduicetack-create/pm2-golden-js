'use strict';
const {simulateMartialTournament}=require('./martial-tournament.cjs');
const {next}=require('./core.cjs');
const assert=require('node:assert/strict');
const r=Object.fromEntries(Array.from({length:18},(_,i)=>[(0x8ae5+i*2).toString(16).toUpperCase(),200]));
const p={hp:600,mp:20,will:500,pSkill:460,pAtk:610,pDef:190,pMSkill:160,pMAtk:190,pMDef:185,pCritFlag:0,freePlayerMagic:0,warrior:700,magic:535,gold:2440,bagSpace:true,butlerRelation:0};
let wins=0,losses=0,npcGames=0,playerGames=0;
for(let seed=0;seed<50;seed++)for(const player of [p,{...p,hp:50,will:20,pSkill:0,pAtk:0,pDef:0,pMSkill:0,pMAtk:0,pMDef:0}]){
 const x=simulateMartialTournament({seed,selector:seed%3,rivalWords:r,player,choose:({turn,mp})=>(turn%2===1&&mp>=10?1:0)});
 assert.deepEqual(x.stages.map(s=>s.games.length),[8,4,2,1]);
 const g=x.stages.flatMap(s=>s.games);
 npcGames+=g.filter(q=>q.kind==='npc').length;
 playerGames+=g.filter(q=>q.kind==='player').length;
 assert.equal(x.wins,g.filter(q=>q.kind==='player'&&q.winner===1).length);
 assert.equal(x.award.gold,2440+g.filter(q=>q.kind==='player').reduce((a,b)=>a+b.bonus,0)+x.award.bonus);
 for(let i=1;i<g.length;i++)assert.equal(g[i].seedBefore,g[i-1].seedAfter);
 let final=seed;for(let i=0;i<80+x.npcDraws+x.playerDraws;i++)final=next(final);
 assert.equal(x.seed,final);
 if(x.placement.champion===1){assert.equal(x.wins,4);assert.equal(x.award.bonus,3000);wins++}
 if(x.wins===0){assert.notEqual(x.placement.champion,1);assert.equal(x.award.noWinsField,5);losses++}
}
assert(wins&&losses);
console.log(`100 complete standalone JS tournaments, ${playerGames} player fights, ${npcGames} NPC fights; ${wins} champions / ${losses} opening losses`);
