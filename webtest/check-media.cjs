const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs')
const base=process.argv[2]
if(!base)throw Error('Supply read-only PM2WIN sample directory')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage({viewport:{width:390,height:820},hasTouch:true,offline:true})
 const bad=[]
 p.on('pageerror',e=>bad.push(e.message))
 p.on('request',r=>{if(/^(http|ws)/.test(r.url()))bad.push(r.url())})
 p.setDefaultTimeout(6000)
 await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
 await p.locator('#mediaTools summary').tap()
 const data=await p.evaluate(async()=>{
  const c=new AudioContext(),sink=c.createMediaStreamDestination(),osc=c.createOscillator()
  await c.resume();osc.connect(sink);osc.start()
  const rec=new MediaRecorder(sink.stream,{mimeType:'audio/mp4;codecs=mp4a.40.2',audioBitsPerSecond:192000})
  const buffers=[]
  rec.ondataavailable=e=>buffers.push(e.data)
  await new Promise(r=>{rec.onstop=r;rec.start();setTimeout(()=>rec.stop(),1000)})
  osc.stop();await c.close()
  return [...new Uint8Array(await new Blob(buffers).arrayBuffer())]
 })
 const file=(name,mimeType,buffer)=>({name,mimeType,buffer})
 await p.locator('#files').setInputFiles([
 file('正體.txt','text/plain',Buffer.from('a4a4a4e5','hex')),
 file('F001.bmp','image/bmp',fs.readFileSync(path.join(base,'mdata/Res/F001.bmp'))),
 file('T001.wav','audio/wav',fs.readFileSync(path.join(base,'Voice/T001.wav'))),
 ...['a','b'].map(id=>file(id+'.m4a','audio/mp4',Buffer.from(data)))])
 await p.waitForFunction(()=>document.querySelector('#tracks').length===2)
 assert.match(await p.locator('#decoded').innerText(),/中文/)
 for(const width of [390,820,1280]){
  await p.setViewportSize({width,height:820})
  const {width:w,height:h}=await p.locator('#preview').boundingBox()
  assert(Math.abs(w/h-4/3)<0.01)
 }
 await p.locator('#play').tap()
 await p.waitForFunction(()=>music.currentTime>0.1&&music.loop)
 await p.locator('#tracks').selectOption({index:1})
 await p.waitForFunction(()=>music.currentTime>0.1&&music.src===document.querySelector('#tracks').value)
 await p.locator('#say').tap()
 await p.waitForFunction(()=>voice.currentTime>0&&music.paused)
 await p.waitForFunction(()=>voice.ended&&!music.paused)
 await p.locator('#stop').tap()
 assert.deepEqual(bad,[])
 console.log('PASS Edge local BMP, Big5, synthesized AAC-LC, T001 WAV, switch and resume')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
