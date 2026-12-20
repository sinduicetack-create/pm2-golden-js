'use strict'
const a=require('node:assert/strict')
const {openGoldenFolder}=require('./iso-media.cjs')
const served=new Map(),calls=[]
const base='https://appassets.androidplatform.net/'
global.location=new URL(base+'index.html')
global.fetch=async(url,options)=>{
 const p=String(url)
 a.ok(p.startsWith(base+'media/'));a.equal(options.redirect,'error')
 const key=p.slice((base+'media/').length);calls.push(key)
 return served.has(key)?new Response(served.get(key)):new Response(null,{status:404})
}
const files={'MDATA/RES/F001.BMP':3,'BGM/G01.WAV':44,'BGM/G31.WAV':170,'@NE/0-64':64}
served.set('index.json',JSON.stringify({format:'pm2-personal-folder-1',files}))
served.set('MDATA/RES/F001.BMP',new Uint8Array(3))
;(async()=>{
 await a.rejects(()=>openGoldenFolder('https://example.org/media/'))
 const media=await openGoldenFolder('./media/')
 a.deepEqual(calls,['index.json'])
 a.deepEqual(media.streamMusic(),['G01','G31'].map(id=>({id,url:base+'media/BGM/'+id+'.WAV'})))
 a.deepEqual(calls,['index.json'])
 a.equal((await media.portrait()).size,3)
 a.deepEqual(calls,['index.json','MDATA/RES/F001.BMP'])
 assertNone()
 await a.rejects(()=>media.adventureMap('RPGE'),/Missing local media/)
 assertNone()
 served.set('index.json',JSON.stringify({format:'pm2-personal-folder-1',files:{...files,'PM2WIN.EXE':1}}))
 await a.rejects(()=>openGoldenFolder('./media/'),/Invalid local asset/)
 function assertNone(){a.equal(calls.some(k=>k.startsWith('BGM/')),false)}
})().catch(e=>{console.error(e);process.exitCode=1})
