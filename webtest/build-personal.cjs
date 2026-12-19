'use strict'
const fs=require('node:fs')
const {promises:fsp}=fs
const path=require('node:path')
const {openGoldenISO}=require('../rng/iso-media.cjs')
const root=path.resolve(__dirname,'..')
;(async()=>{
 const [iso,out]=process.argv.slice(2)
 if(!iso||!out||path.extname(out).toLowerCase()!=='.html')
  throw Error('Usage: node webtest/build-personal.cjs <original ISO> <personal output.html>')
 const output=path.resolve(out)
 const outside=rel=>path.isAbsolute(rel)||rel==='..'||rel.startsWith('..'+path.sep)
 if(!outside(path.relative(root,output)))throw Error('Private media output must be outside the Git checkout')
 const orig=await fs.openAsBlob(iso)
 const media=await openGoldenISO(orig)
 const files={}
 let bytes=0
 await media.personalMedia(async (path,blob)=>{
  bytes+=blob.size
  if(bytes>96*1024*1024)throw Error('Personal bundle exceeds size bound')
  files[path]=Buffer.from(await blob.arrayBuffer()).toString('base64')
 })
 const pack=JSON.stringify({format:'pm2-personal-media-1',files})
 const source=await fsp.readFile(path.join(__dirname,'Journey.html'),'utf8')
 if(!source.includes('</details>\n<script>'))throw Error('Run npm run build before packaging')
 const html=source.replace('</details>\n<script>','</details>\n<script type="application/json" id="privateGoldenPack">'+pack+'</script>\n<script>')
 await fsp.mkdir(path.dirname(output),{recursive:true})
 if(!outside(path.relative(await fsp.realpath(root),await fsp.realpath(path.dirname(output)))))
  throw Error('Private media output resolves inside the Git checkout')
 // Exclusive creation: never overwrite another personal copy or its data.
 await fsp.writeFile(output,html,{encoding:'utf8',flag:'wx'})
 console.log(JSON.stringify({output,files:Object.keys(files).length,sourceBytes:bytes,htmlBytes:Buffer.byteLength(html)}))
})().catch(e=>{console.error(e.message);process.exitCode=1})
