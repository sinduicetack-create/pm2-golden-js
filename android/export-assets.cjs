
'use strict'
const fs=require('node:fs'),p=fs.promises,path=require('node:path')
const {openGoldenISO,personalByteLimit,waveOK}=require('../rng/iso-media.cjs')
;(async()=>{
 const [iso,target]=process.argv.slice(2)
 if(!iso||!target)throw Error('Usage: node android/export-assets.cjs <owned ISO> <new private directory outside checkout>')
 const outside=(root,dest)=>{const r=path.relative(root,dest);return path.isAbsolute(r)||r==='..'||r.startsWith('..'+path.sep)}
 const dest=path.resolve(target),root=await p.realpath(path.join(__dirname,'..'))
 if(!outside(root,dest)||!outside(root,path.join(await p.realpath(path.dirname(dest)),path.basename(dest))))throw Error('Private media must stay outside this checkout')
 const media=await openGoldenISO(await fs.openAsBlob(iso))
 await p.mkdir(dest)
 const prefix=path.join(dest,'media'),files={}
 await p.mkdir(prefix)
 let total=0
 await media.personalMedia(async(key,blob)=>{
  if(!/^(?:@NE\/\d+-\d+|(?:[A-Z0-9_]+\/){1,3}[A-Z0-9_]+\.(?:DAT|WAV|BMP))$/.test(key))throw Error('Unsafe asset name')
  total+=blob.size
  if(total>personalByteLimit)throw Error('Local media exceeds size bound')
  if(key.startsWith('BGM/')&&!await waveOK(blob))throw Error('Invalid soundtrack cue')
  const output=path.join(prefix,key)
  await p.mkdir(path.dirname(output),{recursive:true})
  await p.writeFile(output,Buffer.from(await blob.arrayBuffer()),{flag:'wx'})
  files[key]=blob.size
 })
 await p.writeFile(path.join(prefix,'index.json'),JSON.stringify({format:'pm2-personal-folder-1',files}),{flag:'wx'})
 const base=await p.readFile(path.join(__dirname,'../webtest/Journey.html'),'utf8')
 const source="img-src blob:; media-src blob:; connect-src 'none';"
 if(!base.includes(source))throw Error('Unexpected Journey document CSP')
 // The container additionally restricts the native HTTPS host; standalone web remains connect-src none.
 const doc=base.replace(source,"img-src blob:; media-src 'self' blob:; connect-src 'self';")
 const offset=doc.lastIndexOf('\n<script>')
 if(offset<0)throw Error('Run npm run build')
 await p.writeFile(path.join(dest,'index.html'),doc.slice(0,offset)+'\n<meta id="privateGoldenFolder" data-root="./media/">'+doc.slice(offset),{flag:'wx'})
 console.log(JSON.stringify({assets:Object.keys(files).length,assetBytes:total,bootBytes:Buffer.byteLength(doc)}))
})().catch(e=>{console.error(e.message);process.exitCode=1})
