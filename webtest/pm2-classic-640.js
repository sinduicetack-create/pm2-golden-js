'use strict';
(function(){
 if(new URLSearchParams(location.search).get('mode')==='legacy'||globalThis.PM2_QA)return;

 const EN_MONTHS=['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const EN_WEEK=['sun','mon','tue','wed','thu','fri','sat'];
 const ZH_WEEK=['日','一','二','三','四','五','六'];

 // Pm2icon.dat (480x224 = 15 cols x 7 rows of 32x32 icons)
 const ICON_MAP={
  science:[8,3],poetry:[9,3],theology:[10,3],strategy:[11,3],sword:[12,3],combat:[13,3],magic:[14,3],
  etiquette:[0,4],painting:[1,4],dance:[2,4],
  housework:[3,4],nursery:[4,4],job34:[5,4],farm:[6,4],church:[10,3],job37:[7,4],job38:[8,4],
  hairdresser:[9,4],job39:[10,4],job40:[11,4],job41:[12,4],job42:[13,4],job43:[14,4],job44:[0,5],nightclub:[1,5],
  'expedition-east':[2,5],'expedition-west':[7,6],'expedition-south':[8,6],'expedition-north':[9,6],
  free:[3,5],'travel-spring':[4,5],'travel-summer':[4,5],'travel-autumn':[4,5],'travel-winter':[4,5]
 };
 const COURSE_IDS=['science','poetry','theology','strategy','sword','combat','magic','etiquette','painting','dance'];
 const COURSE_DESC={
  science:'自然科學：提升智力、學習理性思考。',
  poetry:'詩詞：培養感受力、氣質與藝術修養。',
  theology:'神學：以信仰為基礎，提升智力、信仰與抗魔。',
  strategy:'軍事：學習戰術，提升戰鬥技術與智力。',
  sword:'劍術：鍛鍊劍技，提升戰鬥技術與攻擊能力。',
  combat:'格鬥術：徒手格鬥訓練，提升體力、戰鬥與防禦。',
  magic:'魔法：學習魔法技術與魔法能力。',
  etiquette:'禮儀：培養優雅氣質與禮儀表現。',
  painting:'繪畫：磨練藝術修養與感受力。',
  dance:'舞蹈：鍛鍊體力、魅力與藝術修養。'
 };
 const ERRANTRY_LIST=[
  {key:'expedition-east',name:'東部',sub:'森林地帶',desc:'前往東部森林地帶進行武者修行。'},
  {key:'expedition-west',name:'西部',sub:'沙漠地帶',desc:'前往西部沙漠地帶進行武者修行。'},
  {key:'expedition-south',name:'南部',sub:'水鄉地帶',desc:'前往南部水鄉地帶進行武者修行。'},
  {key:'expedition-north',name:'北部',sub:'冰山地帶',desc:'前往北部冰山地帶進行武者修行。'}
 ];
 const TIER_NAMES=['','初級','中級','上級','專家'];

 const ACTIVITY_STATS={
 science:[['智力','intelligence',999],['信仰','faith',999],['抗魔能力','magicDefenseHidden',100],['疲勞','stress',100]],
 poetry:[['氣質','temperament',999],['感受','sense',999],['藝術修養','artHidden',100],['疲勞','stress',100]],
 theology:[['智力','intelligence',999],['信仰','faith',999],['抗魔能力','magicDefenseHidden',100],['疲勞','stress',100]],
 strategy:[['智力','intelligence',999],['戰鬥技術','fightHidden',100],['防禦能力','defenseHidden',100],['疲勞','stress',100]],
 sword:[['戰鬥技術','fightHidden',100],['攻擊能力','swordHidden',100],['腕力','strength',999],['疲勞','stress',100]],
 combat:[['體力','stamina',999],['戰鬥技術','fightHidden',100],['防禦能力','defenseHidden',100],['疲勞','stress',100]],
 magic:[['魔法技術','magicHidden',100],['魔法能力','magicPowerHidden',100],['抗魔能力','magicDefenseHidden',100],['疲勞','stress',100]],
 etiquette:[['氣質','temperament',999],['禮儀表現','mannerHidden',100],['談話技巧','conversationHidden',100],['疲勞','stress',100]],
 painting:[['感受','sense',999],['藝術修養','artHidden',100],['氣質','temperament',999],['疲勞','stress',100]],
 dance:[['體力','stamina',999],['魅力','charm',999],['藝術修養','artHidden',100],['疲勞','stress',100]],
 housework:[['掃地洗衣','cleaningHidden',100],['烹飪技巧','cookingHidden',100],['待人接物','serviceHidden',100],['疲勞','stress',100]],
 nursery:[['道德','moral',999],['感受','sense',999],['待人接物','serviceHidden',100],['疲勞','stress',100]],
 job34:[['掃地洗衣','cleaningHidden',100],['待人接物','serviceHidden',100],['魅力','charm',999],['疲勞','stress',100]],
 farm:[['體力','stamina',999],['腕力','strength',999],['氣質','temperament',999],['疲勞','stress',100]],
 church:[['信仰','faith',999],['道德','moral',999],['罪孽','sin',999],['疲勞','stress',100]],
 job37:[['烹飪技巧','cookingHidden',100],['待人接物','serviceHidden',100],['戰鬥技術','fightHidden',100],['疲勞','stress',100]],
 job38:[['體力','stamina',999],['腕力','strength',999],['氣質','temperament',999],['疲勞','stress',100]],
 hairdresser:[['感受','sense',999],['魅力','charm',999],['藝術修養','artHidden',100],['疲勞','stress',100]],
 nightclub:[['魅力','charm',999],['談話技巧','conversationHidden',100],['道德','moral',999],['疲勞','stress',100]]
};
const uiCache={disc:null,art:null,overlays:null,faces:new Map(),iconCanvas:null,roomKey:'',roomPic:null,portraitKey:'',portraitPic:null,endingKey:''};
let activeSpecialReply=null;
 const sched={active:false,slots:[],slotIndex:0,periods:[],step:'category',page:0,hoverDesc:''};
 let subMode='hub'; // 'hub' | 'status' | 'schedule' | 'talk-root' | 'talk-sub' | 'talk-allow'
 let lastFatherLine='';
 let lastState=null;
 let activityState=null;
 let rafCopy=0;

 const $=id=>document.getElementById(id);

 function weekdayIndex(d){
  if(!d)return 0;
  const prev=d.year-1;
  const leap=y=>(y-1)%400===0||((y-1)%100!==0&&y%4===0);
  const lens=[31,28,31,30,31,30,31,31,30,31,30,31];
  const ord=lens.slice(0,d.month-1).reduce((a,b)=>a+b,d.day)+Number(d.month>2&&leap(d.year));
  return (prev+Math.floor(prev/4)-Math.floor(prev/100)+Math.floor(prev/400)+ord)%7;
 }
 function monthDays(y,m){
  if(m===2)return ((y%4===0&&y%100!==0)||y%400===0)?29:28;
  return [0,31,28,31,30,31,30,31,31,30,31,30,31][m]||30;
 }
 function remainingPeriods(s){
  const len=monthDays(s.date.year,s.date.month);
  const out=[];
  let lo=s.date.day+(s.date.day===2&&s.date.month===1&&s.date.year===1210?1:0);
  if(lo>len)return [];
  while(lo<=len&&out.length<3){
   const hi=out.length===2?len:Math.min(len,lo+9);
   out.push({lo,hi});
   lo=hi+1;
  }
  return out;
 }

 function drawPic(canvas,pic){
  if(!canvas||!pic)return;
  if(canvas.width!==pic.width||canvas.height!==pic.height){canvas.width=pic.width;canvas.height=pic.height;}
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,pic.width,pic.height);
  ctx.putImageData(new ImageData(pic.rgba,pic.width,pic.height),0,0);
 }

 function drawIcon(canvas,key){
  if(!canvas)return;
  canvas.width=32;canvas.height=32;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,32,32);
  const pos=ICON_MAP[key];
  if(!pos||!uiCache.iconCanvas){
   ctx.fillStyle='#4a2020';ctx.fillRect(0,0,32,32);
   ctx.strokeStyle='#c99';ctx.strokeRect(1,1,30,30);
   return;
  }
  ctx.drawImage(uiCache.iconCanvas,pos[0]*32,pos[1]*32,32,32,0,0,32,32);
 }

 function drawGuardianStar(canvas,sign){
  if(!canvas)return;
  canvas.width=32;canvas.height=32;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,32,32);
  if(!uiCache.iconCanvas)return;
  const idx=Number.isInteger(sign)?Math.max(0,Math.min(9,sign)):0;
  const col=idx<3?12+idx:idx-3;
  const row=idx<3?5:6;
  ctx.drawImage(uiCache.iconCanvas,col*32,row*32,32,32,0,0,32,32);
 }

 async function loadFaceInto(canvas,id){
  if(!canvas)return;
  const disc=globalThis.PM2Bridge?.getDisc?.();
  if(!disc?.faceById)return;
  let pic=uiCache.faces.get(id);
  if(pic===undefined){
   pic=await disc.faceById(id).catch(()=>null);
   uiCache.faces.set(id,pic);
  }
  if(pic)drawPic(canvas,pic);
 }

 async function ensureUiArt(disc){
  if(!disc||uiCache.disc===disc)return;
  uiCache.disc=disc;
  uiCache.faces.clear();
  uiCache.roomKey='';
  uiCache.portraitKey='';
  if(typeof disc.uiArt==='function'){
   const art=await disc.uiArt().catch(()=>null);
   if(uiCache.disc!==disc)return;
   uiCache.art=art;
   if(art?.pm2icon){
    const c=document.createElement('canvas');
    c.width=art.pm2icon.width;c.height=art.pm2icon.height;
    c.getContext('2d').putImageData(new ImageData(art.pm2icon.rgba,art.pm2icon.width,art.pm2icon.height),0,0);
    uiCache.iconCanvas=c;
   }
   if(art?.fxclnd)drawPic($('s640Fxclnd'),art.fxclnd);
   if(art?.fxprof)drawPic($('s640Fxprof'),art.fxprof);
   if(art?.fxcmnd)drawPic($('s640Fxcmnd'),art.fxcmnd);
   if(art?.fxschd)drawPic($('s640Fxschd'),art.fxschd);
  }
  if(typeof disc.roomOverlays==='function'){
   const ov=await disc.roomOverlays().catch(()=>null);
   if(uiCache.disc===disc)uiCache.overlays=ov;
  }
  if(lastState)renderStage(lastState);
 }

 async function syncRoomAndDaughter(s){
  const disc=globalThis.PM2Bridge?.getDisc?.();
  if(!disc||!s)return;
  const rKey=(s.date?.month||1)+':'+(disc===uiCache.disc);
  if(uiCache.roomKey!==rKey&&typeof disc.roomArt==='function'){
   uiCache.roomKey=rKey;
   const pic=await disc.roomArt(s).catch(()=>null);
   if(pic&&uiCache.disc===disc){
    uiCache.roomPic=pic;
    drawPic($('s640Room'),pic);
   }
  }
  // Seasonal vase flower (H001=Spring, H002=Summer, H003=Autumn, H004=Winter) & Wall painting (P001..P006)
  if(uiCache.overlays){
   const m=s.date?.month||1;
   const seasonIdx=(m>=3&&m<=5)?0:(m>=6&&m<=8)?1:(m>=9&&m<=11)?2:3;
   const fl=uiCache.overlays.flowers?.[seasonIdx];
   if(fl)drawPic($('s640Flower'),fl);
   const pIdx=Math.max(1,Math.min(6,typeof Journey.computeWallPainting==='function'?Journey.computeWallPainting(s):1))-1;
   const wp=uiCache.overlays.paintings?.[pIdx];
   if(wp)drawPic($('s640WallPainting'),wp);
  }
  const id=s.outfit??43;
  // HARD SAFETY BOUNDARY: never render outfit 51 bare sprite
  if(id===51)return;
  const app=Journey.appearance(s);
  const pose=app?.pose??'standing';
  const form=app?.form??'medium';
  const pKey=id+':'+s.age+':'+form+':'+pose;
  if(uiCache.portraitKey!==pKey){
   uiCache.portraitKey=pKey;
   const pic=await (pose==='standing'?disc.portraitArt(id,s.age,form):disc.specialPortrait(pose,s.age)).catch(()=>null);
   if(pic&&uiCache.disc===disc){
    uiCache.portraitPic=pic;
    drawPic($('s640Daughter'),pic);
   }
  }
 }

 function fitStage(){
  const frame=$('pm2-frame'),stage=$('pm2Stage640');
  if(!frame||!stage)return;
  const r=frame.getBoundingClientRect();
  if(r.width<=0||r.height<=0)return;
  const scale=Math.min(r.width/640,r.height/480);
  stage.style.transform='scale('+scale+')';
 }

 function renderCalendarAndProfile(s){
  if(!s)return;
  const d=s.date||{year:1210,month:1,day:2};
  const wk=weekdayIndex(d);
  $('s640Year').textContent=String(d.year);
  $('s640Month').textContent=EN_MONTHS[d.month]+' '+d.month;
  $('s640Week').textContent=EN_WEEK[wk]+' '+ZH_WEEK[wk];
  $('s640Day').textContent=String(d.day);

  $('s640ParentName').textContent=s.parent||'家長';
  $('s640DaughterName').textContent=s.daughter||'女兒';
  $('s640Age').textContent=String(s.age??10);
  $('s640Gold').textContent=String(s.gold??0);
  drawGuardianStar($('s640Star'),s.sign??0);

  const app=Journey.appearance(s);
  $('s640DietLabel').textContent='普通飲食';
  $('s640Height').textContent=String(Math.round((app.height??14400)/100));
  $('s640Weight').textContent=String(Math.round((app.weight??3600)/100));
  $('s640Bust').textContent=String(Math.round((app.bust??7200)/100));
  $('s640Waist').textContent=String(Math.round((app.waist??5200)/100));
  $('s640Hip').textContent=String(Math.round((app.hip??7400)/100));
 }

 function makeStatBoxRows(container,rows,isBlue){
  container.replaceChildren(...rows.map(([label,val,max])=>{
   const v=Math.max(0,Number(val??0));
   const pct=Math.max(0,Math.min(100,(v/(max||100))*100));
   const row=document.createElement('div');
   row.className='s640-stat-row'+(isBlue?' is-blue':'');
   const name=document.createElement('span');name.className='s640-stat-name';name.textContent=label;
   const num=document.createElement('span');num.className='s640-stat-num';num.textContent=String(Math.round(v));
   const bar=document.createElement('span');bar.className='s640-stat-bar';
   const fill=document.createElement('span');fill.className='s640-stat-fill';fill.style.width=pct.toFixed(1)+'%';
   bar.append(fill);
   row.append(name,num,bar);
   return row;
  }));
 }

 function renderStatusOverlay(s){
  const wrap=$('s640StatusLayer');
  const open=subMode==='status'&&s?.phase==='plan'&&!activityState;
  wrap.hidden=!open;
  if(!open||!s)return;
  const rt=typeof Journey.ratings==='function'?Journey.ratings(s):[s.warrior??0,s.magic??0,s.social??0,s.housework??0];
  makeStatBoxRows($('s640StatBasic'),[
   ['體力',s.stamina,999],['腕力',s.strength,999],['智力',s.intelligence,999],
   ['氣質',s.temperament,999],['魅力',s.charm,999],['道德',s.moral,999],
   ['信仰',s.faith,999],['罪孽',s.sin,999],['感受',s.sense,999],['疲勞',s.stress,100]
  ],false);
  makeStatBoxRows($('s640StatCombat'),[
   ['戰鬥技術',s.fightHidden,100],['攻擊能力',s.swordHidden,100],['防禦能力',s.defenseHidden??0,100],
   ['魔法技術',s.magicHidden,100],['魔法能力',s.magicPowerHidden,100],['抗魔能力',s.magicDefenseHidden,100]
  ],true);
  makeStatBoxRows($('s640StatRatings'),[
   ['戰士評價',rt[0],999],['魔法評價',rt[1],999],['社交評價',rt[2],999],['家事評價',rt[3],999]
  ],false);
  makeStatBoxRows($('s640StatSkills'),[
   ['禮儀表現',s.mannerHidden,100],['藝術修養',s.artHidden??s.art,100],['談話技巧',s.conversationHidden,100],
   ['烹飪技巧',s.cookingHidden,100],['掃地洗衣',s.cleaningHidden,100],['待人接物',s.serviceHidden,100]
  ],true);
 }

 function openGoldMenu(rect,items){
  const menu=$('s640GoldMenu');
  menu.hidden=false;
  menu.style.left=rect[0]+'px';
  menu.style.top=rect[1]+'px';
  menu.style.width=rect[2]+'px';
  menu.style.minHeight=rect[3]+'px';
  menu.replaceChildren(...items.map(it=>{
   const b=document.createElement('button');
   b.type='button';
   b.className='s640-gold-item';
   b.textContent=it.label;
   b.disabled=!!it.disabled;
   b.onclick=it.onClick;
   return b;
  }));
 }
 function hideGoldMenu(){$('s640GoldMenu').hidden=true;}

 function renderTalkLayer(s){
  const talkBox=$('s640TalkDialogue');
  const faceWrap=$('s640TalkFaceWrap');
  const replayBtn=$('s640VoiceReplay');
  talkBox.hidden=true;faceWrap.hidden=true;replayBtn.hidden=true;
  if(!s||activityState)return;

  if(s.phase==='father-talk'){
   if(!['talk-root','talk-sub','talk-allow'].includes(subMode))subMode='talk-root';
   const given=s.fatherAllowanceDate===Journey.dayKey(s);
   const amt=Journey.allowanceAmount(s.age);
   if(subMode==='talk-root'){
    openGoldMenu([481,221,78,90],[
     {label:'父女談話',onClick:()=>{subMode='talk-sub';renderStage(s);}},
     {label:'給零用錢',disabled:given||s.gold<amt,onClick:()=>{subMode='talk-allow';renderStage(s);}},
     {label:'說　　教',onClick:()=>{globalThis.PM2TalkVoice?.arm?.();globalThis.PM2Bridge.takeAction('father-reprimand');}},
     {label:'取　　消',onClick:()=>{subMode='hub';globalThis.PM2Bridge.takeAction('back');}}
    ]);
   }else if(subMode==='talk-sub'){
    talkBox.hidden=false;
    talkBox.style.left='34px';talkBox.style.top='331px';talkBox.style.width='307px';talkBox.style.height='97px';
    $('s640TalkText').textContent='要談論有關什麼的話題？';
    $('s640TalkContinue').hidden=true;
    openGoldMenu([481,221,78,110],[
     {label:'最近情況',onClick:()=>{globalThis.PM2TalkVoice?.arm?.();globalThis.PM2Bridge.takeAction('father-recent');}},
     {label:'學習狀況',onClick:()=>{globalThis.PM2TalkVoice?.arm?.();globalThis.PM2Bridge.takeAction('father-study');}},
     {label:'其他話題',onClick:()=>{globalThis.PM2TalkVoice?.arm?.();globalThis.PM2Bridge.takeAction('father-other');}},
     {label:'取　　消',onClick:()=>{subMode='talk-root';renderStage(s);}}
    ]);
   }else if(subMode==='talk-allow'){
    talkBox.hidden=false;
    talkBox.style.left='34px';talkBox.style.top='331px';talkBox.style.width='307px';talkBox.style.height='97px';
    $('s640TalkText').textContent='要給零用錢嗎？（'+amt+'G）';
    $('s640TalkContinue').hidden=true;
    openGoldMenu([481,221,78,70],[
     {label:'給　　她',onClick:()=>{globalThis.PM2TalkVoice?.arm?.();globalThis.PM2Bridge.takeAction('father-allowance');}},
     {label:'不　　給',onClick:()=>{subMode='talk-root';renderStage(s);}}
    ]);
   }
  }else if(s.phase==='father-reply'){
   hideGoldMenu();
   talkBox.hidden=false;faceWrap.hidden=false;
   talkBox.style.left='162px';talkBox.style.top='331px';talkBox.style.width='243px';talkBox.style.height='117px';
   faceWrap.style.left='417px';faceWrap.style.top='331px';faceWrap.style.width='109px';faceWrap.style.height='116px';
   const r=s.fatherReply||{};
   const summary=r.kind==='allowance'?'零用錢 '+r.amount+'G，疲勞 −'+r.relief+'。':r.gain?'親子關係 '+(r.gain>0?'+':'')+r.gain+'。':'';
   $('s640TalkText').textContent=(lastFatherLine?lastFatherLine+'\n':'')+summary;
   $('s640TalkContinue').hidden=false;
   $('s640TalkContinue').onclick=()=>{subMode='hub';lastFatherLine='';globalThis.PM2Bridge.takeAction('back');};
   if(Journey.voiceCue(r)&&globalThis.PM2Bridge?.getDisc?.()){
    replayBtn.hidden=false;
    replayBtn.onclick=()=>globalThis.PM2TalkVoice?.replay?.();
   }
   void loadFaceInto($('s640TalkFace'),s.age<14?18:37);
  }
 }

 function renderScheduleCalendarGrid(s){
  const grid=$('s640CalCells');
  const d=s.date||{year:1210,month:1,day:2};
  $('s640CalHeader').textContent=d.year+'   '+EN_MONTHS[d.month]+' '+d.month;
  const total=monthDays(d.year,d.month);
  const firstWk=weekdayIndex({year:d.year,month:d.month,day:1});
  const dayJob=new Map();
  sched.periods.forEach((p,idx)=>{
   const k=sched.slots[idx];
   if(!k)return;
   for(let day=p.lo;day<=p.hi;day++)dayJob.set(day,k);
  });
  const nodes=[];
  for(let i=0;i<firstWk;i++){
   const empty=document.createElement('div');empty.className='s640-cal-cell empty';nodes.push(empty);
  }
  for(let day=1;day<=total;day++){
   const cell=document.createElement('div');cell.className='s640-cal-cell';
   const job=dayJob.get(day);
   if(job){
    const ic=document.createElement('canvas');ic.className='s640-cal-icon';
    drawIcon(ic,job);
    cell.append(ic);
   }
   const num=document.createElement('span');num.className='s640-cal-num';num.textContent=String(day);
   cell.append(num);
   nodes.push(cell);
  }
  grid.replaceChildren(...nodes);
 }

 function pickSlot(s,key){
  sched.slots[sched.slotIndex]=key;
  sched.slotIndex++;
  if(sched.slotIndex>=sched.periods.length){
   sched.step='confirm';
  }else{
   sched.step='category';
  }
  sched.hoverDesc='';
  renderScheduleLayer(s);
 }

 function renderPickerGrid(s,items,startRowOffset){
  const grid=$('s640PickerGrid');
  grid.hidden=false;
  const rowsY=[109,157,205,253,301];
  const colsX=[370,506];
  grid.replaceChildren(...items.slice(0,10).map((it,idx)=>{
   const col=idx%2,row=startRowOffset+Math.floor(idx/2);
   const btn=document.createElement('button');
   btn.type='button';
   btn.className='s640-pick-btn'+(it.disabled?' locked':'');
   btn.style.left=colsX[col]+'px';
   btn.style.top=(rowsY[row]??301)+'px';
   btn.disabled=!!it.disabled;
   const ic=document.createElement('canvas');ic.className='s640-pick-icon';
   drawIcon(ic,it.key);
   const txt=document.createElement('span');txt.className='s640-pick-txt';
   const title=document.createElement('b');title.textContent=it.name;
   const sub=document.createElement('small');sub.textContent=it.sub||'';
   txt.append(title,sub);
   btn.append(ic,txt);
   btn.onmouseenter=()=>{sched.hoverDesc=it.desc||'';$('s640ButlerText').textContent=it.desc||it.name;};
   btn.onclick=()=>pickSlot(s,it.key);
   return btn;
  }));
 }

 function renderScheduleLayer(s){
  const wrap=$('s640ScheduleLayer');
  const open=subMode==='schedule'&&s?.phase==='plan'&&!activityState;
  wrap.hidden=!open;
  $('s640PickerGrid').hidden=true;
  if(!open||!s)return;

  renderScheduleCalendarGrid(s);
  void loadFaceInto($('s640ButlerFace'),50);

  if(sched.step==='category'){
   $('s640ButlerText').textContent=sched.hoverDesc||('行程表的安排\n本月小姐的行程是？（第 '+(sched.slotIndex+1)+' 次）');
   openGoldMenu([481,221,78,110],[
    {label:'上課學習',onClick:()=>{sched.step='class';sched.page=0;renderScheduleLayer(s);}},
    {label:'打工賺錢',onClick:()=>{sched.step='job';sched.page=0;renderScheduleLayer(s);}},
    {label:'武者修行',disabled:!globalThis.PM2Bridge?.getDisc?.(),onClick:()=>{sched.step='errantry';renderScheduleLayer(s);}},
    {label:'休　　息',onClick:()=>{sched.step='rest';renderScheduleLayer(s);}},
    {label:'取　　消',onClick:()=>{
     if(sched.slotIndex>0){sched.slotIndex--;sched.slots.pop();renderScheduleLayer(s);}
     else{subMode='hub';hideGoldMenu();renderStage(s);}
    }}
   ]);
  }else if(sched.step==='class'){
   hideGoldMenu();
   $('s640ButlerText').textContent=sched.hoverDesc||'要讓小姐學習什麼呢？';
   const items=COURSE_IDS.map(id=>{
    const c=Journey.course(id,s.log||[]);
    const tier=TIER_NAMES[c?.level||1]||'初級';
    return {key:id,name:Journey.courseNames[id]||id,sub:tier+' '+(c?.fee??30)+'G',desc:COURSE_DESC[id]||'',disabled:false};
   });
   renderPickerGrid(s,items,0);
  }else if(sched.step==='job'){
   hideGoldMenu();
   $('s640ButlerText').textContent=sched.hoverDesc||'要讓她做什麼工作呢？';
   const unlocked=Journey.jobMenu(s.age);
   const items=unlocked.map(row=>{
    const rate=row.paid?Journey.jobRate(row.key,s[row.experienceKey]??0):0;
    return {key:row.key,name:row.name,sub:rate+'G',desc:row.name+'：日薪 '+rate+'G。',disabled:false};
   });
   renderPickerGrid(s,items,items.length<=6?2:0);
  }else if(sched.step==='errantry'){
   hideGoldMenu();
   $('s640ButlerText').textContent=sched.hoverDesc||'出發前去武者修行。\n「武者修行的目的地是哪裡？」';
   renderPickerGrid(s,ERRANTRY_LIST,2);
  }else if(sched.step==='rest'){
   hideGoldMenu();
   $('s640ButlerText').textContent=sched.hoverDesc||'要怎麼樣的休息呢？';
   const rests=[{key:'free',name:'自由行動',sub:'0G',desc:'讓女兒自由行動，減輕疲勞。'}];
   const opts=Journey.restOptions?Journey.restOptions(s):[];
   const vac=opts.find(k=>k.startsWith('travel-'));
   if(vac){
    const fee=Journey.vacationFee?Journey.vacationFee(s):100;
    rests.push({key:vac,name:'外出旅遊',sub:'10日 '+fee+'G',desc:'全家外出旅遊，大幅減輕疲勞並增進親子關係。',disabled:s.gold<fee});
   }
   renderPickerGrid(s,rests,2);
  }else if(sched.step==='confirm'){
   $('s640ButlerText').textContent='「是的，把行程排入小姐的行程表。」\n老爺，這是本月排定的行程表，‥可以嗎？';
   openGoldMenu([481,221,94,70],[
    {label:'實行行程表',onClick:()=>{
     const action=(sched.slots.some(k=>k.startsWith('expedition-'))?'itinerary:':'month:')+sched.slots.join(',');
     subMode='hub';hideGoldMenu();
     globalThis.PM2Bridge.takeAction(action);
    }},
    {label:'取　　消',onClick:()=>{
     sched.slots=[];sched.slotIndex=0;sched.step='category';
     renderScheduleLayer(s);
    }}
   ]);
  }
 }

 function renderGenericPhaseOverlay(s){
  const wrap=$('s640GenericOverlay');
  const handled=['plan','father-talk','father-reply','castle','ending'].includes(s?.phase);
  const open=!!s&&!handled&&!activityState;
  wrap.hidden=!open;
  if(!open)return;
  hideGoldMenu();
  const srcEvent=$('event')?.textContent||'';
  $('s640GenericText').textContent=srcEvent||('目前階段：'+s.phase);
  const srcBtns=[...($('actions')?.querySelectorAll('button')||[])];
  $('s640GenericActions').replaceChildren(...srcBtns.map(orig=>{
   const b=document.createElement('button');
   b.type='button';b.className='s640-gold-item';
   b.textContent=orig.textContent;b.disabled=orig.disabled;
   b.onclick=()=>orig.click();
   return b;
  }));
 }

 function startActivityMirror(){
  cancelAnimationFrame(rafCopy);
  const src=$('activityCanvas'),dst=$('s640AnimCanvas');
  if(!src||!dst)return;
  const ctx=dst.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  function tick(){
   if(!activityState)return;
   if(!src.hidden&&src.width>0&&src.height>0){
    ctx.clearRect(0,0,dst.width,dst.height);
    ctx.drawImage(src,0,0,dst.width,dst.height);
   }
   rafCopy=requestAnimationFrame(tick);
  }
  tick();
 }

 function renderActivityLayer(){
  const wrap=$('s640ActivityLayer');
  const open=!!activityState;
  wrap.hidden=!open;
  if(!open)return;
  const {scene,before,after,entry,index}=activityState;
  const kind=scene?.kind||entry?.job||'';
  const isCourse=COURSE_IDS.includes(kind);
  const name=globalThis.PM2Bridge?.getActivityNames?.()?.[kind]||globalThis.PM2Bridge?.getLabels?.()?.[kind]||kind;
  const delta=entry?.delta??((after?.gold??0)-(before?.gold??0));
  $('s640BannerLabel').textContent=isCourse?'學費':'工資';
  $('s640BannerAmount').textContent=Math.abs(delta)+'G';
  const dayNum=index?index[0]:1;
  $('s640AnimText').textContent=name+'・第 '+dayNum+' 天\n'+($('activityResult')?.textContent||'循序漸進，便有成果。');
  const st=after||lastState||{};
  const spec=ACTIVITY_STATS[kind]||(isCourse?[['智力','intelligence',999],['信仰','faith',999],['抗魔能力','magicDefenseHidden',100],['疲勞','stress',100]]:[['掃地洗衣','cleaningHidden',100],['戰鬥技術','fightHidden',100],['魅力','charm',999],['疲勞','stress',100]]);
  const valOf=k=>k==='artHidden'?(st.artHidden??st.art??0):(st[k]??0);
  const leftStats=spec.slice(0,2).map(([l,k,mx])=>[l,valOf(k),mx]);
  const rightStats=spec.slice(2,4).map(([l,k,mx])=>[l,valOf(k),mx]);
  makeStatBoxRows($('s640MiniLeft'),leftStats,false);
  makeStatBoxRows($('s640MiniRight'),rightStats,false);
  startActivityMirror();
 }

 function renderSpecialEventLayer(s){
  if(!s||s.phase!=='plan'||subMode!=='hub'||activityState)return false;
  const talkBox=$('s640TalkDialogue'),faceWrap=$('s640TalkFaceWrap'),replayBtn=$('s640VoiceReplay');
  if(activeSpecialReply){
   hideGoldMenu();
   talkBox.hidden=false;faceWrap.hidden=false;replayBtn.hidden=true;
   talkBox.style.left='162px';talkBox.style.top='331px';talkBox.style.width='243px';talkBox.style.height='117px';
   faceWrap.style.left='417px';faceWrap.style.top='331px';faceWrap.style.width='109px';faceWrap.style.height='116px';
   $('s640TalkText').textContent=activeSpecialReply.reply;
   $('s640TalkContinue').hidden=false;
   $('s640TalkContinue').onclick=()=>{activeSpecialReply=null;renderStage(lastState);};
   if(activeSpecialReply.portraitId)void loadFaceInto($('s640TalkFace'),activeSpecialReply.portraitId);
   return true;
  }
  const evs=typeof Journey.dispatchSpecialEvents==='function'?Journey.dispatchSpecialEvents(s):[];
  if(!evs.length)return false;
  const ev=evs[0];
  talkBox.hidden=false;faceWrap.hidden=false;replayBtn.hidden=true;
  talkBox.style.left='162px';talkBox.style.top='331px';talkBox.style.width='243px';talkBox.style.height='117px';
  faceWrap.style.left='417px';faceWrap.style.top='331px';faceWrap.style.width='109px';faceWrap.style.height='116px';
  $('s640TalkText').textContent='【'+ev.title+'】\n'+ev.dialogue;
  $('s640TalkContinue').hidden=true;
  if(ev.portraitId)void loadFaceInto($('s640TalkFace'),ev.portraitId);
  openGoldMenu([466,180,162,96],ev.choices.map(c=>({
   label:c.label,
   disabled:!c.affordable,
   onClick:()=>{
    activeSpecialReply={reply:c.reply,portraitId:ev.portraitId};
    globalThis.PM2Bridge.takeAction('special-event:'+ev.id+':'+c.index);
   }
  })));
  return true;
 }

 function renderPalaceLayer(s){
  if(!s||s.phase!=='castle'||activityState)return false;
  const talkBox=$('s640TalkDialogue'),faceWrap=$('s640TalkFaceWrap'),replayBtn=$('s640VoiceReplay');
  const roster=typeof Journey.getPalaceRoster==='function'?Journey.getPalaceRoster(s):[];
  talkBox.hidden=false;faceWrap.hidden=false;replayBtn.hidden=true;
  talkBox.style.left='162px';talkBox.style.top='331px';talkBox.style.width='243px';talkBox.style.height='117px';
  faceWrap.style.left='417px';faceWrap.style.top='331px';faceWrap.style.width='109px';faceWrap.style.height='116px';
  $('s640TalkText').textContent='【王城謁見】\n要拜訪哪一位王城人物？';
  $('s640TalkContinue').hidden=true;
  void loadFaceInto($('s640TalkFace'),60);
  const items=roster.map(npc=>({
   label:npc.title,
   onClick:()=>globalThis.PM2Bridge.takeAction(npc.action)
  }));
  items.push({label:'離　　開',onClick:()=>globalThis.PM2Bridge.takeAction('back')});
  openGoldMenu([466,180,162,210],items);
  return true;
 }

 async function renderEndingLayer(s){
  const wrap=$('s640EndingLayer');
  const open=s?.phase==='ending';
  wrap.hidden=!open;
  if(!open||!s)return;
  const resolved=typeof Journey.resolveEnding==='function'?Journey.resolveEnding(s):null;
  if(!resolved)return;
  $('s640EndingTitle').textContent='職業結局：'+resolved.career.title;
  $('s640EndingSpouse').textContent=resolved.marriage.spouse?('｜婚姻：'+resolved.marriage.spouse.spouse):'｜獨身';
  $('s640EndingScore').textContent=resolved.score.rankLabel+'  '+resolved.score.total+' pt';
  $('s640EndingText').textContent=resolved.epilogueLines.join('\n');
  $('s640EndingMeta').textContent='基礎 '+resolved.score.base+' ＋ 職業 '+resolved.score.occupation+' ＋ 變體 '+resolved.score.resultVariant+' ＋ 婚姻 '+resolved.score.marriage+' ＝ 總分 '+resolved.score.total;
  const eKey=resolved.presentationCode+':'+resolved.marriage.primary;
  if(uiCache.endingKey!==eKey){
   uiCache.endingKey=eKey;
   const disc=globalThis.PM2Bridge?.getDisc?.();
   let pic=null;
   if(disc?.occupationArt){const oa=await disc.occupationArt(s).catch(()=>null);pic=oa?.background||oa?.picture||null;}
   if(!pic&&disc?.marriageArt){const ma=await disc.marriageArt(s.sign??0).catch(()=>null);pic=ma?.background||null;}
   if(pic&&pic.rgba)drawPic($('s640EndingArt'),pic);
   else if(uiCache.roomPic)drawPic($('s640EndingArt'),uiCache.roomPic);
  }
 }
 function renderStage(s){
  lastState=s;
  const stage=$('pm2Stage640');
  if(!stage)return;
  if(!s){stage.hidden=true;return;}
  stage.hidden=false;
  fitStage();
  renderCalendarAndProfile(s);
  void syncRoomAndDaughter(s);

  const showCmdPad=s.phase==='plan'&&subMode==='hub'&&!activityState;
  $('s640CmdPadWrap').hidden=!showCmdPad;
  if(showCmdPad)hideGoldMenu();

  renderStatusOverlay(s);
  renderScheduleLayer(s);
  renderTalkLayer(s);
  const hasSpecial=renderSpecialEventLayer(s);
  if(hasSpecial)$('s640CmdPadWrap').hidden=true;
  renderPalaceLayer(s);
  void renderEndingLayer(s);
  renderGenericPhaseOverlay(s);
  renderActivityLayer();
 }

 function bindStageEvents(){
  const map={
   s640BtnStatus:()=>{subMode=subMode==='status'?'hub':'status';renderStage(lastState);},
   s640BtnTalk:()=>{subMode='talk-root';globalThis.PM2Bridge.takeAction('father-talk');},
   s640BtnDiet:()=>{if(typeof setClassicPanel==='function')setClassicPanel('diet');},
   s640BtnWardrobe:()=>{globalThis.PM2Bridge.takeAction('wardrobe');},
   s640BtnTown:()=>{globalThis.PM2Bridge.takeAction('town');},
   s640BtnCastle:()=>{globalThis.PM2Bridge.takeAction('castle');},
   s640BtnItems:()=>{globalThis.PM2Bridge.takeAction('home-items');},
   s640BtnSystem:()=>{if(typeof setClassicPanel==='function')setClassicPanel('settings');},
   s640BtnSchedule:()=>{
    if(!lastState||lastState.phase!=='plan')return;
    sched.periods=remainingPeriods(lastState);
    sched.slots=[];sched.slotIndex=0;sched.step='category';sched.hoverDesc='';
    subMode='schedule';
    renderStage(lastState);
   },
   s640Gem0:()=>{subMode=subMode==='status'?'hub':'status';renderStage(lastState);},
   s640Gem1:()=>{subMode='talk-root';globalThis.PM2Bridge.takeAction('father-talk');},
   s640Gem2:()=>{if(typeof setClassicPanel==='function')setClassicPanel('files');},
   s640Gem3:()=>{if(typeof setClassicPanel==='function')setClassicPanel('settings');},
   s640Gem4:()=>{if(typeof setClassicPanel==='function')setClassicPanel('diet');},
   s640StatusTab:()=>{subMode='hub';renderStage(lastState);},
   s640AnimSkip:()=>{$('activitySkip')?.click();}
  };
  for(const [id,fn] of Object.entries(map)){
   const el=$(id);
   if(el)el.onclick=()=>{globalThis.PM2Bridge?.unlockAudio?.();fn();};
  }
  $('pm2Stage640')?.addEventListener('contextmenu',e=>{
   e.preventDefault();
   if(subMode==='status'){subMode='hub';renderStage(lastState);}
   else if(subMode==='schedule'){
    if(sched.step!=='category'){sched.step='category';renderScheduleLayer(lastState);}
    else{subMode='hub';hideGoldMenu();renderStage(lastState);}
   }
  });
  addEventListener('keydown',e=>{
   if(e.key==='Escape'&&subMode!=='hub'){
    subMode='hub';hideGoldMenu();renderStage(lastState);
   }
  });
  const frame=$('pm2-frame');
  if(frame&&typeof ResizeObserver!=='undefined')new ResizeObserver(fitStage).observe(frame);
  addEventListener('resize',fitStage);
 }

 globalThis.PM2Classic640={
  onRender(s){
   if(s?.phase==='plan'&&['talk-root','talk-sub','talk-allow'].includes(subMode))subMode='hub';
   renderStage(s);
  },
  onDiscLoaded(disc){void ensureUiArt(disc);},
  onFatherLine(s,line){
   lastFatherLine=line||'';
   if(lastState===s)renderTalkLayer(s);
  },
  onVoiceReady(){},
  onActivityUpdate(info){
   activityState=info;
   if(info?.after)lastState=info.after;
   renderStage(lastState);
  },
  onActivityEnd(){
   activityState=null;
   cancelAnimationFrame(rafCopy);
   renderStage(lastState);
  }
 };

 bindStageEvents();
 if(globalThis.PM2Bridge?.getDisc?.())void ensureUiArt(globalThis.PM2Bridge.getDisc());
 if(globalThis.PM2Bridge?.getState?.())renderStage(globalThis.PM2Bridge.getState());
})();
