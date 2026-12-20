'use strict';
const {openBracket,stagePairs,recordStage,matchPurse,ceremony}=require('./martial-full-bracket.cjs');
const {fighterForNpc,simulateNpcBout}=require('./martial-npc-battle.cjs');
const {simulateMartialBattle}=require('./martial-battle.cjs');
const {next}=require('./core.cjs');
const {i16}=require('./win16-width.cjs');

function simulateMartialTournament({seed,selector=0,rivalWords,player,choose,observe,priorNpcCritScratch=0}){
 if(typeof choose!=='function')throw new TypeError('player strategy/choices required');
 if(!Number.isInteger(priorNpcCritScratch))throw new TypeError('invalid persisted NPC critical scratch');
 const open=openBracket(seed,selector);
 let entrants=open.slots, state=open.state, scratch=priorNpcCritScratch, placement;
 let gold=player.gold, wins=0, physicalTotal=0, magicTotal=0, npcDraws=0, playerDraws=0;
 const stages=[];
 const raw=()=>{state=next(state);playerDraws++;return (state>>>16)&32767;};
 for(let stage=1;stage<=4;stage++){
  const games=stagePairs(entrants).map((ids,i)=>{
   const [left,right]=ids, pairNumber=i+1, before=state;
   if(left!==1&&right!==1){
    const n=simulateNpcBout({left:fighterForNpc(left,rivalWords),right:fighterForNpc(right,rivalWords),seed:state,leftCritScratch:scratch});
    state=n.seed;npcDraws+=n.drawCount;
    return {ids,pairNumber,kind:'npc',winner:n.winnerId,draws:n.drawCount,seedBefore:before,seedAfter:state,result:n.result};
   }
   const id=left===1?right:left, opp=fighterForNpc(id,rivalWords);
   const start={...player,physicalTotal,magicTotal,eHp:opp.hp,eMp:opp.mp,eWill:opp.will,eSkill:opp.skill,
    eAtk:opp.attack,eDef:opp.defense,eMSkill:opp.magicSkill,eMAtk:opp.magicAttack,eMDef:opp.magicDefense,eCrit:opp.crit};
   let repeat=0,lastTurn=-1;
   const duel=simulateMartialBattle(start,(turn,roundState)=>{
    repeat=turn===lastTurn?repeat+1:0;lastTurn=turn;
    if(repeat>32)throw new Error('player strategy repeated an unavailable move');
    return choose({stage,pairNumber,opponent:id,turn,...roundState});
   },raw,observe?frame=>observe({stage,pairNumber,opponent:id,frame}):undefined);
   const q=duel.output;
   scratch=q.playerCritRate;
   physicalTotal=q.physicalTotal;magicTotal=q.magicTotal;
   const won=q.winner===1;
   const pay=matchPurse({gold,won,playerWarrior:player.warrior,playerMagic:player.magic,opponentWarrior:i16(opp.skill+opp.attack+opp.defense),opponentMagic:i16(opp.magicSkill+opp.magicAttack+opp.magicDefense)});
   gold=pay.gold;wins+=pay.victoriesAdded;
   return {ids,pairNumber,kind:'player',opponent:id,winner:won?1:id,draws:duel.draws.length,seedBefore:before,seedAfter:state,result:q.result,bonus:pay.bonus};
  });
  const step=recordStage(entrants,games.map(g=>g.winner));
  entrants=step.nextEntrants;placement=step.placement;
  stages.push({stage,games});
 }
 const result=ceremony({...placement,gold,wins,physicalDamage:physicalTotal,magicDamage:magicTotal,warrior:player.warrior,magic:player.magic,
  bagSpace:player.bagSpace,noWinsField:player.butlerRelation});
 return {initial:open.slots,stages,placement,seed:state,leftCritScratch:scratch,wins,npcDraws,playerDraws,physicalTotal,magicTotal,award:result};
}
module.exports={simulateMartialTournament};
