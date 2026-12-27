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
  'shop-arms':[8,5],'shop-clothes':[9,5],'shop-restaurant':[7,4],'shop-market':[10,5],'shop-church':[10,3],'shop-hospital':[11,5],'shop-mystery':[10,5],'shop-fortune':[6,3],
  free:[5,5],'vacation-mountain':[4,5],'vacation-coast':[3,5],surveillance:[7,5],'care-steward':[5,5],'care-family':[5,5],'care-sanatorium':[11,5],'care-hospital':[11,5],'travel-spring':[4,5],'travel-summer':[4,5],'travel-autumn':[4,5],'travel-winter':[4,5]
 };
 const COURSE_IDS=['science','poetry','theology','strategy','sword','combat','magic','etiquette','painting','dance'];
 const OD=globalThis.OrigDialogues;
 const OP=globalThis.OrigPortraits;
 const COURSE_DESC=Object.fromEntries(COURSE_IDS.map(id=>[id,(OD?.getCourseDesc?.(id))||id]));
 const ERRANTRY_LIST=[
  {key:'expedition-east',name:'東部',sub:'森林地帶',desc:(OD?.getErrantryDesc?.('expedition-east'))||'蒼鬱的森林和沼澤，對初學者是比較安全的路程。'},
  {key:'expedition-west',name:'西部',sub:'沙漠地帶',desc:(OD?.getErrantryDesc?.('expedition-west'))||'傳說是通往地獄的恐怖沙漠，希望在啟程前已受到了充分的訓練。'},
  {key:'expedition-south',name:'南部',sub:'水鄉地帶',desc:(OD?.getErrantryDesc?.('expedition-south'))||'被河川和瀑布環繞的地區，有許多水棲的怪物出沒。'},
  {key:'expedition-north',name:'北部',sub:'冰山地帶',desc:(OD?.getErrantryDesc?.('expedition-north'))||'雪和冰的山脈地帶，注意山頂附近的銀狼。'}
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
const uiCache={disc:null,art:null,overlays:null,faces:new Map(),iconCanvas:null,roomKey:'',roomPic:null,portraitKey:'',portraitPic:null,portraitMeta:null,portraitSeq:0,dissolveRaf:0,baseSprites:new Map(),endingKey:''};
 let seCtx=null;
 function playPm2Se(kind){
  try{
   const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(!AC)return;
   if(!seCtx)seCtx=new AC();
   if(seCtx.state==='suspended')seCtx.resume().catch(()=>{});
   const now=seCtx.currentTime;
   const notes=kind==='item'?[[523,0,0.07],[659,0.07,0.08],[784,0.15,0.12]]
    :kind==='equip'?[[440,0,0.06],[660,0.06,0.10]]
    :kind==='unequip'?[[520,0,0.06],[340,0.06,0.09]]
    :kind==='cancel'?[[280,0,0.08]]
    :[[587,0,0.07]];
   for(const [freq,off,dur] of notes){
    const osc=seCtx.createOscillator(),g=seCtx.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(freq,now+off);
    g.gain.setValueAtTime(0.08,now+off);
    g.gain.exponentialRampToValueAtTime(0.001,now+off+dur);
    osc.connect(g);g.connect(seCtx.destination);
    osc.start(now+off);osc.stop(now+off+dur+0.01);
   }
  }catch{}
 }
 let inventoryFeedback='';
 const endingFlow={key:'',stepIndex:0,steps:[],resolved:null,state:null};
let activeSpecialReply=null;
 const sched={active:false,slots:[],slotIndex:0,periods:[],step:'category',page:0,hoverDesc:''};
 let subMode='hub';
 let fortuneCategory='palace'; // 'hub' | 'status' | 'schedule' | 'talk-root' | 'talk-sub' | 'talk-allow'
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
  // The engine queue is the authoritative list of periods still to schedule.
  // At month end the displayed date is the last day of the finished month,
  // so deriving periods from s.date would leave only one schedulable slot.
  if(Array.isArray(s.queue)&&s.queue.length)return s.queue.map(p=>({lo:p.lo,hi:p.hi,year:p.year,month:p.month}));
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
  uiCache.portraitMeta=null;
  uiCache.portraitPic=null;
  if(uiCache.dissolveRaf){cancelAnimationFrame(uiCache.dissolveRaf);uiCache.dissolveRaf=0;}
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

 function loadImageAsPic(url){
  return new Promise(resolve=>{
   const img=new Image();
   img.onload=()=>{
    const w=img.naturalWidth,h=img.naturalHeight;
    if(!w||!h){resolve(null);return;}
    const off=document.createElement('canvas');
    off.width=w;off.height=h;
    const ctx=off.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(img,0,0);
    try{resolve({width:w,height:h,rgba:ctx.getImageData(0,0,w,h).data});}catch{resolve(null);}
   };
   img.onerror=()=>resolve(null);
   img.src=url;
  });
 }
 function daughterStageCenterX(s){return (s&&s.phase==='wardrobe')?168:286;}
 function getBaseSpritePic(age,form,color){
  const OD=globalThis.PM2OutfitDissolve;
  const url=OD?OD.baseSpriteUrl(age,form,color):('/local-outfit-base/'+(color?(color+'/'):'')+Math.max(10,Math.min(17,age??10))+'_'+(form==='heavy'?'heavy':'medium')+'_base.png');
  if(uiCache.baseSprites.has(url))return Promise.resolve(uiCache.baseSprites.get(url));
  return loadImageAsPic(url).then(pic=>{uiCache.baseSprites.set(url,pic);return pic;});
 }
 function paintDaughterPic(el,pic,centerX){
  if(!el)return;
  if(!pic){const ctx=el.getContext('2d');if(ctx)ctx.clearRect(0,0,el.width,el.height);return;}
  const cx=typeof centerX==='number'?centerX:daughterStageCenterX(lastState);
  const OD0=globalThis.PM2OutfitDissolve;
  drawPic(el,pic);
  el.style.width=pic.width+'px';el.style.height=pic.height+'px';el.style.left=(OD0&&OD0.stageLeft?OD0.stageLeft(cx,pic.width):Math.round(cx)-Math.floor(pic.width/2))+'px';
 }
 function cancelOutfitDissolve(){
  if(uiCache.dissolveRaf){cancelAnimationFrame(uiCache.dissolveRaf);uiCache.dissolveRaf=0;}
 }
 function runOutfitDissolve(el,fromPic,toPic,basePic,seq,settlePic){
  const OD=globalThis.PM2OutfitDissolve;
  if(!OD||!el||!fromPic||!toPic){const fb=settlePic||toPic;paintDaughterPic(el,fb);uiCache.portraitPic=fb;return;}
  cancelOutfitDissolve();
  const hasBase=!!(basePic&&basePic.rgba&&basePic.width>0&&basePic.height>0);
  const W=Math.max(fromPic.width,toPic.width,hasBase?basePic.width:0);
  const H=Math.max(fromPic.height,toPic.height,hasBase?basePic.height:0);
  const oldBuf=OD.normalizeRgba(fromPic,W,H);
  const newBuf=OD.normalizeRgba(toPic,W,H);
  const baseBuf=hasBase?OD.normalizeRgba(basePic,W,H):null;
  const frameBuf=new Uint8ClampedArray(W*H*4);
  const startTs=performance.now();
  let lastKey='';
  if(el.width!==W||el.height!==H){el.width=W;el.height=H;}
  el.style.width=W+'px';el.style.height=H+'px';el.style.left=(OD.stageLeft?OD.stageLeft(daughterStageCenterX(lastState),W):Math.round(daughterStageCenterX(lastState))-Math.floor(W/2))+'px';
  const ctx=el.getContext('2d');
  const imgData=ctx.createImageData(W,H);
  function tick(now){
   if(uiCache.portraitSeq!==seq){uiCache.dissolveRaf=0;return;}
   const st=OD.sampleDissolvePhase(now-startTs,hasBase);
   if(st.done){
    uiCache.dissolveRaf=0;
    const settled=settlePic||toPic;
    uiCache.portraitPic=settled;
    paintDaughterPic(el,settled);
    return;
   }
   const key=st.phase+':'+st.step;
   if(key!==lastKey){
    lastKey=key;
    const srcA=st.from==='old'?oldBuf:(st.from==='base'?baseBuf:newBuf);
    const srcB=st.to==='old'?oldBuf:(st.to==='base'?baseBuf:newBuf);
    OD.compositeBayerRgba(srcA,srcB,W,H,st.step,frameBuf,st.reverse);
    imgData.data.set(frameBuf);
    ctx.putImageData(imgData,0,0);
    uiCache.portraitPic={width:W,height:H,rgba:new Uint8ClampedArray(frameBuf)};
   }
   uiCache.dissolveRaf=requestAnimationFrame(tick);
  }
  uiCache.dissolveRaf=requestAnimationFrame(tick);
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
  const w=Journey.normalizeWardrobe?Journey.normalizeWardrobe(s):{baseColor:'pink',outerRemoved:false,equippedExpansionOutfitId:null};
  const sum=Journey.activeOutfitSummary?Journey.activeOutfitSummary(s):{kind:'original',id,baseColor:w.baseColor,outfitKey:'orig:'+id};
  const app=Journey.appearance(s);
  const pose=app?.pose??'standing';
  const form=app?.form??'medium';
  const pKey=sum.outfitKey+':'+s.age+':'+form+':'+pose;
  const el=$('s640Daughter');
  if(uiCache.portraitKey!==pKey){
   const prevMeta=uiCache.portraitMeta;
   const nextMeta={outfitId:id,outfitKey:sum.outfitKey,kind:sum.kind,baseColor:w.baseColor,age:s.age,form,pose,phase:s.phase,directDissolve:sum.kind!=='base'&&typeof Journey.isDirectDissolveOutfit==='function'&&Journey.isDirectDissolveOutfit(sum.outfitKey)};
   const prevPic=uiCache.portraitPic;
   uiCache.portraitKey=pKey;
   uiCache.portraitMeta=nextMeta;
   const seq=++uiCache.portraitSeq;
   cancelOutfitDissolve();
   let targetPic=null;
   if(pose==='standing'&&w.outerRemoved){
    targetPic=await getBaseSpritePic(s.age,form,w.baseColor);
   }else if(pose==='standing'&&w.equippedExpansionOutfitId&&Journey.expansionSpriteUrl){
    const expUrl=Journey.expansionSpriteUrl(w.equippedExpansionOutfitId,s.age,form);
    targetPic=expUrl?await loadImageAsPic(expUrl):null;
   }else if(id===51&&pose==='standing'){
    // HARD SAFETY BOUNDARY: NEVER decode/load original ISO #51 bare sprite.
    // ONLY mount local safe Concept A ('星辰織錦') Stage 1 pixel PNGs via /local-outfit51/.
    const clampedAge=Math.max(10,Math.min(17,s.age??10));
    const safeForm=form==='heavy'?'heavy':'medium';
    targetPic=await loadImageAsPic('/local-outfit51/'+clampedAge+'_'+safeForm+'_51.png');
   }else{
    targetPic=await (pose==='standing'?disc.portraitArt(id,s.age,form):disc.specialPortrait(pose,s.age)).catch(()=>null);
   }
   if(uiCache.portraitSeq!==seq||uiCache.disc!==disc)return;
   if(!targetPic){
    uiCache.portraitPic=null;
    paintDaughterPic(el,null);
    return;
   }
   const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
   const disabled=!!globalThis.PM2_DISABLE_DISSOLVE||reducedMotion;
   const OD=globalThis.PM2OutfitDissolve;
   if(OD&&prevPic&&OD.shouldTriggerDissolve(prevMeta,nextMeta,{disabled})){
    // Data-driven directDissolve rule (rng/wardrobe.cjs via Journey): source OR target
    // directDissolve (#44/#47/#50 or flagged expansion), or either side is base underwear.
    const ruleDirect=typeof Journey.shouldUseDirectDissolve==='function'
     ?Journey.shouldUseDirectDissolve(prevMeta,nextMeta)
     :(OD.shouldUseDirectDissolve?OD.shouldUseDirectDissolve(prevMeta,nextMeta):false);
    let basePic=ruleDirect?null:await getBaseSpritePic(s.age,form,w.baseColor);
    if(uiCache.portraitSeq!==seq||uiCache.disc!==disc)return;
    const hasBase=!!(basePic&&basePic.rgba&&basePic.width>0&&basePic.height>0);
    if(!hasBase)basePic=null;
    // Shared canvas = union of the previous settled canvas and all transition layers,
    // so resting portraits and transition frames use one integer placement.
    const layers=[prevPic,targetPic,basePic];
    const settle=OD.composeSettledPic?OD.composeSettledPic(targetPic,layers):targetPic;
    runOutfitDissolve(el,prevPic,targetPic,basePic,seq,settle);
   }else{
    const settled=OD&&OD.composeSettledPic&&prevPic?OD.composeSettledPic(targetPic,[prevPic]):targetPic;
    uiCache.portraitPic=settled;
    paintDaughterPic(el,settled,daughterStageCenterX(s));
   }
  }else if(uiCache.portraitPic&&el&&!uiCache.dissolveRaf){
   const ODr=globalThis.PM2OutfitDissolve;
   el.style.left=(ODr&&ODr.stageLeft?ODr.stageLeft(daughterStageCenterX(s),uiCache.portraitPic.width):Math.round(daughterStageCenterX(s))-Math.floor(uiCache.portraitPic.width/2))+'px';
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
  const DIET_NAMES={normal:'普通飲食',rich:'增強體力',maintain:'節約飲食',slim:'減肥節食'};$('s640DietLabel').textContent=DIET_NAMES[s.diet||'normal']||'普通飲食';
  $('s640Height').textContent=String(Math.round((app.height??14400)/100));
  $('s640Weight').textContent=String(Math.round((app.weight??3600)/100));
  $('s640Bust').textContent=String(Math.round((app.bust??7200)/100));
  $('s640Waist').textContent=String(Math.round((app.waist??5200)/100));
  $('s640Hip').textContent=String(Math.round((app.hip??7400)/100));
 }

 let pinnedGuideKey=null,activeGuideKey=null,activeGuideEl=null;
 const GUIDE_CAT_LABELS={basic:"基本能力",rating:"職業評價",combat:"戰鬥魔法",skill:"社交家事",marriage:"婚姻結局"};
 function getStageLocalRect(el){
  const stage=$("pm2Stage640");
  if(!el||!stage)return null;
  let x=0,y=0,cur=el;
  while(cur&&cur!==stage){x+=cur.offsetLeft||0;y+=cur.offsetTop||0;cur=cur.offsetParent;}
  return {left:x,top:y,width:el.offsetWidth||0,height:el.offsetHeight||0,right:x+(el.offsetWidth||0),bottom:y+(el.offsetHeight||0)};
 }
 function clearGuideActiveClass(){
  const wrap=$("s640StatusLayer");
  if(!wrap)return;
  wrap.querySelectorAll(".is-guide-active").forEach(el=>el.classList.remove("is-guide-active"));
 }
 function hideStatTooltip(force){
  if(!force&&pinnedGuideKey)return;
  pinnedGuideKey=null;activeGuideKey=null;activeGuideEl=null;
  clearGuideActiveClass();
  const tt=$("s640StatTooltip");
  if(tt){tt.hidden=true;tt.classList.remove("is-pinned");}
 }
 function buildTooltipDom(guide,pinned){
  const frag=document.createDocumentFragment();
  const head=document.createElement("div");head.className="s640-tt-head";
  const title=document.createElement("span");title.className="s640-tt-title";
  title.textContent=(pinned?"📌 ":"")+guide.label;
  const cat=document.createElement("span");cat.className="s640-tt-cat";
  cat.textContent=GUIDE_CAT_LABELS[guide.category]||"攻略";
  head.append(title,cat);frag.append(head);
  if(guide.summary){
   const sum=document.createElement("div");sum.className="s640-tt-summary";sum.textContent=guide.summary;frag.append(sum);
  }
  const addSec=(titleTxt,cls,lines)=>{
   if(!lines.length)return;
   const sec=document.createElement("div");sec.className="s640-tt-sec";
   const st=document.createElement("div");st.className="s640-tt-sec-title "+cls;st.textContent=titleTxt;sec.append(st);
   for(const [bold,rest] of lines){
    const ln=document.createElement("div");ln.className="s640-tt-line";
    if(bold){const b=document.createElement("b");b.textContent=bold;ln.append(b);}
    ln.append(document.createTextNode(rest));sec.append(ln);
   }
   frag.append(sec);
  };
  if(guide.componentSkills&&guide.componentSkills.length){
   addSec("◆ 組成技能","is-route",[["",guide.componentSkills.map(c=>c.label).join(" ＋ ")]]);
  }
  if(guide.marriageInfo){
   const mi=guide.marriageInfo;
   if(mi.triggerConditions&&mi.triggerConditions.length){
    const titleCond=guide.key==="marriageTrajectory"?"◆ 五大特殊婚姻優先序":"◆ 觸發條件（"+mi.spouse+"）";
    addSec(titleCond,"is-route",mi.triggerConditions.map(t=>["",t]));
   }
   const upLines=[];
   if(guide.raise.courses.length)upLines.push(["課程：",guide.raise.courses.join("、")]);
   if(guide.raise.jobs.length)upLines.push(["打工：",guide.raise.jobs.join("、")]);
   for(const h of (mi.howToAdvance||[]))upLines.push(["",h]);
   addSec("▲ 達成與提升方式","is-up",upLines);
   const dnLines=[];
   if(guide.lower.courses.length)dnLines.push(["課程：",guide.lower.courses.join("、")]);
   if(guide.lower.jobs.length)dnLines.push(["打工：",guide.lower.jobs.join("、")]);
   if(guide.lower.actionsItemsEvents.length)dnLines.push(["行為：",guide.lower.actionsItemsEvents.join("；")]);
   addSec("▼ 降低方式","is-down",dnLines);
  }else{
   const upLines=[];
   if(guide.raise.courses.length)upLines.push(["課程：",guide.raise.courses.join("、")]);
   if(guide.raise.jobs.length)upLines.push(["打工：",guide.raise.jobs.join("、")]);
   if(guide.raise.actionsItemsEvents.length)upLines.push(["道具／事件：",guide.raise.actionsItemsEvents.join("；")]);
   addSec("▲ 提升方式","is-up",upLines);
   const dnLines=[];
   if(guide.lower.courses.length)dnLines.push(["課程：",guide.lower.courses.join("、")]);
   if(guide.lower.jobs.length)dnLines.push(["打工：",guide.lower.jobs.join("、")]);
   if(guide.lower.actionsItemsEvents.length)dnLines.push(["道具／事件：",guide.lower.actionsItemsEvents.join("；")]);
   addSec("▼ 降低方式","is-down",dnLines);
  }
  const foot=document.createElement("div");foot.className="s640-tt-foot";
  foot.textContent=pinned?"點擊他處或按 Esc 關閉":"點擊該列可固定檢視";
  frag.append(foot);
  return frag;
 }
 function showStatTooltip(statKey,rowEl,s,pinMode){
  const tt=$("s640StatTooltip");
  if(!tt||!rowEl||typeof Journey.getStatGuide!=="function")return;
  const guide=Journey.getStatGuide(statKey,s||lastState);
  if(!guide)return;
  if(pinMode){pinnedGuideKey=statKey;}
  activeGuideKey=statKey;activeGuideEl=rowEl;
  clearGuideActiveClass();
  rowEl.classList.add("is-guide-active");
  tt.classList.toggle("is-pinned",!!pinnedGuideKey);
  tt.replaceChildren(buildTooltipDom(guide,!!pinnedGuideKey));
  tt.hidden=false;
  const rect=getStageLocalRect(rowEl);
  if(!rect)return;
  const tw=tt.offsetWidth||226,th=tt.offsetHeight||160;
  let x=rect.left<240?Math.max(204,rect.right+12):Math.min(422-tw,rect.left-tw-12);
  x=Math.max(6,Math.min(640-tw-6,x));
  let y=rect.top-8;
  y=Math.max(6,Math.min(480-th-6,y));
  tt.style.left=Math.round(x)+"px";
  tt.style.top=Math.round(y)+"px";
 }
 function bindStatGuideEvents(rowEl,statKey){
  if(!rowEl||!statKey)return;
  rowEl.dataset.statKey=statKey;
  rowEl.addEventListener("mouseenter",()=>{if(!pinnedGuideKey)showStatTooltip(statKey,rowEl,lastState,false);});
  rowEl.addEventListener("mouseleave",()=>{if(!pinnedGuideKey)hideStatTooltip(false);});
  rowEl.addEventListener("click",(ev)=>{
   ev.stopPropagation();
   if(pinnedGuideKey===statKey){hideStatTooltip(true);}
   else{showStatTooltip(statKey,rowEl,lastState,true);}
  });
 }
 function renderMarriageStatusBox(s){
  const box=$("s640StatMarriage");
  if(!box||typeof Journey.evaluateMarriageStatus!=="function")return;
  const ms=Journey.evaluateMarriageStatus(s);
  const nodes=[];
  const head=document.createElement("div");
  head.className="s640-marriage-head";
  const hLbl=document.createElement("span");hLbl.textContent="婚姻走向";hLbl.style.flexShrink="0";
  const hVal=document.createElement("span");
  hVal.className="s640-marriage-val"+(ms.currentTrajectory.met?"":" is-none");
  hVal.textContent=ms.currentTrajectory.met?ms.currentTrajectory.name:ms.currentTrajectory.shortName;
  head.append(hLbl,hVal);
  bindStatGuideEvents(head,"marriageTrajectory");
  nodes.push(head);
  for(const m of ms.metrics){
   const row=document.createElement("div");
   row.className="s640-stat-row is-marriage"+(m.met?" is-met":"");
   const name=document.createElement("span");name.className="s640-stat-name";name.textContent=m.label;
   const num=document.createElement("span");num.className="s640-stat-num";num.textContent=m.displayValue;
   if(m.key==="dragonBetrothed"||m.key==="demonBargains"){
    const hint=document.createElement("span");hint.className="s640-marriage-hint";hint.textContent=m.met?"★達標":m.targetHint;
    row.append(name,num,hint);
   }else{
    const pct=Math.max(0,Math.min(100,(Math.max(0,Number(m.value||0))/(m.max||100))*100));
    const bar=document.createElement("span");bar.className="s640-stat-bar";
    const fill=document.createElement("span");fill.className="s640-stat-fill";fill.style.width=pct.toFixed(1)+"%";
    bar.append(fill);
    row.append(name,num,bar);
   }
   bindStatGuideEvents(row,m.key);
   nodes.push(row);
  }
  box.replaceChildren(...nodes);
 }
 function makeStatBoxRows(container,rows,isBlue,anchorMap){
  container.replaceChildren(...rows.map(([label,val,max,statKey])=>{
   const v=Math.max(0,Number(val??0));
   const pct=Math.max(0,Math.min(100,(v/(max||100))*100));
   const req=statKey&&anchorMap?anchorMap[statKey]:null;
   const row=document.createElement('div');
   row.className='s640-stat-row'+(isBlue?' is-blue':'')+(req?(' is-anchor-target '+(req.met?'is-anchor-met':'is-anchor-unmet')):'');
   const name=document.createElement('span');name.className='s640-stat-name';name.textContent=label;
   const num=document.createElement('span');num.className='s640-stat-num';num.textContent=String(Math.round(v));
   const bar=document.createElement('span');bar.className='s640-stat-bar';
   const fill=document.createElement('span');fill.className='s640-stat-fill';fill.style.width=pct.toFixed(1)+'%';
   bar.append(fill);
   if(req){
    const tgt=document.createElement('span');
    tgt.className='s640-stat-target';
    tgt.textContent=req.displayTarget;
    tgt.title=label+' 目標：'+req.displayTarget+(req.met?'（已達標）':'（未達標）');
    row.append(name,num,tgt,bar);
   }else{
    row.append(name,num,bar);
   }
   if(statKey)bindStatGuideEvents(row,statKey);
   return row;
  }));
 }

 function renderStatusOverlay(s){
  const wrap=$('s640StatusLayer');
  const open=subMode==='status'&&(s?.phase==='plan'||s?.phase==='daily-missing')&&!activityState;
  wrap.hidden=!open;
  if(!open||!s){hideStatTooltip(true);return;}
  const rt=typeof Journey.ratings==='function'?Journey.ratings(s):[s.warrior??0,s.magic??0,s.social??0,s.housework??0];
  // Original PM2 status shows effective stats: learned base + equipped weapon/armor/clothing.
  const es=typeof Journey.equippedStats==='function'?Journey.equippedStats(s):{...Journey.gear(s),temperament:s.temperament,moral:s.moral,sense:s.sense};
  const anchorEval=typeof Journey.evaluateCareerAnchor==='function'?Journey.evaluateCareerAnchor(s):null;
  const aMap=anchorEval?anchorEval.statMap:null;
  const aLbl=$('s640AnchorStatusLabel'),aBtn=$('s640AnchorStatusBtn');
  if(aLbl&&aBtn){
   if(anchorEval){
    aLbl.textContent='🎯 '+anchorEval.name+' ('+anchorEval.metCount+'/'+anchorEval.totalCount+')';
    aBtn.textContent='切換';
   }else{
    aLbl.textContent='🔮 目標：未設定';
    aBtn.textContent='選擇';
   }
   aBtn.onclick=()=>{subMode='hub';globalThis.PM2Bridge.takeAction('fortune');};
  }
  makeStatBoxRows($('s640StatBasic'),[
   ['體力',s.stamina,999,'stamina'],['腕力',s.strength,999,'strength'],['智力',s.intelligence,999,'intelligence'],
   ['氣質',es.temperament,999,'temperament'],['魅力',es.charm,999,'charm'],['道德',es.moral,999,'moral'],
   ['信仰',s.faith,999,'faith'],['罪孽',s.sin,999,'sin'],['感受',es.sense,999,'sense'],['疲勞',s.stress,100,'stress']
  ],false,aMap);
  makeStatBoxRows($('s640StatCombat'),[
   ['戰鬥技術',es.pSkill,100,'fightHidden'],['攻擊能力',es.pAtk,100,'swordHidden'],['防禦能力',es.pDef,100,'defenseHidden'],
   ['魔法技術',s.magicHidden,100,'magicHidden'],['魔法能力',s.magicPowerHidden,100,'magicPowerHidden'],['抗魔能力',es.pMDef,100,'magicDefenseHidden']
  ],true,aMap);
  makeStatBoxRows($('s640StatRatings'),[
   ['戰士評價',rt[0],999,'warriorRating'],['魔法評價',rt[1],999,'magicRating'],['社交評價',rt[2],999,'socialRating'],['家事評價',rt[3],999,'houseworkRating']
  ],false,aMap);
  makeStatBoxRows($('s640StatSkills'),[
   ['禮儀表現',s.mannerHidden,100,'mannerHidden'],['藝術修養',s.artHidden??s.art,100,'artHidden'],['談話技巧',s.conversationHidden,100,'conversationHidden'],
   ['烹飪技巧',s.cookingHidden,100,'cookingHidden'],['掃地洗衣',s.cleaningHidden,100,'cleaningHidden'],['待人接物',s.serviceHidden,100,'serviceHidden']
  ],true,aMap);
  renderMarriageStatusBox(s);
  if(pinnedGuideKey){const el=Array.from(wrap.querySelectorAll('[data-stat-key]')).find(e=>e.dataset.statKey===pinnedGuideKey);if(el)showStatTooltip(pinnedGuideKey,el,s,true);else hideStatTooltip(true);}
 }

 function openGoldMenu(rect,items,opts={}){
  const menu=$('s640GoldMenu');
  menu.hidden=false;
  const twoCol=!!opts.twoCol||items.length>6;
  menu.classList.toggle('is-2col',twoCol);
  menu.style.left=rect[0]+'px';
  menu.style.top=rect[1]+'px';
  menu.style.width=rect[2]+'px';
  menu.style.minHeight=(twoCol?0:rect[3])+'px';
  menu.replaceChildren(...items.map(it=>{
   const b=document.createElement('button');
   b.type='button';
   b.className='s640-gold-item';
   b.textContent=it.label;
   b.disabled=!!it.disabled;
   b.onclick=it.onClick;
   return b;
  }));
  requestAnimationFrame(()=>{const w=menu.offsetWidth||rect[2];if(rect[0]+w>632)menu.style.left=Math.max(8,632-w)+'px';});
 }
 function hideGoldMenu(){$('s640GoldMenu').hidden=true;}

 // father-reply --back--> father-talk --back--> plan: leave the reply and the talk menu together.
 function finishFatherReply(){
  subMode='hub';lastFatherLine='';
  const bridge=globalThis.PM2Bridge;
  if(bridge.getState?.()?.phase==='father-reply')bridge.takeAction('back');
  if(bridge.getState?.()?.phase==='father-talk')bridge.takeAction('back');
 }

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
   // Original PM2 shows only the daughter's line; stat changes stay out of the dialogue box.
    $('s640TalkText').textContent=lastFatherLine||'';
   $('s640TalkContinue').hidden=false;
   $('s640TalkContinue').onclick=()=>finishFatherReply();
   if(Journey.voiceCue(r)&&globalThis.PM2Bridge?.getDisc?.()){
    replayBtn.hidden=false;
    replayBtn.onclick=()=>globalThis.PM2TalkVoice?.replay?.();
   }
   void loadFaceInto($('s640TalkFace'),s.age<14?18:37);
  }
 }

 function renderScheduleCalendarGrid(s){
  const grid=$('s640CalCells');
  const q=sched.periods[0];
  const d=q&&q.month?{year:q.year,month:q.month,day:q.lo}:(s.date||{year:1210,month:1,day:2});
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
  const pageSize=10,maxPage=Math.max(0,Math.ceil(items.length/pageSize)-1);
  sched.page=Math.max(0,Math.min(maxPage,sched.page||0));
  const pageItems=items.slice(sched.page*pageSize,(sched.page+1)*pageSize);
  const nodes=pageItems.map((it,idx)=>{
   const col=idx%2,row=startRowOffset+Math.floor(idx/2);
   const btn=document.createElement('button');
   btn.type='button';
   btn.className='s640-pick-btn'+(it.disabled?' locked':'')+(it.anchorClass?(' '+it.anchorClass):'');
   btn.style.left=colsX[col]+'px';
   btn.style.top=(rowsY[row]??301)+'px';
   btn.disabled=!!it.disabled;
   const ic=document.createElement('canvas');ic.className='s640-pick-icon';
   drawIcon(ic,it.key);
   const txt=document.createElement('span');txt.className='s640-pick-txt';
   const title=document.createElement('b');title.textContent=it.name;
   const sub=document.createElement('small');sub.textContent=it.sub||'';
   if(it.anchorHint){const h=document.createElement('span');h.className='s640-pick-hint';h.textContent=it.anchorHint;txt.append(title,h);}else{txt.append(title,sub);}
   btn.append(ic,txt);
   btn.onmouseenter=()=>{sched.hoverDesc=it.desc||'';$('s640ButlerText').textContent=it.desc||it.name;};
   btn.onclick=()=>pickSlot(s,it.key);
   return btn;
  });
  if(items.length>pageSize){
   const pager=document.createElement('div');pager.className='s640-picker-pager';
   const prev=document.createElement('button');prev.type='button';prev.textContent='◀ 上一頁';prev.disabled=sched.page<=0;
   prev.onclick=()=>{sched.page--;renderScheduleLayer(s);};
   const next=document.createElement('button');next.type='button';next.textContent='下一頁 ▶ ('+(sched.page+1)+'/'+(maxPage+1)+')';next.disabled=sched.page>=maxPage;
   next.onclick=()=>{sched.page++;renderScheduleLayer(s);};
   pager.append(prev,next);nodes.push(pager);
  }
  grid.replaceChildren(...nodes);
 }

 // Unpaid restaurant meals: the engine requires the first period to be job37.
 function lockDebtSlot(s){
  if(!sched.periods.length)return;
  if(s?.restaurantDebt&&sched.slotIndex===0&&!sched.slots.length){
   sched.slots=['job37'];
   sched.slotIndex=1;
   if(sched.periods.length<=1)sched.step='confirm';
  }
 }
 function renderScheduleLayer(s){
  const wrap=$('s640ScheduleLayer');
  const open=subMode==='schedule'&&s?.phase==='plan'&&!activityState;
  wrap.hidden=!open;
  $('s640PickerGrid').hidden=true;
  if(!open||!s)return;

  renderScheduleCalendarGrid(s);
  void loadFaceInto($('s640ButlerFace'),OP?OP.cubePortraitForState(s):39);

  if(sched.step==='category'){
   const slotPrompt=OD?.formatDialogue?.('menu.schedule.slot_prompt',sched.slotIndex+1)||('本月小姐的行程是？（第'+(sched.slotIndex+1)+'次）');
   $('s640ButlerText').textContent=sched.hoverDesc||slotPrompt;
   openGoldMenu([481,221,78,110],[
    {label:'上課學習',onClick:()=>{
     if((s.gold??0)<0){
      sched.hoverDesc=OD?.getDialogue?.('menu.schedule.deficit_warn')||'『老爺，現在我們的帳簿上是赤字，學費付不出來。』';
      renderScheduleLayer(s);
      return;
     }
     sched.step='class';sched.page=0;renderScheduleLayer(s);
    }},
    {label:'打工賺錢',onClick:()=>{sched.step='job';sched.page=0;renderScheduleLayer(s);}},
    {label:'武者修行',disabled:!globalThis.PM2Bridge?.getDisc?.(),onClick:()=>{sched.step='errantry';renderScheduleLayer(s);}},
    {label:'休　　息',onClick:()=>{sched.step='rest';renderScheduleLayer(s);}},
    {label:'取　　消',onClick:()=>{
     const locked=s.restaurantDebt?1:0;
     if(sched.slotIndex>locked){sched.slotIndex--;sched.slots.pop();renderScheduleLayer(s);}
     else{subMode='hub';hideGoldMenu();renderStage(s);}
    }}
   ]);
  }else if(sched.step==='class'){
   hideGoldMenu();
   $('s640ButlerText').textContent=sched.hoverDesc||'要讓小姐學習什麼呢？';
   const rec=typeof Journey.getRecommendedActivities==='function'?Journey.getRecommendedActivities(s):null;
   const items=COURSE_IDS.map(id=>{
    const c=Journey.course(id,s.log||[]);
    const tier=TIER_NAMES[c?.level||1]||'初級';
    const cnt=(s.log||[]).filter(p=>p.job===id).length;
    const rInfo=rec?.courses?.[id];
    const aCls=rInfo?.helpsUnmet?'is-anchor-unmet':'';
    const aDesc=(rInfo?.helpsUnmet&&rInfo.detailText?('\n'+rInfo.detailText):'')+(rInfo?.hurtsTarget&&rInfo.warningText?('\n'+rInfo.warningText):'');
    return {key:id,name:Journey.courseNames[id]||id,sub:tier+'('+cnt+'次) '+(c?.fee??30)+'G',anchorClass:aCls,anchorHint:rInfo?.helpsUnmet?(rInfo.hintText||''):'',desc:(COURSE_DESC[id]||'')+aDesc,disabled:false};
   });
   renderPickerGrid(s,items,0);
  }else if(sched.step==='job'){
   hideGoldMenu();
   $('s640ButlerText').textContent=sched.hoverDesc||'要讓她做什麼工作呢？';
   const rec=typeof Journey.getRecommendedActivities==='function'?Journey.getRecommendedActivities(s):null;
   const unlocked=Journey.jobMenu(s.age);
   const items=unlocked.map(row=>{
    const xp=s[row.experienceKey]??0,rate=row.paid?Journey.jobRate(row.key,xp):0;
    const grade=[10,30,60,90].filter(n=>xp>=n).length+1;
    const rInfo=rec?.jobs?.[row.key];
    const aCls=rInfo?.helpsUnmet?'is-anchor-unmet':'';
    const aDesc=(rInfo?.helpsUnmet&&rInfo.detailText?('\n'+rInfo.detailText):'')+(rInfo?.hurtsTarget&&rInfo.warningText?('\n'+rInfo.warningText):'');
    return {key:row.key,name:row.name,sub:row.paid?(rate+'G Lv'+grade):'無薪',anchorClass:aCls,anchorHint:rInfo?.helpsUnmet?(rInfo.hintText||''):'',desc:((OD?.getJobDesc?.(row.key))||row.name)+aDesc,disabled:false};
   });
   renderPickerGrid(s,items,items.length<=6?2:0);
  }else if(sched.step==='errantry'){
   hideGoldMenu();
   $('s640ButlerText').textContent=sched.hoverDesc||'出發前去武者修行。\n「武者修行的目的地是哪裡？」';
   renderPickerGrid(s,ERRANTRY_LIST,2);
  }else if(sched.step==='rest'){
   hideGoldMenu();
   $('s640ButlerText').textContent=sched.hoverDesc||'要怎麼樣的休息呢？';
   const opts=Journey.restOptions?Journey.restOptions(s):['free'];
   const fee=Journey.vacationFee?Journey.vacationFee(s.age??10):100;
   // At month end the date is still the finished month; the schedule is for s.queue[0].
   const seasonMonth=s.queue?.[0]?.month??s.date?.month??1;
   const seasonName=['冬','春','夏','秋'][Math.floor(((seasonMonth%12)/3))]||'春';
   const rests=[];
    if(opts.includes('free'))rests.push({key:'free',name:'在家休息',sub:'自由行動 0G',desc:(OD?.getRestDesc?.('free'))||'給予零用錢，讓她自由的行動。'});
   // 原版山上／海邊渡假全年皆可安排；季節只改變效果，不封鎖選項。
   if(opts.includes('vacation-mountain'))rests.push({key:'vacation-mountain',name:'山上休息',sub:seasonName+'季 '+fee+'G',desc:(OD?.getRestDesc?.('vacation-mountain'))||'父親和女兒一起，到山上或海邊遊玩。'});
   if(opts.includes('vacation-coast'))rests.push({key:'vacation-coast',name:'海邊休息',sub:seasonName+'季 '+fee+'G',desc:(OD?.getRestDesc?.('vacation-coast'))||'父親和女兒一起，到山上或海邊遊玩。'});
   if(opts.includes('surveillance'))rests.push({key:'surveillance',name:'嚴加看管',sub:'0G',desc:(OD?.getRestDesc?.('surveillance'))||'讓她自由的行動，但是管家會在後面偷偷的監視著。'});
   if(opts.includes('care-family'))rests.push({key:'care-family',name:'在家休養',sub:'父親照顧 10G/日',desc:(OD?.getRestDesc?.('care-family'))||'在家中安靜休息。'});
   if(opts.includes('care-steward'))rests.push({key:'care-steward',name:'管家看護',sub:'0G',desc:(OD?.getRestDesc?.('care-steward'))||'在家中安靜休息。'});
   if(opts.includes('care-sanatorium'))rests.push({key:'care-sanatorium',name:'療養院',sub:'20G/日',desc:(OD?.getRestDesc?.('care-sanatorium'))||'到海邊或山邊靜養。'});
   renderPickerGrid(s,rests,2);
  }else if(sched.step==='confirm'){
   $('s640ButlerText').textContent=(OD?.getDialogue?.('menu.schedule.final_confirm'))||'老爺，這是本月排定的行程表‧‧‧可以嗎？';
   openGoldMenu([481,221,94,70],[
    {label:'實行行程表',onClick:()=>{
     const slots=sched.periods.map((_,i)=>sched.slots[i]||'free');
     const action=(slots.some(k=>k.startsWith('expedition-'))?'itinerary:':'month:')+slots.join(',');
     subMode='hub';hideGoldMenu();
     globalThis.PM2Bridge.takeAction(action);
    }},
    {label:'取　　消',onClick:()=>{
     sched.slots=[];sched.slotIndex=0;sched.step='category';
     lockDebtSlot(s);
     renderScheduleLayer(s);
    }}
   ]);
  }
 }

 function renderGenericPhaseOverlay(s){
  const wrap=$('s640GenericOverlay');
  const handled=['plan','father-talk','father-reply','castle','castle-guard','castle-officer','castle-officer-result','town','arms','clothes','market','market-offer','shop-sell','shop-sale-offer','shop-sale-result','restaurant','restaurant-offer','restaurant-result','church-visit','hospital','hospital-result','mystery','mystery-upper','mystery-lower','wardrobe','home-items','home-item-offer','ending','illness-ending','daily-missing'].includes(s?.phase);
  const open=!!s&&!handled&&!activityState;
  wrap.hidden=!open;
  if(!open)return;
  hideGoldMenu();
  const srcEvent=$('event')?.textContent||'';
  if(s.phase==='mountain-closed'){
   $('s640GenericText').textContent=srcEvent||(OD?.getDialogue?.('menu.rest.mountain_closed'))||'『老爺，這個冬天的天氣相當寒冷，山上的道路已經被封閉，沒有辦法上山了。』';
   const b=document.createElement('button');
   b.type='button';b.className='s640-gold-item';
   b.textContent='改去海邊渡假';
   b.onclick=()=>globalThis.PM2Bridge.takeAction('vacation-coast');
   $('s640GenericActions').replaceChildren(b);
   return;
  }
  if(s.phase==='itinerary'){
    // Never expose the notebook fallback text; keep advancing the planned periods.
    $('s640GenericText').textContent='';
    $('s640GenericActions').replaceChildren();
    if(s.itinerary?.length)scheduleItineraryContinue();
    return;
   }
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
    if(src.dataset.frame!==undefined)dst.dataset.frame=src.dataset.frame;
    if(src.dataset.day!==undefined)dst.dataset.day=src.dataset.day;
    if(src.dataset.dir!==undefined)dst.dataset.dir=src.dataset.dir;else delete dst.dataset.dir;
    if(src.dataset.actorX!==undefined)dst.dataset.actorX=src.dataset.actorX;else delete dst.dataset.actorX;
    if(src.dataset.variant!==undefined)dst.dataset.variant=src.dataset.variant;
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
  $('s640BannerLabel').textContent=isCourse?'學費':(kind==='vacation-mountain'||kind==='vacation-coast')?'費用':kind==='free'?'休息':'工資';
  $('s640BannerAmount').textContent=Math.abs(delta)+'G';
  const dayNum=index?index[0]:1;
  const st=after||lastState||{};
  let extraLine='';
  if(scene?.insufficientGold)extraLine='金額不足！';
  else if(entry?.insufficientTuition&&typeof Journey.courseUnpaidLine==='function')extraLine=Journey.courseUnpaidLine(kind,st.daughter);
  else if(entry?.vacation&&entry.vacation.paid===false)extraLine='想去渡假但是沒有錢‧‧‧';
  else if(entry?.care?.fallback)extraLine='『老爺，我們付不出這一筆錢唷。』\n結果，還是由管家負責看護‧‧‧‧‧‧';
  else if(entry?.care?.kind==='care-sanatorium'&&entry.care.daysTreated<entry.care.days)extraLine='沒有錢了‧‧‧';
  else if(entry?.job==='festival-rest')extraLine='『沒參加收穫季，只好留在家中悠閒的渡過了一個月。』';
  const actPortrait=OP?.activityPortraitForKind?.(kind)||null;
  const animFaceWrap=$('s640AnimFaceWrap');
  if(animFaceWrap){
   animFaceWrap.hidden=!actPortrait?.portraitId;
   if(actPortrait?.portraitId)void loadFaceInto($('s640AnimFace'),actPortrait.portraitId);
  }
  let origActLine='';
  if(!extraLine){
   if(isCourse){
    const cKind=dayNum<=1?'intro':(dayNum>=10?'closing':'daily_progress');
    origActLine=OD?.getClassDialogue?.(kind,cKind,st.daughter||'女兒')?.text||OD?.getClassDialogue?.(kind,'intro')?.text||'';
   }else if(kind==='vacation-mountain'||kind==='vacation-coast'){
    const dest=kind==='vacation-mountain'?'mountain':'coast';
    const sm=st.date?.month??1;
    const sn=['冬','春','夏','秋'][Math.floor((sm%12)/3)]||'春';
    origActLine=OD?.getVacationDialogue?.(dest,'play',sn)?.text||'';
   }else if(kind==='free'){
    origActLine=OD?.getRestDesc?.('free')||'';
   }else{
    const jKind=dayNum<=1?'intro':(dayNum>=10?'pay_normal':'daily_success');
    origActLine=OD?.getJobDialogue?.(kind,jKind,dayNum,Math.abs(delta))?.text||OD?.getJobDialogue?.(kind,'intro')?.text||'';
   }
  }
  const speakerPrefix=actPortrait?.name&&origActLine.includes('『')?(actPortrait.name+'：'):'';
  $('s640AnimText').textContent=name+'・第 '+dayNum+' 天\n'+(extraLine||(origActLine?(speakerPrefix+origActLine):'')||$('activityResult')?.textContent||'');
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

 const PALACE_SPEAKERS={
  guard:{name:'王城守衛',face:OP?.CASTLE_PORTRAITS?.guard?.portraitId||80,greet:OD?.getDialogue?.('castle.castle.entrance.first.1')||'『給妳一個忠告，妳所面對的人都是偉大的人物，對提昇人際關係有很好的效果唷！』'},
  knight:{name:'近衛騎士',face:OP?.CASTLE_PORTRAITS?.knight?.portraitId||81,greet:OD?.getDialogue?.('castle.castle.knight.gain.1')||'『嗯？是誰想和我見面？』'},
  general:{name:'庫魯卡將軍',face:OP?.CASTLE_PORTRAITS?.general?.portraitId||54,greet:OD?.getDialogue?.('castle.castle.general.gain.1')||'『嗯‧‧‧？做什麼。』'},
  minister:{name:'大臣',face:OP?.CASTLE_PORTRAITS?.minister?.portraitId||82,greet:OD?.getDialogue?.('castle.castle.minister.gain.1')||'『我是這個國家的政務大臣。』'},
  bishop:{name:'主教',face:OP?.CASTLE_PORTRAITS?.bishop?.portraitId||83,greet:OD?.getDialogue?.('castle.castle.bishop.gain.1')||'『大主教，請給我一點時間。』'},
  favorite:{name:'寵妃',face:OP?.CASTLE_PORTRAITS?.favorite?.portraitId||84,greet:OD?.getDialogue?.('castle.castle.favorite.gain.1')||'『啊‧‧‧是誰？』'},
  queen:{name:'王妃',face:OP?.CASTLE_PORTRAITS?.queen?.portraitId||85,greet:OD?.getDialogue?.('castle.castle.queen.gain.1')||'『咦，是誰？』'},
  king:{name:'國王',face:OP?.CASTLE_PORTRAITS?.king?.portraitId||86,greet:OD?.getDialogue?.('castle.castle.king.gain.1')||'『我就是國王。』'},
  jester:{name:'宮廷小丑',face:OP?.CASTLE_PORTRAITS?.jester?.portraitId||87,greet:OD?.getDialogue?.('castle.castle.jester.socialHigh.1')||OD?.getDialogue?.('castle.castle.jester.zero.1')||'『嘻嘻嘻……』'},
  officer:{name:'青年武官',face:OP?.CASTLE_PORTRAITS?.officer?.portraitId||88,greet:OD?.getDialogue?.('castle.castle.officer.first.ask.1')||'『一年一度的見面……』'}
 };
 const SHOP_SPEAKERS={
  town:{name:'',face:null,greet:OD?.getDialogue?.('shop.street.prompt')||'到街上逛逛，要去那兒好呢？'},
  arms:{name:'武器屋傑諾',face:OP?.SHOP_PORTRAITS?.arms?.portraitId||74,greet:OD?.getDialogue?.('shop.weapon.greet.owner')||'『歡迎光臨！這裡擁有齊全的武器及防具。』'},
  clothes:{name:'服裝店老闆娘瑪露',face:OP?.SHOP_PORTRAITS?.clothes?.portraitId||75,greet:OD?.getDialogue?.('shop.clothes.greet')||'『歡迎光臨，請問小姐喜歡什麼款式的服裝？』'},
  market:{name:'雜貨店老闆夏樂姆',face:OP?.SHOP_PORTRAITS?.market?.portraitId||76,greet:OD?.getDialogue?.('shop.general.greet.owner')||'『妳好！這裡是雜貨店。』'},
  'market-offer':{name:'雜貨店老闆夏樂姆',face:OP?.SHOP_PORTRAITS?.market?.portraitId||76},'shop-sell':{name:'雜貨店老闆夏樂姆',face:OP?.SHOP_PORTRAITS?.market?.portraitId||76},'shop-sale-offer':{name:'雜貨店老闆夏樂姆',face:OP?.SHOP_PORTRAITS?.market?.portraitId||76},'shop-sale-result':{name:'雜貨店老闆夏樂姆',face:OP?.SHOP_PORTRAITS?.market?.portraitId||76},
  restaurant:{name:'餐廳老闆巴魯布',face:OP?.SHOP_PORTRAITS?.restaurant?.portraitId||64,greet:OD?.getDialogue?.('shop.restaurant.greet.owner')||'『歡迎光臨！請來享用精緻的餐點。』'},
  'restaurant-offer':{name:'餐廳老闆巴魯布',face:OP?.SHOP_PORTRAITS?.restaurant?.portraitId||64},'restaurant-result':{name:'餐廳老闆巴魯布',face:OP?.SHOP_PORTRAITS?.restaurant?.portraitId||64},
  'church-visit':{name:'麗修女',face:OP?.SHOP_PORTRAITS?.church?.portraitId||53,greet:OD?.getDialogue?.('shop.church.donation.ask')||'『歡迎妳到教堂來，請問妳是否願意捐贈１００Ｇ幫助教會呢？』'},
  hospital:{name:'隆巴魯迪尼醫生',face:OP?.SHOP_PORTRAITS?.hospital?.portraitId||77,greet:OD?.getDialogue?.('shop.hospital.diagnose')||'『來吧！我來幫妳診斷病因。』'},'hospital-result':{name:'隆巴魯迪尼醫生',face:OP?.SHOP_PORTRAITS?.hospital?.portraitId||77},
  mystery:{name:'神秘商店老闆',face:OP?.SHOP_PORTRAITS?.mystery?.portraitId||131,greet:OD?.getDialogue?.('shop.mystery.greet')||'『歡迎進入神秘商店。』'},
  'mystery-upper':{name:'神秘商店老闆',face:OP?.SHOP_PORTRAITS?.mystery?.portraitId||131},'mystery-lower':{name:'神秘商店老闆',face:OP?.SHOP_PORTRAITS?.mystery?.portraitId||131}
 };
 const sceneCache=new Map();

 async function showSceneFrame(relPath){
  const wrap=$('s640SceneFrame');
  if(!wrap)return;
  wrap.hidden=false;
  const disc=globalThis.PM2Bridge?.getDisc?.();
  if(!disc?.sceneArt)return;
  let pic=sceneCache.get(relPath);
  if(pic===undefined){
   pic=await disc.sceneArt(relPath).catch(()=>null);
   sceneCache.set(relPath,pic);
  }
  if(pic)drawPic($('s640SceneCanvas'),pic);
 }
 function hideSceneAndNpcLayers(){
  const sf=$('s640SceneFrame');if(sf)sf.hidden=true;
  const th=$('s640TownHub');if(th)th.hidden=true;
  const nf=$('s640NpcFaceWrap');if(nf)nf.hidden=true;
  const nd=$('s640NpcDialogue');if(nd)nd.hidden=true;
 }

 function showNpcLeftDialogue(speakerName,text,faceId,pos,onContinue){
  const fw=$('s640NpcFaceWrap'),db=$('s640NpcDialogue'),cont=$('s640NpcContinue');
  fw.hidden=!faceId;db.hidden=false;
  if(pos){
   fw.style.left=pos.fx+'px';fw.style.top=pos.fy+'px';
   db.style.left=pos.dx+'px';db.style.top=pos.dy+'px';db.style.width=pos.dw+'px';db.style.height=pos.dh+'px';
  }else{
   fw.style.left='20px';fw.style.top='226px';
   db.style.left='136px';db.style.top='226px';db.style.width='262px';db.style.height='116px';
  }
  $('s640NpcText').textContent=(speakerName?(speakerName+'\n'):'')+text;
  if(onContinue){cont.hidden=false;cont.onclick=onContinue;}else{cont.hidden=true;}
  if(faceId)void loadFaceInto($('s640NpcFace'),faceId);
 }

 function showSpeakerDialogue(speakerName,text,faceId,onContinue){
  const talkBox=$('s640TalkDialogue'),faceWrap=$('s640TalkFaceWrap');
  $('s640VoiceReplay').hidden=true;
  talkBox.hidden=false;faceWrap.hidden=!faceId;
  talkBox.style.left='162px';talkBox.style.top='331px';talkBox.style.width='243px';talkBox.style.height='117px';
  faceWrap.style.left='417px';faceWrap.style.top='331px';faceWrap.style.width='109px';faceWrap.style.height='116px';
  $('s640TalkText').textContent=(speakerName?('【'+speakerName+'】\n'):'')+text;
  const cont=$('s640TalkContinue');
  if(onContinue){cont.hidden=false;cont.onclick=onContinue;}else{cont.hidden=true;}
  if(faceId)void loadFaceInto($('s640TalkFace'),faceId);
 }

 function renderDietLayer(s){
  if(subMode!=='diet'||s.phase!=='plan')return false;
  const cur=s.diet||'normal';
  const opts=[
   {key:'normal',label:'普通飲食',cost:30},
   {key:'rich',label:'增強體力',cost:80},
   {key:'maintain',label:'節約飲食',cost:10},
   {key:'slim',label:'減肥節食',cost:5}
  ];
  const cubeFace=OP?.CUBE_PORTRAITS?.default||39;
  const dietLine=k=>OD?.getDietDesc?.(k)||'';
  showSpeakerDialogue('吉普',dietLine(cur)||('『老爺，'+(s.daughter||'小姐')+'的健康管理要採用那一種方法呢？』'),cubeFace,null);
  openGoldMenu([481,186,118,136],[
   ...opts.map(o=>({label:(o.key===cur?'▶ ':'')+o.label,onClick:()=>{subMode='hub';hideGoldMenu();globalThis.PM2Bridge.takeAction('diet:'+o.key);}})),
   {label:'延用舊方法',onClick:()=>{subMode='hub';hideGoldMenu();renderStage(s);}}
  ]);
  const btns=[...($('s640GoldMenu')?.querySelectorAll('button')||[])];
  opts.forEach((o,idx)=>{
   if(btns[idx])btns[idx].onmouseenter=()=>showSpeakerDialogue('吉普',dietLine(o.key),cubeFace,null);
  });
  if(btns[opts.length])btns[opts.length].onmouseenter=()=>showSpeakerDialogue('吉普',OD?.getDialogue?.('menu.diet.confirm_keep')||'『好的，老爺，我們還是按照上個月的方法。』',cubeFace,null);
  return true;
 }

 function renderPalaceLayer(s){
  if(!s||activityState)return false;
  if(s.phase==='castle'){
   void showSceneFrame('MDATA/EVENT/E012.DAT');
   const roster=typeof Journey.getPalaceRoster==='function'?Journey.getPalaceRoster(s):[];
   const dateInfo=Journey.castleDateRoster?Journey.castleDateRoster(s.date,s.jesterHomeVisits):{officer:false};
   const guardOk=s.castleFidelity||Journey.guardAllowed(s);
   const hint=dateInfo.officer?'\n（今天可在城中遇見青年武官！）':'';
   showNpcLeftDialogue('王城守衛',guardOk?(PALACE_SPEAKERS.guard.greet+hint):'『請先換回平常衣服並卸下武器防具，再進城謁見。』',80,{fx:102,fy:224,dx:218,dy:224,dw:252,dh:116},null);
   showSpeakerDialogue('','『我到城裡來與各位見面。』',s.age<14?18:37,null);
   const talkBox=$('s640TalkDialogue'),faceWrap=$('s640TalkFaceWrap');
   talkBox.style.left='102px';talkBox.style.top='352px';talkBox.style.width='248px';talkBox.style.height='106px';
   faceWrap.style.left='360px';faceWrap.style.top='352px';
   const items=[];
   for(const npc of roster){
    if(npc.npcKey==='officer'||guardOk)items.push({label:npc.title,onClick:()=>globalThis.PM2Bridge.takeAction(npc.action)});
   }
   items.push({label:'離　　開',onClick:()=>globalThis.PM2Bridge.takeAction('back')});
   openGoldMenu([480,176,152,144],items,{twoCol:items.length>5});
   return true;
  }
  if(s.phase==='castle-guard'){
   hideGoldMenu();
   void showSceneFrame('MDATA/EVENT/E012.DAT');
   const v=s.castleVisit||{};
   const key=v.person||'guard';
   const sp=PALACE_SPEAKERS[key]||PALACE_SPEAKERS.guard;
   let branch=v.result==='refused'?'refused':v.result==='full'?'full':(v.gain===0?'zero':'gain');
   if(key==='jester'&&branch==='gain')branch=(s.social??0)>=50?'socialHigh':'socialLow';
   const dlgObj=OD?.getCastleDialogue?.(key,branch,{args:[s.daughter||'女兒']});
   const origText=dlgObj?.lines?.length?dlgObj.lines.slice(0,2).join('\n'):sp.greet;
   const evText=$('event')?.textContent||'';
   // Pure original palace dialogue when an original line is available; #event holds a written stat summary.
    const line=dlgObj?.lines?.length?origText:(origText+(evText&&!origText.includes(evText)?('\n'+evText):''));
   showNpcLeftDialogue(sp.name,line,sp.face,{fx:102,fy:224,dx:218,dy:224,dw:264,dh:124},()=>globalThis.PM2Bridge.takeAction('back'));
   return true;
  }
  if(s.phase==='castle-officer'||s.phase==='castle-officer-result'){
   void showSceneFrame('MDATA/EVENT/E012.DAT');
   const sp=PALACE_SPEAKERS.officer;
   const evText=$('event')?.textContent||sp.greet;
   if(s.phase==='castle-officer'){
    showNpcLeftDialogue(sp.name,evText,sp.face,{fx:102,fy:224,dx:218,dy:224,dw:252,dh:116},null);
    openGoldMenu([481,221,132,76],[
     {label:'答應明年再見',onClick:()=>globalThis.PM2Bridge.takeAction('officer-accept')},
     {label:'婉拒邀約',onClick:()=>globalThis.PM2Bridge.takeAction('officer-decline')}
    ]);
   }else{
    hideGoldMenu();
    showNpcLeftDialogue(sp.name,evText,sp.face,{fx:102,fy:224,dx:218,dy:224,dw:264,dh:124},()=>globalThis.PM2Bridge.takeAction('back'));
   }
   return true;
  }
  return false;
 }

 function renderCatalogPanel(title,sub,closeFn,nodes,rightOfScene,extraClass){
  const panel=$('s640CatalogPanel');
  panel.hidden=false;
  panel.classList.toggle('is-shop-right',!!rightOfScene);
  panel.classList.toggle('is-wardrobe-right',extraClass==='is-wardrobe-right');
  panel.classList.toggle('is-fortune-panel',extraClass==='is-fortune-panel');
  $('s640CatalogTitle').textContent=title;
  $('s640CatalogSub').textContent=sub||'';
  $('s640CatalogClose').onclick=closeFn;
  $('s640CatalogBody').replaceChildren(...nodes);
 }
 function hideCatalogPanel(){const p=$('s640CatalogPanel');if(p){p.hidden=true;p.classList.remove('is-shop-right','is-wardrobe-right','is-fortune-panel');}}

 function renderFortuneLayer(s){
  if(!s||activityState||s.phase!=='fortune')return false;
  hideGoldMenu();
  const evalCur=typeof Journey.evaluateCareerAnchor==='function'?Journey.evaluateCareerAnchor(s):null;
  const cats=Journey.CAREER_CATEGORIES||[];
  const allCareers=typeof Journey.listAnchorableCareers==='function'?Journey.listAnchorableCareers():[];
  const nodes=[];
  const tabs=document.createElement('div');tabs.className='s640-fortune-tabs';
  const tabDefs=[{id:'all',label:'全部'},...cats.map(c=>({id:c.id,label:c.label.replace('路線','')}))];
  for(const td of tabDefs){
   const tb=document.createElement('button');tb.type='button';
   tb.className='s640-fortune-tab'+(fortuneCategory===td.id?' is-active':'');
   tb.textContent=td.label;
   tb.onclick=()=>{fortuneCategory=td.id;renderStage(lastState);};
   tabs.append(tb);
  }
  if(evalCur){
   const clr=document.createElement('button');clr.type='button';
   clr.className='s640-fortune-tab is-clear';
   clr.textContent='✕ 取消錨定';
   clr.onclick=()=>globalThis.PM2Bridge.takeAction('career-anchor:clear');
   tabs.append(clr);
  }
  nodes.push(tabs);

  const visible=fortuneCategory==='all'?allCareers:allCareers.filter(c=>c.category===fortuneCategory);
  for(const c of visible){
   const isSel=evalCur&&evalCur.careerId===c.id;
   const card=document.createElement('button');card.type='button';
   card.className='s640-fortune-card'+(isSel?' is-selected':'');
   const top=document.createElement('div');top.className='s640-fortune-card-top';
   const nm=document.createElement('span');nm.textContent=c.name;
   top.append(nm);
   if(isSel){
    const bg=document.createElement('span');bg.className='s640-fortune-card-badge';bg.textContent='目前目標';
    top.append(bg);
   }
   const reqLine=document.createElement('div');reqLine.className='s640-fortune-card-reqs';
   const sLbl=Journey.STAT_SHORT_LABELS||{};reqLine.textContent=c.requirements.map(r=>(sLbl[r.statKey]||r.label)+r.displayTarget).join(' · ');
   card.append(top,reqLine);
   card.onclick=()=>globalThis.PM2Bridge.takeAction('career-anchor:set:'+c.id);
   nodes.push(card);
  }
  const greet=evalCur
   ?('『哦……水晶球裡浮現了'+evalCur.name+'的身影。\n朝著這條路走下去，未來一定會實現的。』')
   :('『歡迎光臨，小妹妹。要不要讓我看看妳的未來呢？\n告訴我妳將來想成為什麼樣的人吧。』');
  showNpcLeftDialogue('占卜師',greet,OP?.SHOP_PORTRAITS?.fortune?.portraitId||130,{fx:20,fy:342,dx:136,dy:342,dw:484,dh:116},null);
  renderCatalogPanel(
   '占卜屋（職業錨定）',
   evalCur?('目前目標：'+evalCur.name+'（'+evalCur.metCount+'/'+evalCur.totalCount+' 達標）· 點選其他職業可更換'):'點選想鎖定的目標職業（共 '+allCareers.length+' 種結局）',
   ()=>globalThis.PM2Bridge.takeAction('back'),
   nodes,
   false,
   'is-fortune-panel'
  );
  return true;
 }

 function renderTownAndShopLayer(s){
  if(!s||activityState)return false;
  // 1. Original PM2 Town Hub: top-left framed E009 street + right 2x3 illustrated shop icons + bottom-left prompt
  if(s.phase==='town'){
   hideGoldMenu();
   void showSceneFrame('MDATA/EVENT/E009.DAT');
   const talkBox=$('s640TalkDialogue');
   $('s640TalkFaceWrap').hidden=true;$('s640VoiceReplay').hidden=true;$('s640TalkContinue').hidden=true;
   talkBox.hidden=false;
   talkBox.style.left='10px';talkBox.style.top='341px';talkBox.style.width='268px';talkBox.style.height='116px';
   $('s640TalkText').textContent=OD?.getDialogue?.('shop.street.prompt')||'到街上逛逛，要去那兒好呢？';
   const hub=$('s640TownHub');hub.hidden=false;
   const defs=[
    {act:'arms',label:'武器屋',ic:'shop-arms',x:372,y:196},
    {act:'clothes',label:'服裝店',ic:'shop-clothes',x:500,y:196},
    {act:'restaurant',label:'餐廳',ic:'shop-restaurant',x:372,y:242},
    {act:'market',label:'雜貨店',ic:'shop-market',x:500,y:242},
    {act:'church-visit',label:'教堂',ic:'shop-church',x:372,y:288},
    {act:'hospital',label:'醫院',ic:'shop-hospital',x:500,y:288,cond:!!s.careRules},
    {act:'mystery',label:'神秘商店',ic:'shop-mystery',x:372,y:334},
    {act:'fortune',label:'占卜屋',ic:'shop-fortune',x:500,y:334}
   ];
   const nodes=[];
   for(const d of defs){
    if(d.cond===false)continue;
    const b=document.createElement('button');b.type='button';b.className='s640-town-btn';
    b.style.left=d.x+'px';b.style.top=d.y+'px';
    const cv=document.createElement('canvas');drawIcon(cv,d.ic);
    const sp=document.createElement('span');sp.textContent=d.label;
    b.append(cv,sp);b.onclick=()=>{const bridge=globalThis.PM2Bridge;if(d.act==='mystery'&&typeof bridge.enterMysteryShop==='function')bridge.enterMysteryShop();else bridge.takeAction(d.act);};
    nodes.push(b);
   }
   const leave=document.createElement('button');leave.type='button';leave.id='s640TownLeave';leave.className='s640-town-btn';
   leave.textContent='離開';leave.onclick=()=>globalThis.PM2Bridge.takeAction('back');
   nodes.push(leave);
   hub.replaceChildren(...nodes);
   return true;
  }

  // 2. Original PM2 Church: top-left framed E009 + Nun (F053) on left + dialogue + gold 捐贈/不要 menu
  if(s.phase==='church-visit'){
   void showSceneFrame('MDATA/EVENT/E009.DAT');
   showNpcLeftDialogue('麗修女',OD?.getDialogue?.('shop.church.donation.ask')||'『歡迎妳到教堂來，請問妳是否願意捐贈１００Ｇ幫助教會呢？』',OP?.SHOP_PORTRAITS?.church?.portraitId||53,{fx:20,fy:226,dx:136,dy:226,dw:262,dh:116},null);
   openGoldMenu([481,221,98,74],[
    {label:'捐　　贈',disabled:s.gold<100,onClick:()=>globalThis.PM2Bridge.takeAction('donate')},
    {label:'不　　要',onClick:()=>globalThis.PM2Bridge.takeAction('back')}
   ]);
   return true;
  }

  // 3. Other Shops: keep top-left framed E009 visible + compact right-side catalog + verified shopkeeper portrait & dialogue below
  const shopPhases=['arms','clothes','market','market-offer','shop-sell','shop-sale-offer','shop-sale-result','restaurant','restaurant-offer','restaurant-result','hospital','hospital-result','mystery','mystery-upper','mystery-lower'];
  if(!shopPhases.includes(s.phase))return false;
  hideGoldMenu();
  void showSceneFrame('MDATA/EVENT/E009.DAT');
  const sp=SHOP_SPEAKERS[s.phase]||{name:'商店',face:76,greet:''};
  const evText=($('event')?.textContent||'').trim();
  const displayLine=evText||sp.greet||'';
  showSpeakerDialogue(sp.name,displayLine,sp.face,null);
  const srcBtns=[...($('actions')?.querySelectorAll('button')||[])];
  const nodes=[];
  let backFn=()=>globalThis.PM2Bridge.takeAction('back');
  for(const orig of srcBtns){
   const txt=orig.textContent.trim();
   if(txt==='返回'||txt==='離開'){backFn=()=>orig.click();continue;}
    if(orig.id==='grant1'||orig.id==='grant10'||orig.id.endsWith('-enable'))continue;
   const isOwnedExp=txt.includes('已擁有');const btn=document.createElement('button');btn.type='button';btn.className='s640-cat-btn'+(isOwnedExp?' is-equipped':'');btn.disabled=orig.disabled||isOwnedExp;
   const m=/^(.+?)\s+(\d+G.*)$/.exec(txt);
   if(m){
    const rawName=m[1].trim(),rawPrice=m[2].trim();
    const shortPrice=rawPrice.split('・')[0];
    const l=document.createElement('span');l.className='s640-cat-name';l.textContent=rawName;
    const r=document.createElement('span');r.className='s640-cat-price';r.textContent=shortPrice;
    btn.title=txt;
    btn.append(l,r);
   }else{
    const l=document.createElement('span');l.className='s640-cat-name';l.textContent=txt;
    btn.title=txt;
    btn.append(l);
   }
   btn.onclick=()=>orig.click();
   nodes.push(btn);
  }
  renderCatalogPanel(sp.name,'持有金 '+s.gold+'G（共 '+nodes.length+' 項）',backFn,nodes,true);
  return true;
 }

 function renderInventoryAndWardrobeLayer(s){
  if(!s||activityState)return false;
  const itemsMap=globalThis.PM2Bridge?.getItems?.()||{};
  const outfitsMap=globalThis.PM2Bridge?.getOutfits?.()||{};
  if(s.phase==='wardrobe'){
   hideGoldMenu();
   const sum=Journey.activeOutfitSummary?Journey.activeOutfitSummary(s):{kind:'original',id:s.outfit??43,name:outfitsMap[s.outfit??43]||('服裝 #'+(s.outfit??43)),baseColor:'pink',baseName:'淡粉紅'};
   const ownedInfo=Journey.listOwnedOutfits?Journey.listOwnedOutfits(s):{original:[43,...new Set((s.bag??[]).filter(id=>outfitsMap[id]))],expansion:[],baseColor:'pink',outerRemoved:false,equippedExpansionOutfitId:null};
   const curBonus=sum.kind==='base'?'':(typeof Journey.equipmentBonusLabel==='function'?Journey.equipmentBonusLabel(sum.id):'');
   showSpeakerDialogue(s.daughter||'女兒','『現在穿的是'+sum.name+(curBonus?'（'+curBonus+'）':'')+'，今天要換哪一套呢？』',s.age<14?18:37,null);
   const nodes=[];
   const secBase=document.createElement('div');secBase.className='s640-cat-section';secBase.textContent='基底內衣';nodes.push(secBase);
   const swatchRow=document.createElement('div');swatchRow.className='s640-swatch-row';
   const baseList=Journey.BASE_UNDERWEAR_LIST||[{id:'navy',shortName:'深藍',hex:'#1E3A5F',borderHex:'#7EA6E0'},{id:'white',shortName:'純白',hex:'#FFFFFF',borderHex:'#C8C8D4'},{id:'pink',shortName:'淡粉紅',hex:'#FFB6C1',borderHex:'#E87A90'}];
   for(const b of baseList){
    const sb=document.createElement('button');sb.type='button';sb.className='s640-swatch-btn'+(ownedInfo.baseColor===b.id?' is-equipped':'');
    const dot=document.createElement('span');dot.className='s640-swatch-dot';dot.style.background=b.hex;dot.style.borderColor=b.borderHex||'#d8c0b0';
    const lbl=document.createElement('span');lbl.textContent=b.shortName;
    sb.append(dot,lbl);sb.onclick=()=>globalThis.PM2Bridge.takeAction('wardrobe:base:'+b.id);
    swatchRow.append(sb);
   }
   nodes.push(swatchRow);
   const secOuter=document.createElement('div');secOuter.className='s640-cat-section';secOuter.textContent='外衣換裝（原版 '+ownedInfo.original.length+' ＋ 擴充 '+ownedInfo.expansion.length+'）';nodes.push(secOuter);
   const unBtn=document.createElement('button');unBtn.type='button';unBtn.className='s640-cat-btn'+(ownedInfo.outerRemoved?' is-equipped':'');
   const unL=document.createElement('span');unL.textContent='脫下外衣（僅穿基底內衣）';
   const unR=document.createElement('span');unR.className='s640-cat-price';unR.textContent=ownedInfo.outerRemoved?'已脫下':'脫下';
   unBtn.append(unL,unR);unBtn.onclick=()=>globalThis.PM2Bridge.takeAction('wardrobe:unequip');
   nodes.push(unBtn);
   for(const item of ownedInfo.expansion){
    const eq=sum.kind==='expansion'&&sum.id===item.id;
    const btn=document.createElement('button');btn.type='button';btn.className='s640-cat-btn'+(eq?' is-equipped':'');
    const l=document.createElement('span');l.textContent=item.name;
    const tag=document.createElement('span');tag.className='s640-exp-tag';tag.textContent='擴充';l.append(tag);
    const r=document.createElement('span');r.className='s640-cat-price';const ob=typeof Journey.equipmentBonusLabel==='function'?Journey.equipmentBonusLabel(item.id):'';
    r.textContent=(ob?ob+'・':'')+(eq?'已穿著':'穿上');
    btn.append(l,r);btn.onclick=()=>globalThis.PM2Bridge.takeAction('wardrobe:equip:'+item.id);
    nodes.push(btn);
   }
   for(const id of ownedInfo.original){
    const eq=sum.kind==='original'&&sum.id===id;
    const btn=document.createElement('button');btn.type='button';btn.className='s640-cat-btn'+(eq?' is-equipped':'');
    const l=document.createElement('span');l.textContent=outfitsMap[id]||('服裝 #'+id);
    const r=document.createElement('span');r.className='s640-cat-price';const ob=typeof Journey.equipmentBonusLabel==='function'?Journey.equipmentBonusLabel(id):'';
    r.textContent=(ob?ob+'・':'')+(eq?'已穿著':'穿上');
    btn.append(l,r);btn.onclick=()=>globalThis.PM2Bridge.takeAction('wardrobe:equip:'+id);
    nodes.push(btn);
   }
   if(!ownedInfo.expansion.length){
    const hint=document.createElement('div');hint.style.cssText='font-size:11px;color:#d8b8b0;padding:2px 2px';hint.textContent='提示：可到「上街 → 服裝店」購買擴充原創服裝（如短袖運動服）。';nodes.push(hint);
   }
   renderCatalogPanel('洋娃娃換裝屋','共 '+(ownedInfo.original.length+ownedInfo.expansion.length)+' 套外衣・基底 '+sum.baseName,()=>globalThis.PM2Bridge.takeAction('back'),nodes,false,'is-wardrobe-right');
   return true;
  }
  if(subMode==='inventory'||s.phase==='home-items'||s.phase==='home-item-offer'||s.phase==='home-item-result'){
   hideGoldMenu();
   if(s.phase==='home-item-offer'){
    const evText=$('event')?.textContent||'要使用這件物品嗎？';
    showSpeakerDialogue(s.daughter||'女兒',evText,s.age<14?18:37,null);
    openGoldMenu([481,221,110,72],[
     {label:'確　　定',onClick:()=>{playPm2Se('item');globalThis.PM2Bridge.takeAction('home-item-use');}},
     {label:'取　　消',onClick:()=>{playPm2Se('cancel');globalThis.PM2Bridge.takeAction('back');}}
    ]);
    hideCatalogPanel();
    return true;
   }
   if(s.phase==='home-item-result'){
    const r=s.homeItemReceipt;
    const line=r&&typeof Journey.formatHomeItemUseLine==='function'
     ?Journey.formatHomeItemUseLine(r.id,s.daughter)
     :($('event')?.textContent||'已使用道具。');
    inventoryFeedback=line;
    showSpeakerDialogue(s.daughter||'女兒',line,s.age<14?18:37,()=>{subMode='inventory';globalThis.PM2Bridge.takeAction('back');});
    hideCatalogPanel();
    return true;
   }
   const g=typeof Journey.equippedStats==='function'?Journey.equippedStats(s):Journey.gear(s);
   const nodes=[];
   const gearIds=new Set([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]);
   const equipIds=[...new Set((s.bag??[]).filter(id=>gearIds.has(id)))];
   const secW=document.createElement('div');secW.className='s640-cat-section';secW.textContent='衣櫃（洋娃娃換裝屋）';nodes.push(secW);
   const wSum=Journey.activeOutfitSummary?Journey.activeOutfitSummary(s):{name:outfitsMap[s.outfit??43]||'便服',baseName:'淡粉紅'};
   const wBtn=document.createElement('button');wBtn.type='button';wBtn.className='s640-cat-btn s640-wardrobe-entry';
   const wL=document.createElement('span');wL.className='s640-cat-name';wL.textContent='衣櫃（洋娃娃換裝屋）';
   const wR=document.createElement('span');wR.className='s640-cat-price';wR.textContent='穿著：'+wSum.name+'・基底 '+wSum.baseName+' ▶';
   wBtn.append(wL,wR);wBtn.onclick=()=>{inventoryFeedback='';subMode='hub';if(s.phase!=='plan')globalThis.PM2Bridge.takeAction('back');globalThis.PM2Bridge.takeAction('wardrobe');};
   nodes.push(wBtn);
   const sec1=document.createElement('div');sec1.className='s640-cat-section';
   sec1.textContent='裝備（技巧 '+g.pSkill+' · 攻擊 '+g.pAtk+' · 防禦 '+g.pDef+' · 抗魔 '+g.pMDef+' · 魅力 '+g.charm+' · 氣質 '+g.temperament+'）';
   nodes.push(sec1);
   if(!equipIds.length&&!s.regionalAccessory4){
    const empty=document.createElement('div');empty.style.cssText='grid-column:1/-1;font-size:12px;color:#d8b8b0';empty.textContent='目前行囊內沒有武器或防具（可到武器屋購買）。';nodes.push(empty);
   }else{
    for(const id of equipIds){
     const eq=s.weapon===id||(s.armor===id&&!s.regionalAccessory4Equipped);
     const nm=itemsMap[id]||('裝備 #'+id);
     const gb=typeof Journey.equipmentBonusLabel==='function'?Journey.equipmentBonusLabel(id):'';
     const btn=document.createElement('button');btn.type='button';btn.className='s640-cat-btn'+(eq?' is-equipped':'');
     const l=document.createElement('span');l.className='s640-cat-name';l.textContent=nm;
     const r=document.createElement('span');r.className='s640-cat-price';
     r.textContent=(gb?gb+'・':'')+(eq?'已裝備・卸下':'裝備');
     btn.title=nm+(gb?'（'+gb+'）':'');
     btn.append(l,r);btn.onclick=()=>{
      playPm2Se(eq?'unequip':'equip');
      inventoryFeedback=eq?('卸下了「'+nm+'」。'):('裝備了「'+nm+'」！'+(gb?'（'+gb+'）':''));
      if(s.phase!=='plan')globalThis.PM2Bridge.takeAction('back');
      globalThis.PM2Bridge.takeAction('gear'+id);
     };
     nodes.push(btn);
    }
    if(s.regionalAccessory4){
     const eq=!!s.regionalAccessory4Equipped;
     const nm=(itemsMap[4]||'飾品')+'（遠征）';
     const btn=document.createElement('button');btn.type='button';btn.className='s640-cat-btn'+(eq?' is-equipped':'');
     const l=document.createElement('span');l.className='s640-cat-name';l.textContent=nm;
     const r=document.createElement('span');r.className='s640-cat-price';r.textContent=eq?'已裝備・卸下':'裝備';
     btn.append(l,r);btn.onclick=()=>{
      playPm2Se(eq?'unequip':'equip');
      inventoryFeedback=eq?('卸下了「'+nm+'」。'):('裝備了「'+nm+'」！');
      if(s.phase!=='plan')globalThis.PM2Bridge.takeAction('back');
      globalThis.PM2Bridge.takeAction('gear-region-accessory4');
     };
     nodes.push(btn);
    }
   }
   const sec2=document.createElement('div');sec2.className='s640-cat-section';sec2.textContent='可使用道具';nodes.push(sec2);
   const usable=(s.bag??[]).map((id,i)=>({id,i})).filter(({id})=>Object.hasOwn(Journey.homeItems||{},id));
   if(!usable.length){
    const empty=document.createElement('div');empty.style.cssText='grid-column:1/-1;font-size:12px;color:#d8b8b0';empty.textContent='目前沒有可直接使用的消耗品（可到雜貨店購買）。';nodes.push(empty);
   }else{
    for(const {id,i} of usable){
     const nm=itemsMap[id]||Journey.homeItems?.[id]?.name||('道具 #'+id);
     const btn=document.createElement('button');btn.type='button';btn.className='s640-cat-btn';
     const l=document.createElement('span');l.className='s640-cat-name';l.textContent=nm;
     const r=document.createElement('span');r.className='s640-cat-price';r.textContent='使用';
     btn.append(l,r);btn.onclick=()=>{playPm2Se('confirm');subMode='hub';if(s.phase==='plan')globalThis.PM2Bridge.takeAction('home-items');globalThis.PM2Bridge.takeAction('home-item-offer:'+i);};
     nodes.push(btn);
    }
   }
   const otherCounts=new Map();
   for(const id of (s.bag??[])){
    if(gearIds.has(id)||Object.hasOwn(Journey.homeItems||{},id))continue;
    otherCounts.set(id,(otherCounts.get(id)||0)+1);
   }
   if(otherCounts.size){
    const sec3=document.createElement('div');sec3.className='s640-cat-section';sec3.textContent='其他持有物（共 '+[...otherCounts.values()].reduce((a,b)=>a+b,0)+' 件）';nodes.push(sec3);
    for(const [id,cnt] of otherCounts.entries()){
     const nm=itemsMap[id]||outfitsMap[id]||Journey.BAG_ITEM_NAMES?.[id]||('物品 #'+id);
     const cls=typeof Journey.classifyBagItem==='function'
      ?Journey.classifyBagItem(id,outfitsMap)
      :{tag:'持有中',hint:'這個東西不能在這裡使用。'};
     const btn=document.createElement('button');btn.type='button';btn.className='s640-cat-btn';
     btn.dataset.bagItemId=String(id);
     const l=document.createElement('span');l.className='s640-cat-name';l.textContent=nm+(cnt>1?' ×'+cnt:'');
     const r=document.createElement('span');r.className='s640-cat-price';r.textContent=cls.tag;
     btn.title=nm+'：'+cls.hint;
     btn.append(l,r);
     btn.onclick=()=>{
      playPm2Se('cancel');
      inventoryFeedback='「'+nm+'」：'+cls.hint;
      showSpeakerDialogue(s.daughter||'女兒',inventoryFeedback,s.age<14?18:37,null);
     };
     nodes.push(btn);
    }
   }
   const defaultInvLine='行囊共有 '+(s.bag?.length??0)+' 件物品。點選武器／防具可裝備或卸下，點選消耗品可使用。';
   showSpeakerDialogue(s.daughter||'女兒',inventoryFeedback||defaultInvLine,s.age<14?18:37,null);
   renderCatalogPanel('道具與裝備','武器：'+(s.weapon?(itemsMap[s.weapon]||s.weapon):'無')+' ｜ 防具：'+(s.armor?(itemsMap[s.armor]||s.armor):'無'),()=>{inventoryFeedback='';subMode='hub';if(s.phase==='home-items')globalThis.PM2Bridge.takeAction('back');else renderStage(lastState);},nodes);
   return true;
  }
  return false;
 }
 function chunkEndingLines(lines,perPage=2){
  const clean=(lines||[]).map(x=>String(x||'').trim()).filter(Boolean);
  if(!clean.length)return [['']];
  const pages=[];
  for(let i=0;i<clean.length;i+=perPage)pages.push(clean.slice(i,i+perPage));
  return pages;
 }
 function makeEndingActionBtn(id,label,onClick){
  const b=document.createElement('button');
  b.type='button';if(id)b.id=id;b.className='s640-gold-item';
  b.style.cssText='padding:2px 10px;width:auto;min-height:0;font-size:12px;line-height:18px;';
  b.textContent=label;
  b.onclick=onClick;
  return b;
 }
 function renderEndingStep(){
  const wrap=$('s640EndingLayer');
  const box=$('s640EndingBox');
  const faceWrap=$('s640EndingFaceWrap');
  const artEl=$('s640EndingArt');
  const bar=$('s640EndingActions');
  const steps=endingFlow.steps;
  if(!wrap||!steps.length)return;
  const idx=Math.max(0,Math.min(endingFlow.stepIndex,steps.length-1));
  endingFlow.stepIndex=idx;
  const step=steps[idx];
  wrap.dataset.stage=step.stage||'';
  artEl.dataset.asset=step.asset||'';
  $('s640EndingTitle').textContent=step.title||'';
  $('s640EndingSpouse').textContent=step.spouse||'';
  $('s640EndingScore').textContent=step.score||'';
  $('s640EndingText').textContent=step.text||'';
  $('s640EndingText').scrollTop=0;
  $('s640EndingMeta').textContent=step.meta||('第 '+(idx+1)+' / '+steps.length+' 頁');
  if(step.art&&step.art.rgba)drawPic(artEl,step.art);
  else if(uiCache.roomPic)drawPic(artEl,uiCache.roomPic);
  if(step.face&&step.face.rgba){
   faceWrap.hidden=false;
   box.classList.add('has-face');
   drawPic($('s640EndingFace'),step.face);
   $('s640EndingFace').dataset.face=step.faceId||'';
  }else{
   faceWrap.hidden=true;
   box.classList.remove('has-face');
  }
  if(bar){
   if(step.isFinal){
    const loadBtn=makeEndingActionBtn('s640EndingLoad','讀取存檔',()=>{if(typeof setClassicPanel==='function')setClassicPanel('files');else $('resume')?.click();});
    const restartBtn=makeEndingActionBtn('s640EndingRestart','重新開始',()=>{endingFlow.key='';endingFlow.steps=[];const b=$('new-default');if(b){b.disabled=false;b.click();}});
    bar.replaceChildren(loadBtn,restartBtn);
   }else{
    const nextBtn=makeEndingActionBtn('s640EndingNext','繼續 ▶',()=>{
     playPm2Se('confirm');
     if(endingFlow.stepIndex<endingFlow.steps.length-1){
      endingFlow.stepIndex++;
      renderEndingStep();
     }
    });
    bar.replaceChildren(nextBtn);
   }
  }
 }
 function buildEndingSteps(s,resolved,media){
  const steps=[];
  const daughter=s.daughter||'女兒';
  const spouseLabel=resolved.marriage.spouse?('｜婚姻：'+resolved.marriage.spouse.spouse):'｜獨身';
  const scoreLabel=resolved.score.rankLabel+'  '+resolved.score.total+' pt';
  const metaScore='基礎 '+resolved.score.base+' ＋ 職業 '+resolved.score.occupation+' ＋ 變體 '+resolved.score.resultVariant+' ＋ 婚姻 '+resolved.score.marriage+' ＝ 總分 '+resolved.score.total;
  const {prelude,oa,me,guardian}=media;
  const preludeLines=prelude?.lines?.length?prelude.lines:['八年的時間像夢一樣的過去了……',daughter+'也滿十八歲，終於成為大人了。'];
  steps.push({
   stage:'prelude',
   asset:prelude?.asset||'END1',
   art:prelude?.art||oa?.title||oa?.backdrop||uiCache.roomPic,
   face:null,
   title:'十八歲成年',
   spouse:'',
   score:'',
   text:preludeLines.join('\n'),
   meta:'18 歲過場',
   isFinal:false
  });
  const careerArt=oa?.card||oa?.backdrop||oa?.title||uiCache.roomPic;
  const careerAsset=oa?.cardAsset||(oa?.backdrop?'W017A':(oa?.title?'Z074':'room'));
  const careerTitle='職業結局：'+(oa?.jobName||resolved.career.title);
  const careerPages=chunkEndingLines(oa?.lines?.length?oa.lines:[resolved.career.epilogue],2);
  careerPages.forEach((pg,i)=>{
   steps.push({
    stage:'career',
    asset:careerAsset,
    art:careerArt,
    face:oa?.pic||null,
    faceId:oa?.face||'',
    title:careerTitle,
    spouse:'',
    score:'',
    text:pg.join('\n'),
    meta:'職業結局（'+(i+1)+'/'+careerPages.length+'）',
    isFinal:false
   });
  });
  if(resolved.marriage.primary>0&&resolved.marriage.spouse){
   const marArt=me?.scene||me?.eventPic||guardian?.background||careerArt;
   const marAsset=me?.eventAsset||'Z075';
   const marLines=me?.lines?.length?me.lines:[resolved.marriage.spouse.epilogue];
   const marPages=chunkEndingLines(marLines,2);
   const marFaces=me?.faces||[];
   marPages.forEach((pg,i)=>{
    const fObj=marFaces.length?marFaces[i%marFaces.length]:null;
    steps.push({
     stage:'marriage',
     asset:marAsset,
     art:marArt,
     face:fObj?.pic||null,
     faceId:fObj?.id||'',
     title:'婚姻結局：'+resolved.marriage.spouse.spouse,
     spouse:'',
     score:'',
     text:pg.join('\n'),
     meta:'婚姻結局（'+(i+1)+'/'+marPages.length+'）',
     isFinal:false
    });
   });
  }
  const finalArt=(resolved.marriage.primary>0&&me?.scene)?me.scene:(oa?.card||guardian?.background||careerArt);
  const finalAsset=(resolved.marriage.primary>0&&me?.eventAsset)?me.eventAsset:(oa?.cardAsset||'Z075');
  steps.push({
   stage:'summary',
   asset:finalAsset,
   art:finalArt,
   face:null,
   title:'職業結局：'+resolved.career.title,
   spouse:spouseLabel,
   score:scoreLabel,
   text:resolved.epilogueLines.join('\n'),
   meta:metaScore,
   isFinal:true
  });
  return steps;
 }
 async function renderEndingLayer(s){
  const wrap=$('s640EndingLayer');
  const isIllness=s?.phase==='illness-ending';
  const open=s?.phase==='ending'||isIllness;
  wrap.hidden=!open;
  if(!open||!s){
   if(endingFlow.key){endingFlow.key='';endingFlow.steps=[];endingFlow.stepIndex=0;}
   return;
  }
  if(isIllness){
   const illKey='illness:'+(s.daughter||'');
   if(endingFlow.key!==illKey){
    endingFlow.key=illKey;
    endingFlow.stepIndex=0;
    endingFlow.steps=[{
     stage:'illness',
     asset:'room',
     art:uiCache.roomPic,
     face:null,
     title:'久病結局：危篤',
     spouse:'｜育兒中斷',
     score:'病倒',
     text:'連續兩個月重病未癒，'+(s.daughter||'女兒')+'終究支撐不住病倒了……\n『老爺，小姐的身體已經無法再勉強下去了……』',
     meta:'生病度 100 連續 2 個月',
     isFinal:true
    }];
    renderEndingStep();
   }
   return;
  }
  const resolved=typeof Journey.resolveEnding==='function'?Journey.resolveEnding(s):null;
  if(!resolved)return;
  const eKey=resolved.presentationCode+':'+resolved.marriage.primary+':'+(s.planet??0)+':'+(s.sin??0);
  if(endingFlow.key===eKey)return;
  endingFlow.key=eKey;
  endingFlow.stepIndex=0;
  endingFlow.resolved=resolved;
  endingFlow.state=s;
  endingFlow.steps=buildEndingSteps(s,resolved,{prelude:null,oa:null,me:null,guardian:null});
  renderEndingStep();
  const disc=globalThis.PM2Bridge?.getDisc?.();
  if(!disc)return;
  const view=resolved.presentationCode&&resolved.presentationCode!==s.ending?.code
   ?{...s,ending:{...(s.ending||{}),code:resolved.presentationCode}}
   :s;
  const [prelude,oa,me,guardian]=await Promise.all([
   disc.endingOpeningArt?disc.endingOpeningArt(s).catch(()=>null):null,
   disc.occupationArt?disc.occupationArt(view).catch(()=>null):null,
   resolved.marriage.primary>0&&disc.marriageEventArt?disc.marriageEventArt(s,resolved.marriage.primary).catch(()=>null):null,
   disc.marriageArt?disc.marriageArt(s.planet??0).catch(()=>null):null
  ]);
  if(endingFlow.key!==eKey)return;
  endingFlow.steps=buildEndingSteps(s,resolved,{prelude,oa,me,guardian});
  endingFlow.stepIndex=Math.min(endingFlow.stepIndex,endingFlow.steps.length-1);
  renderEndingStep();
 }
 function renderSystemOverlay(s){
  if(subMode!=='system'||(s.phase!=='plan'&&s.phase!=='daily-missing'))return false;
  const guardian=OP?.guardianPortraitForState?.(s)||{name:'守護神',portraitId:190};
  const sysLine=OD?.getDialogue?.('menu.system.save_ask_moon')||'『請選擇要存入的位置？』';
  showSpeakerDialogue(guardian.name,sysLine,guardian.portraitId,null);
  openGoldMenu([464,164,152,158],[
   {label:'時光停留（儲存）',onClick:()=>{subMode='hub';hideGoldMenu();if(typeof setClassicPanel==='function')setClassicPanel('files');else $('saveBtn')?.click();}},
   {label:'時光倒轉（讀取）',onClick:()=>{subMode='hub';hideGoldMenu();if(typeof setClassicPanel==='function')setClassicPanel('files');else $('loadBtn')?.click();}},
   {label:'音樂與音效',onClick:()=>{subMode='hub';hideGoldMenu();if(typeof setClassicPanel==='function')setClassicPanel('settings');}},
   {label:'顯示與設定',onClick:()=>{subMode='hub';hideGoldMenu();if(typeof setClassicPanel==='function')setClassicPanel('settings');}},
   {label:'暫時告別（重新開始）',onClick:()=>{
    subMode='hub';hideGoldMenu();
    if(!confirm('要重新開始嗎？目前尚未儲存的進度將會消失。')){renderStage(lastState);return;}
    const startBtn=$('new-default');
    if(startBtn){startBtn.disabled=false;startBtn.click();}
   }},
   {label:'取　　消',onClick:()=>{subMode='hub';hideGoldMenu();renderStage(lastState);}}
  ]);
  return true;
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

  const adulthoodReady=s.phase==='plan'&&s.age>=18&&s.monthClosed;
  if(adulthoodReady&&subMode==='schedule')subMode='hub';
  const showCmdPad=s.phase==='plan'&&!adulthoodReady&&subMode==='hub'&&!activityState;
  $('s640CmdPadWrap').hidden=!showCmdPad;
  const hudBtn=$('s640AnchorHudBtn');
  if(hudBtn){
   hudBtn.hidden=!showCmdPad;
   if(showCmdPad){
    const ev=typeof Journey.evaluateCareerAnchor==='function'?Journey.evaluateCareerAnchor(s):null;
    hudBtn.classList.toggle('is-anchored',!!ev);
    hudBtn.innerHTML=ev?('<span>🎯 '+ev.name+'</span><span>'+ev.metCount+'/'+ev.totalCount+'</span>'):'<span>🔮 占卜屋</span><span>未錨定</span>';
   }
  }
  if(showCmdPad)hideGoldMenu();

  renderStatusOverlay(s);
  renderScheduleLayer(s);
  renderTalkLayer(s);
  const hasSpecial=renderSpecialEventLayer(s);
  if(hasSpecial)$('s640CmdPadWrap').hidden=true;
  hideCatalogPanel();hideSceneAndNpcLayers();
  const hasDiet=renderDietLayer(s);
  const hasPalace=renderPalaceLayer(s);
  const hasFortune=renderFortuneLayer(s);
  const hasShop=hasFortune?false:renderTownAndShopLayer(s);
  const hasInv=renderInventoryAndWardrobeLayer(s);
  const hasSystem=renderSystemOverlay(s);
  let hasMissing=false,hasAdulthood=false;
  if(s.phase==='daily-missing'&&subMode==='hub'&&!activityState){
   hasMissing=true;
   showSpeakerDialogue('吉普','『不好了！老爺，小姐離家出走了！』\n『小姐不在，這個月什麼也沒辦法做。』',39,null);
   openGoldMenu([466,186,136,132],[
    {label:'等女兒歸來',onClick:()=>{hideGoldMenu();globalThis.PM2Bridge.takeAction('daily-wait');}},
    {label:'向守護神祈禱',onClick:()=>{subMode='system';renderStage(s);}},
    {label:'查看持有物品',onClick:()=>{subMode='inventory';renderStage(s);}},
    {label:'女兒狀況',onClick:()=>{subMode='status';renderStage(s);}},
    {label:'基本資料',onClick:()=>{subMode='status';renderStage(s);}}
   ]);
  }else if(adulthoodReady&&subMode==='hub'&&!activityState){
   hasAdulthood=true;
   showSpeakerDialogue('吉普','『八年的時間像夢一樣的過去了‧‧‧‧‧‧』\n老爺，'+(s.daughter||'小姐')+'已經滿 18 歲，迎來成年結局了！',39,null);
   openGoldMenu([466,206,136,96],[
    {label:'進入成年結局',onClick:()=>{hideGoldMenu();globalThis.PM2Bridge.takeAction('adulthood');}},
    {label:'查看狀態',onClick:()=>{subMode='status';renderStage(s);}},
    {label:'儲存進度',onClick:()=>{subMode='system';renderStage(s);}}
   ]);
  }
  if(hasDiet||hasSystem||hasPalace||hasFortune||hasShop||hasInv||hasMissing||hasAdulthood){$('s640CmdPadWrap').hidden=true;if($('s640AnchorHudBtn'))$('s640AnchorHudBtn').hidden=true;}
  void renderEndingLayer(s);
  renderGenericPhaseOverlay(s);
  renderActivityLayer();
 }

 function bindStageEvents(){
  const map={
   s640BtnStatus:()=>{subMode=subMode==='status'?'hub':'status';renderStage(lastState);},
   s640BtnTalk:()=>{subMode='talk-root';globalThis.PM2Bridge.takeAction('father-talk');},
   s640BtnDiet:()=>{subMode=subMode==='diet'?'hub':'diet';renderStage(lastState);},
   s640BtnWardrobe:()=>{globalThis.PM2Bridge.takeAction('wardrobe');},
   s640BtnTown:()=>{globalThis.PM2Bridge.takeAction('town');},
   s640BtnCastle:()=>{globalThis.PM2Bridge.takeAction('castle');},
   s640BtnItems:()=>{subMode=subMode==='inventory'?'hub':'inventory';renderStage(lastState);},
   s640BtnSystem:()=>{subMode=subMode==='system'?'hub':'system';renderStage(lastState);},
   s640BtnSchedule:()=>{
    if(!lastState||lastState.phase!=='plan')return;
    if(lastState.age>=18&&lastState.monthClosed){globalThis.PM2Bridge.takeAction('adulthood');return;}
    sched.periods=remainingPeriods(lastState);
    sched.slots=[];sched.slotIndex=0;sched.step='category';sched.hoverDesc='';
    lockDebtSlot(lastState);
    subMode='schedule';
    renderStage(lastState);
   },
   s640Gem0:()=>{subMode=subMode==='status'?'hub':'status';renderStage(lastState);},
   s640Gem1:()=>{subMode='talk-root';globalThis.PM2Bridge.takeAction('father-talk');},
   s640Gem2:()=>{if(typeof setClassicPanel==='function')setClassicPanel('files');},
   s640Gem3:()=>{if(typeof setClassicPanel==='function')setClassicPanel('settings');},
   s640Gem4:()=>{subMode=subMode==='diet'?'hub':'diet';renderStage(lastState);},
   s640StatusTab:()=>{subMode='hub';renderStage(lastState);},
   s640StatusLayer:(ev)=>{if(pinnedGuideKey&&!ev.target.closest('#s640StatTooltip')&&!ev.target.closest('[data-stat-key]'))hideStatTooltip(true);},
   s640AnchorHudBtn:()=>{globalThis.PM2Bridge.takeAction('fortune');},
   s640AnimSkip:()=>{$('activitySkip')?.click();}
  };
  for(const [id,fn] of Object.entries(map)){
   const el=$(id);
   if(el)el.onclick=()=>{globalThis.PM2Bridge?.unlockAudio?.();fn();};
  }
  function handleBackOrCancel(){
   if(!lastState||activityState)return;
   if(activeSpecialReply){activeSpecialReply=null;renderStage(lastState);return;}
   if(pinnedGuideKey){hideStatTooltip(true);return;}if(subMode==='status'||subMode==='diet'||subMode==='system'){subMode='hub';hideGoldMenu();renderStage(lastState);return;}
   if(subMode==='inventory'){subMode='hub';if(lastState.phase==='home-items')globalThis.PM2Bridge.takeAction('back');else renderStage(lastState);return;}
   if(subMode==='schedule'){
    const locked=lastState.restaurantDebt?1:0;
    if(sched.step!=='category'){sched.step='category';renderScheduleLayer(lastState);}
    else if(sched.slotIndex>locked){sched.slotIndex--;sched.slots.pop();renderScheduleLayer(lastState);}
    else{subMode='hub';hideGoldMenu();renderStage(lastState);}
    return;
   }
   if(lastState.phase==='father-talk'){
    if(subMode==='talk-sub'||subMode==='talk-allow'){subMode='talk-root';renderStage(lastState);}
    else{subMode='hub';globalThis.PM2Bridge.takeAction('back');}
    return;
   }
   if(lastState.phase==='father-reply'){finishFatherReply();return;}
   const cat=$('s640CatalogPanel');
   if(cat&&!cat.hidden){$('s640CatalogClose')?.click();return;}
   if(['town','fortune','church-visit','castle','castle-guard','castle-officer-result','home-item-offer'].includes(lastState.phase)){
    globalThis.PM2Bridge.takeAction('back');return;
   }
  }
  $('pm2Stage640')?.addEventListener('contextmenu',e=>{e.preventDefault();handleBackOrCancel();});
  addEventListener('keydown',e=>{if(e.key==='Escape')handleBackOrCancel();});
  const frame=$('pm2-frame');
  if(frame&&typeof ResizeObserver!=='undefined')new ResizeObserver(fitStage).observe(frame);
  addEventListener('resize',fitStage);
 }

 globalThis.PM2Classic640={
  getEndingFlow(){return {key:endingFlow.key,stepIndex:endingFlow.stepIndex,totalSteps:endingFlow.steps.length,stage:endingFlow.steps[endingFlow.stepIndex]?.stage||null,asset:endingFlow.steps[endingFlow.stepIndex]?.asset||null};},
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
  onActivityStart(info){
   activityState=activityState||info;
   if(info?.after)lastState=info.after;
  },
  isActivityPlaying(){return !!activityState;},
  onActivityUpdate(info){
   activityState=info;
   if(info?.after)lastState=info.after;
   renderStage(lastState);
  },
  onActivityReset(){
   if(!activityState)return;
   activityState=null;
   cancelAnimationFrame(rafCopy);
  },
  onActivityEnd(){
   if(!activityState)return;
   activityState=null;
   cancelAnimationFrame(rafCopy);
   renderStage(lastState);
   scheduleItineraryContinue();
  },
  onActionSettled(result){
   if(result&&!activityState)scheduleItineraryContinue();
  },
  onError(msg){
   if(!msg)return;
   const stage=$('pm2Stage640');
   if(!stage)return;
   let toast=$('s640ErrorToast');
   if(!toast){
    toast=document.createElement('div');
    toast.id='s640ErrorToast';
    toast.style.cssText='position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:60;background:rgba(120,18,24,.94);color:#fff;border:1px solid #f0c090;padding:6px 14px;font-size:13px;border-radius:4px;max-width:560px;text-align:center;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.5);';
    stage.appendChild(toast);
   }
   toast.textContent=msg;
   toast.hidden=false;
   clearTimeout(toast._t);
   toast._t=setTimeout(()=>{toast.hidden=true;},3500);
  }
 };

 // Daily-event rules pause after each scheduled period (phase "itinerary").
 // The classic screen already collected all three periods, so continue the
 // remaining planned periods automatically once their presentation ends.
 let itineraryContinueQueued=false;
 let itineraryAdvancing=false;
 function scheduleItineraryContinue(){
  if(itineraryContinueQueued||itineraryAdvancing)return;
  itineraryContinueQueued=true;
  setTimeout(()=>{
   itineraryContinueQueued=false;
   const s=globalThis.PM2Bridge?.getState?.();
   if(!s||s.phase!=='itinerary'||activityState||!s.itinerary?.length||itineraryAdvancing)return;
   itineraryAdvancing=true;
   try{
    globalThis.PM2Bridge.takeAction('itinerary-next');
   }finally{
    itineraryAdvancing=false;
   }
  },0);
 }

 bindStageEvents();
 if(globalThis.PM2Bridge?.getDisc?.())void ensureUiArt(globalThis.PM2Bridge.getDisc());
 if(globalThis.PM2Bridge?.getState?.())renderStage(globalThis.PM2Bridge.getState());
})();
