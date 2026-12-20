'use strict'
;(function(root,factory){
 const api=factory()
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.PM2HdTexturePack=api
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const AGES=Object.freeze([10,11,12,13,14,15,16,17])
 const BODY_FORMS=Object.freeze(['slim','medium','heavy'])
 const OUTFIT_IDS=Object.freeze([43,44,45,46,47,48,49,50,51,52,53])
 const EXTENSIONS=Object.freeze(['webp','png'])
 const FILE_RE=/^(1[0-7])_(slim|medium|heavy)_(4[3-9]|5[0-3])\.(webp|png)$/i

 function clampAge(age){
  const n=Number(age)
  if(!Number.isInteger(n))return 10
  return Math.max(10,Math.min(17,n))
 }
 function normalizeBodyForm(form){
  return BODY_FORMS.includes(form)?form:'medium'
 }
 function normalizeOutfitId(id){
  const n=Number(id)
  return OUTFIT_IDS.includes(n)?n:43
 }
 function portraitKey(age,bodyForm,outfitId,ext='webp'){
  const suffix=EXTENSIONS.includes(String(ext).toLowerCase())?String(ext).toLowerCase():'webp'
  return clampAge(age)+'_'+normalizeBodyForm(bodyForm)+'_'+normalizeOutfitId(outfitId)+'.'+suffix
 }
 function parsePortraitFileName(name){
  const base=String(name||'').split(/[/\\]/).pop()
  const match=FILE_RE.exec(base)
  if(!match)return null
  return {age:Number(match[1]),bodyForm:match[2].toLowerCase(),outfitId:Number(match[3]),ext:match[4].toLowerCase(),key:match[1]+'_'+match[2].toLowerCase()+'_'+match[3]+'.'+match[4].toLowerCase()}
 }
 function candidateKeys(age,bodyForm,outfitId){
  const stem=clampAge(age)+'_'+normalizeBodyForm(bodyForm)+'_'+normalizeOutfitId(outfitId)
  return EXTENSIONS.map(ext=>stem+'.'+ext)
 }
 function joinBaseUrl(baseUrl,fileName){
  const base=String(baseUrl||'').trim().replace(/\/+$/,'')
  if(!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)/i.test(base))return null
  return base+'/'+fileName
 }
 function resolvePortrait(options={}){
  const age=clampAge(options.age)
  const bodyForm=normalizeBodyForm(options.bodyForm)
  const outfitId=normalizeOutfitId(options.outfitId)
  const keys=candidateKeys(age,bodyForm,outfitId)
  const fallback={source:'original',key:keys[0],age,bodyForm,outfitId,url:null}
  if(!options.enabled)return fallback
  const local=options.localKeys instanceof Set?options.localKeys:new Set(options.localKeys||[])
  for(const key of keys){
   if(local.has(key))return {source:'indexeddb',key,age,bodyForm,outfitId,url:null}
  }
  const remote=[]
  for(const key of keys){
   const url=joinBaseUrl(options.baseUrl,key)
   if(url)remote.push({source:'remote',key,age,bodyForm,outfitId,url})
  }
  if(remote.length)return remote[0]
  return fallback
 }
 function expectedPortraitCount(){
  return AGES.length*BODY_FORMS.length*OUTFIT_IDS.length
 }
 return {AGES,BODY_FORMS,OUTFIT_IDS,EXTENSIONS,clampAge,normalizeBodyForm,normalizeOutfitId,portraitKey,parsePortraitFileName,candidateKeys,joinBaseUrl,resolvePortrait,expectedPortraitCount}
})
