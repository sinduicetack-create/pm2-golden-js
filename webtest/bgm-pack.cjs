'use strict'
;(function(root,factory){
 const api=factory()
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.PM2BgmPack=api
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const TRACKS=Object.freeze(Array.from({length:31},(_,i)=>'G'+String(i+1).padStart(2,'0')))
 const MODES=Object.freeze(['midi-a-mp3','original-pcm','opening-midi'])
 const OPENING_TRACKS=Object.freeze(['G01','G02','G03'])
 const FILE_RE=/^(G(?:0[1-9]|[12][0-9]|3[01]))\.mp3$/i

 function normalizeTrack(track){
  const id=String(track||'').toUpperCase()
  return TRACKS.includes(id)?id:null
 }
 function trackFileName(track){
  const id=normalizeTrack(track)
  return id?id+'.mp3':null
 }
 function parseTrackFileName(name){
  const base=String(name||'').split(/[/\\]/).pop()
  const match=FILE_RE.exec(base)
  if(!match)return null
  const id=match[1].toUpperCase()
  return {id,key:id+'.mp3'}
 }
 function joinBaseUrl(baseUrl,fileName){
  const base=String(baseUrl||'').trim().replace(/\/+$/,'')
  if(!fileName||!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)/i.test(base))return null
  return base+'/'+fileName
 }
 function normalizeMode(value){
  return MODES.includes(value)?value:'midi-a-mp3'
 }
 function resolveTrack(options={}){
  const track=normalizeTrack(options.track)
  const mode=normalizeMode(options.mode)
  const pcmUrl=options.pcmUrl||null
  const mp3Url=options.mp3Url||null
  const sceneAUrl=options.sceneAUrl||null
  if(!track)return {track:null,mode,source:'none',url:null,file:null}
  const file=trackFileName(track)
  if(mode==='original-pcm')return {track,mode,source:pcmUrl?'pcm':'none',url:pcmUrl,file}
  if(mode==='opening-midi'){
   if(OPENING_TRACKS.includes(track)&&mp3Url)return {track,mode,source:'mp3',url:mp3Url,file}
   if(track==='G07'&&sceneAUrl)return {track,mode,source:'a-tone',url:sceneAUrl,file}
   return {track,mode,source:pcmUrl?'pcm':'none',url:pcmUrl,file}
  }
  if(mp3Url)return {track,mode,source:'mp3',url:mp3Url,file}
  if(track==='G07'&&sceneAUrl)return {track,mode,source:'a-tone',url:sceneAUrl,file}
  return {track,mode,source:pcmUrl?'pcm':'none',url:pcmUrl,file}
 }
 function modeLabel(mode){
  return ({
   'midi-a-mp3':'MIDI 音色 A（現代預設）',
   'original-pcm':'原版 PCM 音軌',
   'opening-midi':'開場選項 MIDI 音效'
  })[normalizeMode(mode)]
 }
 return {TRACKS,MODES,OPENING_TRACKS,normalizeTrack,trackFileName,parseTrackFileName,joinBaseUrl,normalizeMode,resolveTrack,modeLabel}
})
