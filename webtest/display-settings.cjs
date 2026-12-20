'use strict'
;(function(root,factory){
 const api=factory()
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.PM2DisplaySettings=api
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const KEYS=Object.freeze({
  scaling:'pm2-golden-sprite-scaling',
  hdEnabled:'pm2-golden-hd-pack-enabled',
  hdBaseUrl:'pm2-golden-hd-pack-base-url',
  bgmVolume:'pm2-golden-bgm-volume',
  voiceVolume:'pm2-golden-voice-volume',
  muted:'pm2-golden-audio-muted',
  bgmMode:'pm2-golden-bgm-mode',
  bgmBaseUrl:'pm2-golden-bgm-base-url'
 })
 function memoryStorage(seed){
  const data=Object.assign(Object.create(null),seed||{})
  return {
   getItem(key){return Object.hasOwn(data,key)?data[key]:null},
   setItem(key,value){data[key]=String(value)},
   removeItem(key){delete data[key]}
  }
 }
 function storageOf(storage){
  if(storage)return storage
  try{if(typeof localStorage!=='undefined')return localStorage}catch{}
  return memoryStorage()
 }
 function normalizeScaling(value){
  return value==='smooth'?'smooth':'pixel'
 }
 function readScaling(storage){
  return normalizeScaling(storageOf(storage).getItem(KEYS.scaling))
 }
 function writeScaling(value,storage){
  const next=normalizeScaling(value)
  storageOf(storage).setItem(KEYS.scaling,next)
  return next
 }
 function readHdEnabled(storage){
  return storageOf(storage).getItem(KEYS.hdEnabled)==='1'
 }
 function writeHdEnabled(enabled,storage){
  storageOf(storage).setItem(KEYS.hdEnabled,enabled?'1':'0')
  return !!enabled
 }
 function normalizeBaseUrl(value){
  const text=String(value||'').trim()
  if(!text)return ''
  try{
   const url=new URL(text)
   const local=url.protocol==='http:'&&(url.hostname==='localhost'||url.hostname==='127.0.0.1')
   if(url.protocol!=='https:'&&!local)return ''
   return url.href.replace(/\/+$/,'')
  }catch{return ''}
 }
 function readHdBaseUrl(storage){
  return normalizeBaseUrl(storageOf(storage).getItem(KEYS.hdBaseUrl)||'')
 }
 function writeHdBaseUrl(value,storage){
  const next=normalizeBaseUrl(value)
  if(next)storageOf(storage).setItem(KEYS.hdBaseUrl,next)
  else storageOf(storage).removeItem(KEYS.hdBaseUrl)
  return next
 }
 function clampVolume(value,fallback=0.8){
  const n=Number(value)
  if(!Number.isFinite(n))return fallback
  return Math.max(0,Math.min(1,n))
 }
 function readVolume(kind,storage){
  const key=kind==='voice'?KEYS.voiceVolume:KEYS.bgmVolume
  const raw=storageOf(storage).getItem(key)
  return raw==null?(kind==='voice'?1:0.7):clampVolume(raw,kind==='voice'?1:0.7)
 }
 function writeVolume(kind,value,storage){
  const key=kind==='voice'?KEYS.voiceVolume:KEYS.bgmVolume
  const next=clampVolume(value,kind==='voice'?1:0.7)
  storageOf(storage).setItem(key,String(next))
  return next
 }
 function readMuted(storage){
  return storageOf(storage).getItem(KEYS.muted)==='1'
 }
 function writeMuted(muted,storage){
  storageOf(storage).setItem(KEYS.muted,muted?'1':'0')
  return !!muted
 }
 function applyCanvasScaling(ctx,scaling){
  if(!ctx)return ctx
  const smooth=normalizeScaling(scaling)==='smooth'
  ctx.imageSmoothingEnabled=smooth
  if(smooth)ctx.imageSmoothingQuality='high'
  return ctx
 }
 function hdOverridesActive(storage){
  return readScaling(storage)==='smooth'&&readHdEnabled(storage)
 }
 function displayModeLabel(scaling){
  return normalizeScaling(scaling)==='smooth'?'現代畫質 (2026)':'像素原味 (1997)'
 }
 function normalizeBgmMode(value){
  return ['midi-a-mp3','original-pcm','opening-midi'].includes(value)?value:'midi-a-mp3'
 }
 function readBgmMode(storage){
  return normalizeBgmMode(storageOf(storage).getItem(KEYS.bgmMode))
 }
 function writeBgmMode(value,storage){
  const next=normalizeBgmMode(value)
  storageOf(storage).setItem(KEYS.bgmMode,next)
  return next
 }
 function readBgmBaseUrl(storage){
  return normalizeBaseUrl(storageOf(storage).getItem(KEYS.bgmBaseUrl)||'')
 }
 function writeBgmBaseUrl(value,storage){
  const next=normalizeBaseUrl(value)
  if(next)storageOf(storage).setItem(KEYS.bgmBaseUrl,next)
  else storageOf(storage).removeItem(KEYS.bgmBaseUrl)
  return next
 }
 return {KEYS,memoryStorage,normalizeScaling,readScaling,writeScaling,readHdEnabled,writeHdEnabled,normalizeBaseUrl,readHdBaseUrl,writeHdBaseUrl,clampVolume,readVolume,writeVolume,readMuted,writeMuted,applyCanvasScaling,hdOverridesActive,displayModeLabel,normalizeBgmMode,readBgmMode,writeBgmMode,readBgmBaseUrl,writeBgmBaseUrl}
})
