'use strict';
const el=id=>document.getElementById(id);
const names=['','玩家','赫魯斯特‧海姆曼','邦邦‧比澤羅','卡爾‧霍克斯','米亞','達姆達姆','法蘭蘇瓦‧摩雷','唐＝雷歐‧強納生','塔歐‧蘭方','卡達納‧泰拉','娜塔夏‧朵蘭普秀','莎拉姆‧納席爾','陳‧克隆','珍妮佛‧女王','巴斯魯‧哈魯巴魯','劍士雷夫德魯','安妮塔‧卡山多拉','溫蒂‧拉克西斯'];
const player={hp:140,mp:40,will:300,pSkill:185,pAtk:160,pDef:95,pMSkill:145,pMAtk:140,pMDef:70,pCritFlag:0,freePlayerMagic:0,warrior:440,magic:355,gold:2440,bagSpace:true,butlerRelation:20};
const rivalWords=Object.fromEntries(Array.from({length:18},(_,i)=>[(0x8ae5+i*2).toString(16).toUpperCase(),[140,40,95,55,65,45,55,50,45][i%9]]));
let seed=1,choices=[];
class Waiting extends Error{constructor(state){super('choice');this.state=state;}}
function action(state){let next=0;return ctx=>{if(next===state.length)throw new Waiting(ctx);return state[next++];};}
function render(){
 const a=el('attack'),m=el('magic');a.disabled=m.disabled=true;
 try{
  const r=PM2Core.simulateMartialTournament({seed,selector:1,rivalWords,player,choose:action(choices)});
  el('state').textContent='本屆結束';
  el('panel').textContent='';
  el('results').hidden=false;
  el('award').textContent='勝場 '+r.wins+'｜餘額 '+r.award.gold+'G｜'+(r.award.place===1?'冠軍':r.award.place===2?'亞軍':'未進決賽');
  el('history').replaceChildren(...r.stages.map(s=>{const li=document.createElement('li');li.textContent='第 '+s.stage+' 輪：'+s.games.map(g=>names[g.winner]).join('、');return li;}));
 }catch(e){
  if(!(e instanceof Waiting)){el('state').textContent='無法繼續：'+e.message;throw e;}
  const p=e.state;
  el('results').hidden=true;
  el('state').textContent='第 '+p.stage+' 輪・第 '+(p.turn+1)+' 回合｜對手：'+names[p.opponent];
  el('panel').textContent='我方 HP '+p.hp+'｜MP '+p.mp+'｜意志 '+p.will+'　對手 HP '+p.opponentHp+'｜MP '+p.opponentMp+'｜意志 '+p.opponentWill;
  a.disabled=false;m.disabled=p.mp<10;
 }
}
el('start').onclick=()=>{seed=Number(el('seed').value);if(!Number.isInteger(seed)||seed<0||seed>4294967295){el('state').textContent='請輸入 0 到 4294967295 的整數。';return;}choices=[];render();};
el('attack').onclick=()=>{choices.push(0);render();};
el('magic').onclick=()=>{choices.push(1);render();};
