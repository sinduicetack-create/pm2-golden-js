'use strict'
const fs=require('node:fs')
const {promises:fsp}=fs
const path=require('node:path')
const {openGoldenISO,personalByteLimit}=require('../rng/iso-media.cjs')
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
 const source=await fsp.readFile(path.join(__dirname,'Journey.html'),'utf8')
 const pivot='\n<script>'
 const at=source.lastIndexOf(pivot)
 if(at<0)throw Error('Run npm run build before packaging')
 const insert=at+1
 await fsp.mkdir(path.dirname(output),{recursive:true})
 if(!outside(path.relative(await fsp.realpath(root),await fsp.realpath(path.dirname(output)))))
  throw Error('Private media output resolves inside the Git checkout')
 // Exclusive creation and incremental writing avoid a 280 MB JSON string in Node.
 const target=await fsp.open(output,'wx')
 let bytes=0,files=0,htmlBytes=0
 const write=async chunk=>{await target.appendFile(chunk,'utf8');htmlBytes+=Buffer.byteLength(chunk)}
 try{
  await write(source.slice(0,insert))
  await write('<template id="privateGoldenPack" data-format="pm2-personal-media-2">\n')
  await media.personalMedia(async (key,blob)=>{
   bytes+=blob.size
   if(bytes>personalByteLimit)throw Error('Personal bundle exceeds size bound')
   if(!/^[A-Z0-9@._/-]+$/.test(key))throw Error('Unexpected personal path')
   await write('<script type="application/octet-stream" data-path="'+key+'">'+
    Buffer.from(await blob.arrayBuffer()).toString('base64')+'</script>\n')
   files++
  })
  await write('</template>\n'+source.slice(insert))
  await target.close()
 }catch(e){await target.close().catch(()=>{});await fsp.unlink(output).catch(()=>{});throw e}
 console.log(JSON.stringify({output,files,sourceBytes:bytes,htmlBytes}))
})().catch(e=>{console.error(e.message);process.exitCode=1})
