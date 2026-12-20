
const classicLegacy=new URLSearchParams(location.search).get('mode')==='legacy'
const classicPack=globalThis.PM2HdTexturePack
const classicSettings=globalThis.PM2DisplaySettings
const WEEKDAYS=['日','一','二','三','四','五','六']
const hdState={db:null,keys:new Set(),urls:new Map(),count:0}
let classicPanel='hub'

function classicWeekday(date){
 if(!date)return ''
 const prev=date.year-1
 const leap=(y)=>(y-1)%400===0||((y-1)%100!==0&&y%4===0)
 const lengths=[31,28,31,30,31,30,31,31,30,31,30,31]
 const ordinal=lengths.slice(0,date.month-1).reduce((a,b)=>a+b,date.day)+Number(date.month>2&&leap(date.year))
 const week=(prev+Math.floor(prev/4)-Math.floor(prev/100)+Math.floor(prev/400)+ordinal)%7
 return WEEKDAYS[week]||''
}
function applySpriteScaling(mode){
 const previous=document.body.dataset.scaling
 const scaling=classicSettings.writeScaling(mode)
 document.body.dataset.scaling=scaling
 document.body.classList.toggle('scale-pixel',scaling==='pixel')
 document.body.classList.toggle('scale-smooth',scaling==='smooth')
 const pixel=scaling==='pixel'
 for(const canvas of document.querySelectorAll('canvas')){
  try{classicSettings.applyCanvasScaling(canvas.getContext('2d'),scaling)}catch{}
 }
 const label=classicSettings.displayModeLabel(scaling)
 const hud=$('hudScaleToggle'),setting=$('settingScaleToggle')
 if(hud){
  hud.textContent=label
  hud.setAttribute('aria-pressed',String(!pixel))
  hud.title=pixel?'切換到現代畫質 (2026)':'切換到像素原味 (1997)'
 }
 if(setting){
  setting.textContent=label
  setting.setAttribute('aria-pressed',String(!pixel))
 }
 if(previous&&previous!==scaling){
  if(typeof outfitKey!=='undefined')outfitKey=null
  if(typeof current!=='undefined'&&current&&typeof refreshOutfitArt==='function')void refreshOutfitArt()
  else void applyHdPortrait()
 }
 return scaling
}
function applyAudioSettings(){
 const muted=classicSettings.readMuted()
 const bgm=classicSettings.readVolume('bgm')
 const voiceVol=classicSettings.readVolume('voice')
 if(typeof music!=='undefined'){music.muted=muted;music.volume=bgm}
 if(typeof voice!=='undefined'){voice.muted=muted;voice.volume=voiceVol}
 const bgmEl=$('bgmVolume'),voiceEl=$('voiceVolume'),muteEl=$('audioMute')
 if(bgmEl)bgmEl.value=String(Math.round(bgm*100))
 if(voiceEl)voiceEl.value=String(Math.round(voiceVol*100))
 if(muteEl)muteEl.checked=muted
}
function openClassicOverlay(id){
 const overlay=$(id)
 if(!overlay)return
 overlay.hidden=false
 overlay.dataset.open='true'
}
function closeClassicOverlay(id){
 const overlay=$(id)
 if(!overlay)return
 overlay.hidden=true
 overlay.dataset.open='false'
}
function setClassicPanel(panel){
 classicPanel=panel
 document.body.dataset.panel=panel
 const stats=$('pm2StatsPanel')
 if(stats)stats.hidden=panel!=='stats'
 if(panel==='settings')openClassicOverlay('pm2SettingsPanel')
 else closeClassicOverlay('pm2SettingsPanel')
 if(panel==='schedule')$('planner')?.scrollIntoView({block:'nearest'})
}
function fillStatsPanel(s){
 const box=$('pm2StatsBody')
 if(!box||!s)return
 const app=Journey.appearance(s)
 const health=s.healthRules?Journey.healthStatus(s):null
 const rows=[
  ['姓名',s.daughter],['年齡',s.age+' 歲'],['血型',s.blood+' 型'],
  ['體力',s.stamina],['疲勞',s.stress],['智力',s.intelligence],['感受',s.sense],
  ['氣質',s.temperament],['魅力',s.charm],['道德',s.moral],['信仰',s.faith],
  ['戰士評價',s.warrior],['魔法評價',s.magic],['社交評價',s.social],['家事評價',s.housework],
  ['身高',(app.height/100).toFixed(2)+' cm'],['體重',(app.weight/100).toFixed(2)+' kg'],
  ['體型',({slim:'瘦',medium:'中',heavy:'胖'})[app.form]||app.form],
  ['服裝',outfits[s.outfit??43]],
  ['健康',health?(health.severeSick?'病重':health.sick?'生病':health.severeBad?'不良':health.bad?'要注意':'健康'):'—']
 ]
 box.replaceChildren(...rows.map(([k,v])=>{
  const row=document.createElement('div');row.className='stat-row'
  const key=document.createElement('span');key.textContent=k
  const value=document.createElement('strong');value.textContent=v??'—'
  row.append(key,value)
  return row
 }))
}
function syncClassicHud(s){
 if(classicLegacy)return
 const hud=$('pm2Hud')
 if(!hud)return
 if(!s){
  $('hudDate').textContent='新的育成'
  $('hudAge').textContent='—'
  $('hudGold').textContent='—'
  $('hudStress').textContent='—'
  $('hudHealth').textContent='—'
  return
 }
 const week=classicWeekday(s.date)
 $('hudDate').textContent=s.date.year+'年 '+s.date.month+'月 '+s.date.day+'日　星期'+week
 $('hudAge').textContent=s.age+' 歲'
 $('hudGold').textContent=s.gold+' G'
 $('hudStress').textContent='疲勞 '+s.stress
 const health=s.healthRules?Journey.healthStatus(s):null
 $('hudHealth').textContent=health?(health.sick?'生病':health.bad?'不良':'健康 '+s.stamina):'體力 '+s.stamina
 fillStatsPanel(s)
}
function clickIfPresent(id){
 const node=$(id)
 if(node&&!node.disabled){node.click();return true}
 return false
}
function showPlanner(){
 setClassicPanel('hub')
 $('planner')?.scrollIntoView({block:'nearest'})
 $('confirm')?.focus()
}
function bindCommandBar(){
 const map={
  cmdSchedule(){showPlanner()},
  cmdTalk(){if(!clickIfPresent('father-talk'))$('event').textContent='現在無法進行父女談話。'},
  cmdOut(){if(!clickIfPresent('town')&&!clickIfPresent('castle'))$('event').textContent='現在無法外出。'},
  cmdWardrobe(){if(!clickIfPresent('wardrobe')&&!clickIfPresent('home-items'))setClassicPanel('hub')},
  cmdStats(){setClassicPanel(classicPanel==='stats'?'hub':'stats')},
  cmdFiles(){setClassicPanel('settings')}
 }
 for(const [id,fn] of Object.entries(map))if($(id))$(id).onclick=fn
}
async function openHdDb(){
 if(hdState.db)return hdState.db
 hdState.db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('pm2-hd-texture-pack',1)
  req.onupgradeneeded=()=>{
   const db=req.result
   if(!db.objectStoreNames.contains('portraits'))db.createObjectStore('portraits')
  }
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 return hdState.db
}
async function hdTx(mode,fn){
 const db=await openHdDb()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('portraits',mode)
  const store=tx.objectStore('portraits')
  const result=fn(store)
  tx.oncomplete=()=>resolve(result)
  tx.onerror=()=>reject(tx.error)
 })
}
async function refreshHdInventory(){
 try{
  const db=await openHdDb()
  const keys=await new Promise((resolve,reject)=>{
   const tx=db.transaction('portraits','readonly')
   const req=tx.objectStore('portraits').getAllKeys()
   req.onsuccess=()=>resolve(req.result.map(String))
   req.onerror=()=>reject(req.error)
  })
  hdState.keys=new Set(keys)
  hdState.count=keys.length
 }catch{
  hdState.keys=new Set();hdState.count=0
 }
 const label=$('hdPackCount')
 if(label)label.textContent='已載入 '+hdState.count+' 張 HD 立繪'
 return hdState.count
}
async function storeHdFiles(fileList){
 const files=[...fileList||[]]
 let stored=0
 for(const file of files){
  const parsed=classicPack.parsePortraitFileName(file.name)
  if(!parsed)continue
  await hdTx('readwrite',store=>store.put(file,parsed.key))
  stored++
 }
 await refreshHdInventory()
 if(typeof outfitKey!=='undefined')outfitKey=null
 if(current)void refreshOutfitArt()
 return stored
}
async function clearHdPack(){
 try{await hdTx('readwrite',store=>store.clear())}catch{}
 for(const url of hdState.urls.values())URL.revokeObjectURL(url)
 hdState.urls.clear()
 await refreshHdInventory()
 if(typeof outfitKey!=='undefined')outfitKey=null
 if(current)void refreshOutfitArt()
}
async function localHdBlob(key){
 const db=await openHdDb()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('portraits','readonly')
  const req=tx.objectStore('portraits').get(key)
  req.onsuccess=()=>resolve(req.result||null)
  req.onerror=()=>reject(req.error)
 })
}
async function resolveHdPortrait(age,bodyForm,outfitId){
 const enabled=classicSettings.hdOverridesActive()
 const resolved=classicPack.resolvePortrait({
  enabled,age,bodyForm,outfitId,
  localKeys:hdState.keys,
  baseUrl:classicSettings.readHdBaseUrl()
 })
 if(resolved.source==='original')return null
 if(resolved.source==='indexeddb'){
  if(hdState.urls.has(resolved.key))return {url:hdState.urls.get(resolved.key),key:resolved.key,source:'indexeddb'}
  const blob=await localHdBlob(resolved.key)
  if(!blob)return null
  const url=URL.createObjectURL(blob)
  hdState.urls.set(resolved.key,url)
  return {url,key:resolved.key,source:'indexeddb'}
 }
 if(resolved.source==='remote'&&resolved.url){
  try{
   const response=await fetch(resolved.url,{mode:'cors'})
   if(!response.ok)return null
   const blob=await response.blob()
   const url=URL.createObjectURL(blob)
   return {url,key:resolved.key,source:'remote'}
  }catch{return null}
 }
 return null
}
async function applyHdPortrait(){
 const img=$('hdPortrait'),canvas=$('outfitCanvas'),frame=$('wardrobeArt')
 if(!img)return false
 img.hidden=true
 img.removeAttribute('src')
 if(canvas)canvas.hidden=false
 if(!classicSettings.hdOverridesActive()||!current)return false
 const app=Journey.appearance(current)
 const selected=$('bodyPreview')?.value
 const form=selected&&selected!=='auto'?selected:(app.form||'medium')
 const pose=app.pose||'standing'
 if(pose!=='standing')return false
 const hit=await resolveHdPortrait(current.age,form,current.outfit??43)
 if(!hit)return false
 img.src=hit.url
 img.hidden=false
 img.dataset.key=hit.key
 img.dataset.source=hit.source
 if(frame)frame.hidden=false
 if(canvas)canvas.hidden=true
 if($('outfitCaption'))$('outfitCaption').textContent=current.age+' 歲・'+outfits[current.outfit??43]+'・HD'
 if($('discPortrait'))$('discPortrait').hidden=true
 return true
}
function syncClassicWindow(s){
 if(classicLegacy)return
 const phase=s?.phase||($('setup')?.hidden?'game':'title')
 document.body.dataset.phase=phase
 document.body.classList.toggle('in-game',!!$('game')&&!$('game').hidden)
 document.body.classList.toggle('in-setup',!!$('setup')&&!$('setup').hidden)
 document.body.classList.toggle('in-adventure',!!$('adventureLab')&&!$('adventureLab').hidden)
 syncClassicHud(s)
 if(s&&classicPanel==='schedule')setClassicPanel('hub')
 const hdToggle=$('hdPackToggle')
 if(hdToggle)hdToggle.checked=classicSettings.readHdEnabled()
 const hdUrl=$('hdPackBaseUrl')
 if(hdUrl&&document.activeElement!==hdUrl)hdUrl.value=classicSettings.readHdBaseUrl()
 applyAudioSettings()
 applySpriteScaling(classicSettings.readScaling())
 void applyHdPortrait()
}
function bindClassicSettings(){
 $('hudSettings')?.addEventListener('click',()=>setClassicPanel(classicPanel==='settings'?'hub':'settings'))
 $('hudScaleToggle')?.addEventListener('click',()=>applySpriteScaling(classicSettings.readScaling()==='pixel'?'smooth':'pixel'))
 $('settingScaleToggle')?.addEventListener('click',()=>applySpriteScaling(classicSettings.readScaling()==='pixel'?'smooth':'pixel'))
 $('settingsClose')?.addEventListener('click',()=>setClassicPanel('hub'))
 $('statsClose')?.addEventListener('click',()=>setClassicPanel('hub'))
 $('hdPackToggle')?.addEventListener('change',e=>{
  classicSettings.writeHdEnabled(e.target.checked)
  if(typeof outfitKey!=='undefined')outfitKey=null
  if(current)void refreshOutfitArt()
  else void applyHdPortrait()
 })
 $('hdPackBaseUrl')?.addEventListener('change',e=>{
  classicSettings.writeHdBaseUrl(e.target.value)
  e.target.value=classicSettings.readHdBaseUrl()
  if(typeof outfitKey!=='undefined')outfitKey=null
  if(current)void refreshOutfitArt()
 })
 $('hdPackFolder')?.addEventListener('change',e=>{void storeHdFiles(e.target.files);e.target.value=''})
 $('hdPackFiles')?.addEventListener('change',e=>{void storeHdFiles(e.target.files);e.target.value=''})
 $('hdPackClear')?.addEventListener('click',()=>void clearHdPack())
 $('bgmVolume')?.addEventListener('input',e=>{classicSettings.writeVolume('bgm',Number(e.target.value)/100);applyAudioSettings()})
 $('voiceVolume')?.addEventListener('input',e=>{classicSettings.writeVolume('voice',Number(e.target.value)/100);applyAudioSettings()})
 $('audioMute')?.addEventListener('change',e=>{classicSettings.writeMuted(e.target.checked);applyAudioSettings()})
 $('legacyLink')?.addEventListener('click',e=>{
  e.preventDefault()
  const url=new URL(location.href);url.searchParams.set('mode','legacy');location.href=url.href
 })
}
function installCanvasScalingHook(){
 const original=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,attrs){
  const ctx=original.call(this,type,attrs)
  if(ctx&&type==='2d')classicSettings.applyCanvasScaling(ctx,classicSettings.readScaling())
  return ctx
 }
}
function bootClassicWindow(){
 if(classicLegacy){
  document.body.classList.add('legacy-notebook')
  return
 }
 document.body.classList.add('classic-window')
 installCanvasScalingHook()
 bindCommandBar()
 bindClassicSettings()
 applySpriteScaling(classicSettings.readScaling())
 applyAudioSettings()
 void refreshHdInventory()
 syncClassicWindow(typeof current!=='undefined'?current:null)
}
bootClassicWindow()
