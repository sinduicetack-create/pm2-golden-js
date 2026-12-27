'use strict'
// Batch 2A: 256-colour MDATA preference, VACANCE illustrations and sword dojo backdrop T005BX.
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {openGoldenISO,unpackDat,indexedBMP}=require('./iso-media.cjs')
const iso=path.join(__dirname,'..','webtest','local-iso','PM1&2_v10_repaired.iso')
const mediaSrc=fs.readFileSync(path.join(__dirname,'iso-media.cjs'),'utf8')
for(const dir of ['MDATA/FACE','MDATA/SCHOOL','MDATA/JOB','MDATA/VACANCE'])a.ok(mediaSrc.includes("'"+dir+"'"),dir+' in personalDirectories')
if(!fs.existsSync(iso)){console.log('batch2a media checks: local ISO absent, source checks only');process.exit(0)}
const decode=(bytes,h)=>indexedBMP(unpackDat(bytes instanceof ArrayBuffer?bytes:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)),h)
const same=(x,y)=>!!x&&!!y&&x.width===y.width&&x.height===y.height&&Buffer.compare(Buffer.from(x.rgba.buffer),Buffer.from(y.rgba.buffer))===0
;(async()=>{
 const disc=await openGoldenISO(new Blob([fs.readFileSync(iso)]))
 const raw=async p=>{const f=await disc.personalMedia;return p}
 const file=async p=>{
  // Read a disc file through the personal media listing is unnecessary; decode via listDirectory presence instead.
  return (await disc.listDirectory(p.slice(0,p.lastIndexOf('/')))).includes(p.slice(p.lastIndexOf('/')+1))
 }
 for(const id of [1,18,39]){
  const face=await disc.faceById(id)
  a.ok(face&&face.width===96&&face.height===104,'face '+id)
 }
 const bx=await disc.swordAlternateBackdrop()
 a.ok(bx&&bx.width===320&&bx.height===128,'T005BX decodes to the 320x128 dojo backdrop')
 a.ok(await file('MDATA/SCHOOL/T005BX.DAT'))
 const alt=await disc.activityAnimation('sword',undefined,{backdrop:'T005BX'})
 const normal=await disc.activityAnimation('sword')
 a.ok(alt&&alt.frames.length>0,'sword animation accepts the T005BX backdrop')
 a.ok(normal&&normal.frames.length>0,'normal sword class still renders')
 a.notEqual(Buffer.from(alt.frames[0].rgba?.buffer??alt.frames[0]).toString('base64'),Buffer.from(normal.frames[0].rgba?.buffer??normal.frames[0]).toString('base64'),'T005BX backdrop differs from T005BG')
 const names=await disc.listDirectory('MDATA/VACANCE')
 a.equal(names.filter(n=>/^V0\d\d\.DAT$/.test(n)).length,32)
 for(let i=1;i<=32;i++){
  const v=await disc.vacationArt(i)
  a.ok(v&&v.width===640&&v.height===285,'VACANCE V'+String(i).padStart(3,'0'))
 }
 a.equal(await disc.vacationArt(0),null)
 a.equal(await disc.vacationArt(33),null)
 // The decoded pictures must be the 256-colour MDATA originals, not the 16-colour DATA copies.
 const root='C:/Users/wuzha/Desktop/PM2WIN/'
 if(fs.existsSync(root+'MDATA/FACE/F018.DAT')){
  const pairs=[['face',await disc.faceById(18),'FACE/F018.DAT',200],['bx',bx,'SCHOOL/T005BX.DAT',480],['vac',await disc.vacationArt(1),'VACANCE/V001.DAT',480]]
  for(const [label,got,rel,h] of pairs){
   const hi=decode(fs.readFileSync(root+'MDATA/'+rel),h),lo=decode(fs.readFileSync(root+'DATA/'+rel),h)
   a.ok(!same(hi,lo),label+' sources differ')
   a.ok(same(got,hi),label+' uses MDATA 256-colour art')
  }
 }
 console.log('batch2a media checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
