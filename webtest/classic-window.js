
const classicLegacy=new URLSearchParams(location.search).get('mode')==='legacy'
const classicPack=globalThis.PM2HdTexturePack
const classicBgm=globalThis.PM2BgmPack
const classicSettings=globalThis.PM2DisplaySettings
const WEEKDAYS=['日','一','二','三','四','五','六']
const hdState={db:null,keys:new Set(),urls:new Map(),count:0}
const bgmState={db:null,keys:new Set(),urls:new Map(),count:0,pending:new Set()}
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
  if(typeof refreshRoomArt==='function')void refreshRoomArt()
 }
 return scaling
}
function readShellFlag(key){
 try{return localStorage.getItem(key)!=='0'}catch{return true}
}
function writeShellFlag(key,on){
 try{localStorage.setItem(key,on?'1':'0')}catch{}
}
function syncIsoApplyState(){
 const state=$('isoApplyState')
 if(!state)return
 const status=$('discStatus')
 const file=$('discFile')?.files?.[0]
 const text=(status?.textContent||'').trim()
 let label
 if(status?.dataset.localIso==='loaded'&&!file)label='已自動套用本機 ISO（webtest/local-iso/）'
 else if(file)label='已選擇：'+file.name
 else label='尚未選擇 ISO 檔'
 if(state.textContent!==label)state.textContent=label
}
function applyAudioSettings(){
 const muted=classicSettings.readMuted()
 const bgm=classicSettings.readVolume('bgm')
 const voiceVol=classicSettings.readVolume('voice')
 const bgmOn=readShellFlag('pm2-shell-bgm-on'),sfxOn=readShellFlag('pm2-shell-sfx-on')
 if(typeof music!=='undefined'){music.muted=muted||!bgmOn;music.volume=bgm}
 if(typeof voice!=='undefined'){voice.muted=muted||!sfxOn;voice.volume=voiceVol}
 const bgmEl=$('bgmVolume'),voiceEl=$('voiceVolume'),muteEl=$('audioMute')
 if(bgmEl)bgmEl.value=String(Math.round(bgm*100))
 if(voiceEl)voiceEl.value=String(Math.round(voiceVol*100))
 if(muteEl)muteEl.checked=muted
 const bgmToggle=$('bgmToggle'),sfxToggle=$('sfxToggle')
 if(bgmToggle)bgmToggle.checked=bgmOn
 if(sfxToggle)sfxToggle.checked=sfxOn
 if($('bgmVolumeOut'))$('bgmVolumeOut').textContent=String(Math.round(bgm*100))
 if($('voiceVolumeOut'))$('voiceVolumeOut').textContent=String(Math.round(voiceVol*100))
 syncBgmModeUi()
}
function currentBgmStatusText(){
 const mode=classicSettings.readBgmMode()
 const label=classicBgm.modeLabel(mode)
 return '目前配樂：'+label+'　已載入 '+bgmState.count+' 首 MP3'
}
function syncBgmModeUi(){
 const mode=classicSettings.readBgmMode()
 for(const id of ['settingBgmMode','titleBgmMode']){
  const node=$(id)
  if(node&&node.value!==mode)node.value=mode
 }
 const status=currentBgmStatusText()
 if($('settingBgmStatus'))$('settingBgmStatus').textContent=status
 if($('titleBgmStatus'))$('titleBgmStatus').textContent=status
 const url=$('bgmPackBaseUrl')
 if(url&&document.activeElement!==url)url.value=classicSettings.readBgmBaseUrl()
}
function setBgmMode(mode){
 classicSettings.writeBgmMode(mode)
 syncBgmModeUi()
 if(typeof refreshSceneAudio==='function')refreshSceneAudio()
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
const shellDocked=()=>!classicLegacy&&!qaMode&&!!$('pm2Lower')
function scrollToShellPanel(id){
 const target=$(id)
 if(!target)return
 target.scrollIntoView({behavior:'smooth',block:'start'})
 target.classList.remove('shell-flash')
 void target.offsetWidth
 target.classList.add('shell-flash')
}
function setClassicPanel(panel){
 if(shellDocked()&&(panel==='settings'||panel==='files')){
  // Shell settings/files live in the lower webpage section: never open an overlay over the game.
  classicPanel='hub'
  document.body.dataset.panel='hub'
  for(const id of ['pm2SchedulePanel','pm2DietPanel'])closeClassicOverlay(id)
  const stats=$('pm2StatsPanel')
  if(stats)stats.hidden=true
  scrollToShellPanel(panel==='files'?'pm2FilesPanel':'pm2SettingsPanel')
  return
 }
 classicPanel=panel
 document.body.dataset.panel=panel
 const stats=$('pm2StatsPanel')
 if(stats)stats.hidden=panel!=='stats'
 if(panel==='schedule')openClassicOverlay('pm2SchedulePanel')
 else closeClassicOverlay('pm2SchedulePanel')
 if(panel==='diet')openClassicOverlay('pm2DietPanel')
 else closeClassicOverlay('pm2DietPanel')
 if(panel==='files')openClassicOverlay('pm2FilesPanel')
 else closeClassicOverlay('pm2FilesPanel')
 if(panel==='settings')openClassicOverlay('pm2SettingsPanel')
 else closeClassicOverlay('pm2SettingsPanel')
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
  if($('hudName'))$('hudName').textContent='女兒'
  $('hudAge').textContent='—'
  $('hudGold').textContent='—'
  $('hudStress').textContent='—'
  $('hudHealth').textContent='—'
  return
 }
 const week=classicWeekday(s.date)
 $('hudDate').textContent=s.date.year+'年 '+s.date.month+'月 '+s.date.day+'日　星期'+week
 if($('hudName'))$('hudName').textContent=s.daughter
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
 if(typeof current!=='undefined'&&current&&typeof render==='function'&&!$('period0'))render(current)
 setClassicPanel('schedule')
 const panel=$('pm2SchedulePanel')
 if(panel){panel.hidden=false;panel.dataset.open='true'}
 $('confirm')?.focus()
}
function bindCommandBar(){
 const map={
  cmdSchedule(){if(typeof unlockSceneAudio==='function')unlockSceneAudio();showPlanner()},
  cmdTalk(){if(!clickIfPresent('father-talk'))$('event').textContent='現在無法進行父女談話。'},
  cmdOut(){if(!clickIfPresent('town')&&!clickIfPresent('castle'))$('event').textContent='現在無法外出。'},
  cmdWardrobe(){if(!clickIfPresent('wardrobe')&&!clickIfPresent('home-items'))setClassicPanel('hub')},
  cmdStats(){setClassicPanel(classicPanel==='stats'?'hub':'stats')},
  cmdDiet(){setClassicPanel(classicPanel==='diet'?'hub':'diet')},
  cmdFiles(){setClassicPanel(classicPanel==='files'?'hub':'files')},
  cmdSettings(){setClassicPanel(classicPanel==='settings'?'hub':'settings')}
 }
 for(const [id,fn] of Object.entries(map))if($(id))$(id).onclick=()=>{if(typeof unlockSceneAudio==='function')unlockSceneAudio();fn()}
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
 if(qaMode&&s?.phase==='plan')setClassicPanel('schedule')
 else if(s&&classicPanel==='schedule'&&s.phase!=='plan')setClassicPanel('hub')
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
 $('scheduleClose')?.addEventListener('click',()=>setClassicPanel('hub'))
 $('dietClose')?.addEventListener('click',()=>setClassicPanel('hub'))
 $('filesClose')?.addEventListener('click',()=>setClassicPanel('hub'))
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
 $('settingBgmMode')?.addEventListener('change',e=>setBgmMode(e.target.value))
 $('titleBgmMode')?.addEventListener('change',e=>setBgmMode(e.target.value))
 $('bgmPackBaseUrl')?.addEventListener('change',e=>{
  classicSettings.writeBgmBaseUrl(e.target.value)
  e.target.value=classicSettings.readBgmBaseUrl()
  void preloadBgmPack().then(()=>{syncBgmModeUi();if(typeof refreshSceneAudio==='function')refreshSceneAudio()})
 })
 $('bgmPackFolder')?.addEventListener('change',e=>{void storeBgmFiles(e.target.files);e.target.value=''})
 $('bgmPackFiles')?.addEventListener('change',e=>{void storeBgmFiles(e.target.files);e.target.value=''})
 $('bgmPackClear')?.addEventListener('click',()=>void clearBgmPack())
 $('bgmVolume')?.addEventListener('input',e=>{classicSettings.writeVolume('bgm',Number(e.target.value)/100);applyAudioSettings()})
 $('voiceVolume')?.addEventListener('input',e=>{classicSettings.writeVolume('voice',Number(e.target.value)/100);applyAudioSettings()})
 $('audioMute')?.addEventListener('change',e=>{classicSettings.writeMuted(e.target.checked);applyAudioSettings()})
 $('bgmToggle')?.addEventListener('change',e=>{writeShellFlag('pm2-shell-bgm-on',e.target.checked);applyAudioSettings()})
 $('sfxToggle')?.addEventListener('change',e=>{writeShellFlag('pm2-shell-sfx-on',e.target.checked);applyAudioSettings()})
 for(const btn of document.querySelectorAll('#pm2Lower .shell-pick')){
  btn.addEventListener('click',()=>{const input=$(btn.dataset.pick);if(input)input.click()})
 }
 $('isoApplyBtn')?.addEventListener('click',()=>{
  const input=$('discFile')
  if(input?.files?.length){if(typeof loadSelectedDisc==='function')loadSelectedDisc()}
  else input?.click()
  syncIsoApplyState()
 })
 $('discFile')?.addEventListener('change',()=>setTimeout(syncIsoApplyState,0))
 $('discReload')?.addEventListener('click',()=>setTimeout(syncIsoApplyState,0))
 const discStatus=$('discStatus')
 if(discStatus)new MutationObserver(syncIsoApplyState).observe(discStatus,{childList:true,characterData:true,subtree:true,attributes:true})
 syncIsoApplyState()
 $('legacyLink')?.addEventListener('click',e=>{
  e.preventDefault()
  const url=new URL(location.href);url.searchParams.set('mode','legacy');location.href=url.href
 })
}
async function openBgmDb(){
 if(bgmState.db)return bgmState.db
 bgmState.db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('pm2-bgm-pack',1)
  req.onupgradeneeded=()=>{
   const db=req.result
   if(!db.objectStoreNames.contains('tracks'))db.createObjectStore('tracks')
  }
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 return bgmState.db
}
async function bgmTx(mode,fn){
 const db=await openBgmDb()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('tracks',mode)
  const store=tx.objectStore('tracks')
  const result=fn(store)
  tx.oncomplete=()=>resolve(result)
  tx.onerror=()=>reject(tx.error)
 })
}
async function refreshBgmInventory(){
 try{
  const db=await openBgmDb()
  const keys=await new Promise((resolve,reject)=>{
   const tx=db.transaction('tracks','readonly')
   const req=tx.objectStore('tracks').getAllKeys()
   req.onsuccess=()=>resolve(req.result.map(String))
   req.onerror=()=>reject(req.error)
  })
  bgmState.keys=new Set(keys)
  bgmState.count=keys.length
 }catch{
  bgmState.keys=new Set();bgmState.count=0
 }
 const label=$('bgmPackCount')
 if(label)label.textContent='已載入 '+bgmState.count+' 首 MP3'
 syncBgmModeUi()
 return bgmState.count
}
async function localBgmBlob(key){
 const db=await openBgmDb()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('tracks','readonly')
  const req=tx.objectStore('tracks').get(key)
  req.onsuccess=()=>resolve(req.result||null)
  req.onerror=()=>reject(req.error)
 })
}
async function ensureBgmUrl(track){
 const id=classicBgm.normalizeTrack(track)
 const file=classicBgm.trackFileName(id)
 if(!id||!file)return null
 if(bgmState.urls.has(id))return bgmState.urls.get(id)
 if(bgmState.keys.has(file)){
  const blob=await localBgmBlob(file)
  if(blob){
   const url=URL.createObjectURL(blob)
   bgmState.urls.set(id,url)
   return url
  }
 }
 const remote=classicBgm.joinBaseUrl(classicSettings.readBgmBaseUrl(),file)
 if(remote){
  try{
   const response=await fetch(remote,{mode:'cors'})
   if(response.ok){
    const blob=await response.blob()
    const url=URL.createObjectURL(blob)
    bgmState.urls.set(id,url)
    return url
   }
  }catch{}
 }
 return null
}
async function preloadBgmPack(){
 await refreshBgmInventory()
 await Promise.all(classicBgm.TRACKS.map(track=>ensureBgmUrl(track)))
 syncBgmModeUi()
 if(typeof refreshSceneAudio==='function'&&typeof sceneEnabled!=='undefined'&&sceneEnabled)refreshSceneAudio()
}
async function storeBgmFiles(fileList){
 const files=[...fileList||[]]
 for(const file of files){
  const parsed=classicBgm.parseTrackFileName(file.name)
  if(!parsed)continue
  await bgmTx('readwrite',store=>store.put(file,parsed.key))
  if(bgmState.urls.has(parsed.id)){
   URL.revokeObjectURL(bgmState.urls.get(parsed.id))
   bgmState.urls.delete(parsed.id)
  }
 }
 await preloadBgmPack()
}
async function clearBgmPack(){
 try{await bgmTx('readwrite',store=>store.clear())}catch{}
 for(const url of bgmState.urls.values())URL.revokeObjectURL(url)
 bgmState.urls.clear()
 await refreshBgmInventory()
 if(typeof refreshSceneAudio==='function')refreshSceneAudio()
}
function resolveSceneBgm(track){
 const id=classicBgm.normalizeTrack(track)
 const pcm=typeof scenePCM!=='undefined'?scenePCM[id]:null
 const mp3=id&&bgmState.urls.get(id)
 const resolved=classicBgm.resolveTrack({
  mode:classicSettings.readBgmMode(),
  track:id,
  mp3Url:mp3||null,
  pcmUrl:pcm||null,
  sceneAUrl:typeof sceneA!=='undefined'?sceneA:null
 })
 if(id&&!mp3&&(bgmState.keys.has(classicBgm.trackFileName(id))||classicSettings.readBgmBaseUrl())&&!bgmState.pending.has(id)){
  bgmState.pending.add(id)
  void ensureBgmUrl(id).then(url=>{
   bgmState.pending.delete(id)
   if(url&&typeof refreshSceneAudio==='function')refreshSceneAudio()
  }).catch(()=>{bgmState.pending.delete(id)})
 }
 return resolved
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
 if(classicLegacy||qaMode){
  // Legacy notebook / QA keep the original arrangement: tools and shell panels back inside the frame.
  const frame=$('pm2-frame'),tools=$('pm2Tools'),slot=$('settingsToolsSlot')
  if(tools){
   for(const node of [$('save'),$('read')?.closest('label'),$('resume')])if(node)tools.prepend(node)
   const resume=$('resume'),read=$('read')?.closest('label'),save=$('save')
   if(save&&read&&resume){tools.prepend(resume);tools.prepend(read);tools.prepend(save)}
   if(classicLegacy)frame?.append(tools)
   else if(slot)slot.append(tools)
  }
  for(const id of ['pm2FilesPanel','pm2SettingsPanel']){const panel=$(id);if(panel&&frame){const err=$('error');err.parentElement.insertBefore(panel,err)}}
 }
 if(classicLegacy){
  document.body.classList.add('legacy-notebook')
  return
 }
 document.body.classList.add('classic-window')
 if(qaMode)document.body.classList.add('qa-mode')
 else{
  const tools=$('pm2Tools')
  // Rei-style shell: tools are statically docked in #pm2IsoPanel (lower webpage section).
  const dockShellTools=()=>{
   const isoHost=$('pm2IsoPanel'),filesSlot=$('pm2FilesSlot')
   if(tools&&isoHost&&!isoHost.contains(tools))isoHost.append(tools)
   if(filesSlot){
    for(const node of [$('save'),$('read')?.closest('label'),$('resume')]){
     if(node&&node.parentElement!==filesSlot)filesSlot.append(node)
    }
   }
   for(const id of ['pm2SettingsPanel','pm2FilesPanel']){
    const panel=$(id)
    if(panel){panel.hidden=false;panel.dataset.open='false'}
   }
   const disc=$('discTools')
   if(disc)disc.open=true
  }
  dockShellTools()
 }
 installCanvasScalingHook()
 bindCommandBar()
 bindClassicSettings()
 applySpriteScaling(classicSettings.readScaling())
 applyAudioSettings()
 if(!qaMode&&$('activityDaily'))$('activityDaily').checked=true
 void refreshHdInventory()
 void preloadBgmPack()
 syncClassicWindow(typeof current!=='undefined'?current:null)
}
bootClassicWindow()
