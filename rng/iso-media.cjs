'use strict'
// Read a bounded subset of ISO 9660, ECMA-119 §9.4/§9.7. Never mount or fetch the image.
const SECTOR=2048
const read=async(file,start,len)=>{
 if(start<0||len<0||start+len>file.size)throw Error('光碟映像資料超出範圍')
 return new DataView(await file.slice(start,start+len).arrayBuffer())
}
function numberPair(d,p,size){
 const n=size===2?d.getUint16(p,true):d.getUint32(p,true)
 const m=size===2?d.getUint16(p+size):d.getUint32(p+size)
 if(n!==m)throw Error('光碟映像的目錄數值不一致')
 return n
}
function ascii(d,p,n){return String.fromCharCode(...new Uint8Array(d.buffer,d.byteOffset+p,n))}
function record(d,p,limit){
 const len=d.getUint8(p)
 if(len<34||p+len>limit)throw Error('光碟目錄記錄已損毀')
 const idlen=d.getUint8(p+32)
 if(!idlen||33+idlen>len)throw Error('光碟檔名已損毀')
 const flags=d.getUint8(p+25)
 return {len,name:ascii(d,p+33,idlen).replace(/;[0-9]+$/,'').toUpperCase(),
  size:numberPair(d,p+10,4),start:(numberPair(d,p+2,4)+d.getUint8(p+1))*SECTOR,
  flags,unit:d.getUint8(p+26),gap:d.getUint8(p+27)}
}
async function openGoldenISO(file){
 let descriptor
 for(let i=16;i<80&&file.size>=(i+1)*SECTOR;i++){
  const d=await read(file,i*SECTOR,SECTOR)
  if(ascii(d,1,5)!=='CD001'||d.getUint8(6)!==1)break
  if(d.getUint8(0)===1){descriptor=d;break}
  if(d.getUint8(0)===255)break
 }
 if(!descriptor||numberPair(descriptor,128,2)!==SECTOR)throw Error('不是支援的 ISO 9660 映像（2048 位元組區塊）')
 const root=record(descriptor,156,190),dirs=new Map()
 const entries=async r=>{
  if(!(r.flags&2)||r.flags&128||r.unit||r.gap||!r.size||r.size>256*1024)throw Error('不支援的光碟目錄')
  if(dirs.has(r.start))return dirs.get(r.start)
  const d=await read(file,r.start,r.size), files=new Map()
  for(let p=0;p<r.size;){
   if(d.getUint8(p)===0){p=(Math.floor(p/SECTOR)+1)*SECTOR;continue}
   const f=record(d,p,Math.min(r.size,(Math.floor(p/SECTOR)+1)*SECTOR));p+=f.len
   if(f.name==='\x00'||f.name==='\x01')continue
   if(files.has(f.name))throw Error('光碟目錄出現重複的檔案')
   files.set(f.name,f)
  }
  dirs.set(r.start,files);return files
 }
 async function find(path){
  let current=root
  for(const segment of path.toUpperCase().split('/')){
   current=(await entries(current)).get(segment)
   if(!current)return null
  }
  return current
 }
 const [exe,portrait]=await Promise.all([find('PM2WIN.EXE'),find('MDATA/RES/F001.BMP')])
 if(!exe||exe.flags&2||!portrait||portrait.flags&2)throw Error('找不到黃金合輯二代的檔案結構，請選一、二代光碟 ISO')
 async function asset(path,mime,cap){
  const r=await find(path)
  if(!r||r.flags&(2|128)||r.unit||r.gap)return null
  if(!r.size||r.size>cap||r.start+r.size>file.size)throw Error('光碟檔案無效：'+path)
  let start=r.start
  // The pressed Golden image has old extent numbers for all 349 voice files.
  // Verified byte-for-byte with the user's installed copies; this is not a generic scan.
  if(/^VOICE\/T[0-9]{3}\.WAV$/i.test(path)&&file.size===548349952&&exe.start===265707*SECTOR&&exe.size===1978368){
   const valid=async at=>{
    if(at<0||at+r.size>file.size||r.size<44)return false
    const h=await read(file,at,12)
    return ascii(h,0,4)==='RIFF'&&ascii(h,8,4)==='WAVE'&&h.getUint32(4,true)===r.size-8
   }
   if(!await valid(start)){
    start+=288*SECTOR
    if(!await valid(start))return null
   }
  }
  return file.slice(start,start+r.size,mime)
 }
 // Read only bounded original program ranges. Export those ranges, never the executable.
 async function programSource(){
  const original=await asset('PM2WIN.EXE','application/octet-stream',4*1024*1024)
  try{await require('./adventure-map.cjs').openExpeditionResources(original);return original}
  catch(error){
   if(file.size!==548349952||exe.start!==265707*SECTOR||exe.size!==1978368)throw error
   const start=265995*SECTOR
   return file.slice(start,start+exe.size)
  }
 }
 async function personalMedia(out){
  const programs=new Map(),source=await programSource()
  const trace={size:source.size,slice(start,end){
   const k='@NE/'+start+'-'+end,part=source.slice(start,end)
   if(!personalSpec(k)||part.size!==end-start)throw Error('Unexpected personal resource range')
   programs.set(k,part)
   return part
  }}
  const decoder=completeGoldenMedia(asset,async()=>trace)
  for(const name of Object.keys(require('./adventure-map.cjs').sizes))await decoder.adventureMap(name)
  await decoder.openingFinale()
  for(const name of ['forestReader','treeReader','eastDragonReader','dragonBountyReader','westSignsReader','southSignsReader','southSpecialReader'])await decoder[name]()
  for(const [start,size] of Object.values(dialogueSegments()))trace.slice(start,start+size)
  for(const [key,part] of programs)await out(key,part)
  for(const dir of personalDirectories){
   const parent=await find(dir)
   if(!parent)continue
   for(const name of (await entries(parent)).keys()){
    const key=dir+'/'+name,spec=personalSpec(key)
    if(spec){const f=await asset(key,...spec);if(f)await out(key,f)}
   }
  }
 }
 const disc=completeGoldenMedia(asset,programSource,async path=>{
  const dir=await find(path)
  if(!dir||!(dir.flags&2))return []
  return [...(await entries(dir)).keys()]
 })
 return {...disc,personalMedia,listDirectory:async path=>{
  const dir=await find(path)
  if(!dir||!(dir.flags&2))return []
  return [...(await entries(dir)).keys()]
 }}
}
function dialogueSegments(){
 return {
   6:[60416,6748,'fae0020210e1303092b57f02038f33b5911986bb8c0609f6e8a31b3ade21d3e9'],
   69:[631808,8915,'73c01f05961c92f9ebadc2b31e429e1a63ba312a0a1079f4a3f39f81f22a0b7b'],
   77:[720896,7435,'33e99032a9200e67dac5d007d7c4d20462757b9e358dc9897b9af071bed8f74d'],
   120:[1222144,22921,'e6714f2712bf98f559e85570e39454207e0222f1b90d1ad3f196c78c658b4b3f'],
   68:[629760,1227,'ba4b8cf45c8963ea9d90b6cbfe9f232755125c40c7bdb7020d681bdfb4a6eb1a'],
   113:require('./f7-career-scenes.json').source.slice(1),
   88:(()=>{const {offset,length,sha256}=require('./final-review.cjs').source;return [offset,length,sha256]})(),
   62:[571904,7885,'fd8f845a40a0e291291ed451a51319e2bf6cd621d3d6a0969892142ce859b032'],
   92:[907776,18456,'f329391f7321ec711f42727f82b37b7929cb993f09af65568028b828da350111'],
   93:[930816,18851,'97d00bbc440f58295e38c320756b4a9f6c0041b5cc845dc1e63ddfb5eaf8ac7a'],
   94:[953856,15726,'395f1b6110a5d298c13b09cea3ec21bea89de2ce9decbfca83c8a5da4ea2134e'],
   95:[973824,1898,'92b2882bc35839a276bcaecd8748319fc0d0c339a4cd411eca2cb015055d6d5d'],
   24:require('./martial-presentation.cjs').martialAwardSource,
   23:[228864,9559,'2fbdbd66f8da610bbf2b54bc464dd27485d2ad8b83c740d73056f49bfa955f89'],
   26:[258048,11380,'c25d9f0198ca194fde600e86d1b31f64196f5f3c78863603e3ab1762de05c630'],
   25:[247296,8678,'5f02c8cd8222aa179d0e7f314cac957cf282928fb31494e4a8f33100c4291a15'],
   47:[430080,8052,'617524177672bd3723e4c368af60dd8ba9d8d8a947a22d440e7e630ee041af2b'],
   67:[619520,7424,'c1552ec284ec696497d45aa26be5c94b7522a44d81cd0611e2cd4b1e75500c6f'],
   78:[731136,4629,'4ab93d00cc7ac08a2216dc1311e3d2113487351c382051cafa1cfc2cd1155117'],
   70:[643584,3675,'327c96a2e7fb02d862c575a303586f5b6278cbc1a6c2b22ab1e4db37dd116abc'],
   73:[672256,7433,'f078e33e53ec9bbc5ef2c3f86c86a64fa021ad3b08c162a85294ea84c87cf2c7'],
   124:[1274880,41292,'50d556c3a01bddadc9bf1476ce533f064828fed823ceeeec75702df400a9d282'],
   ...require('./city-service-scenes.cjs').segmentSources,
   118:[1208320,5649,'0546d3959344913e0d6c6d3e7d6e3d932a5b375888fa05fd6cbd1e6ffdc345ba'],
   11:[118272,7959,'bbbd6b6696b1e770f0f61c4ad38e628e8cc7dd8f2ea06e042c4e55f6e2d9ff59'],
   85:[790528,16176,'def7682bc81579d94d7c86128646d687f0a225d9f0a66cdbbc0e65a3504e5e4b'],
   91:[878080,23657,'77c8593fc480643f536ddf2a6ed89ff25ae2c393652588c5d21302eba1bd8677'],
   18:[174592,13805,'814f974683535b966b2f337838c6b21cf8ee21f964de50f8df2e8d54c004d58a'],
   19:[189952,13981,'078c63ba297d4f5038cc92f7c9d2cab7d23d8f288604adb3ded6d06815ad0d71']
  ,
  ...require('./north-swim-presentation.cjs').northernSceneText,
  ...require('./castle-fidelity.cjs').castleOriginalSegments,
  ...require('./extended-career-scenes.json').segments,
  76:require('./western-fixed-scenes.json').hut.segment,
  63:require('./western-fixed-scenes.json').annual.segment
 }
}
// MDATA holds the 256-colour (8bpp) originals; DATA is the 16-colour fallback.
function preferMDataReader(asset){
 return async path=>{
  if(/^(DATA|MDATA)\/(FACE|SCHOOL|JOB|VACANCE|ENDING|EVENT|LAST|ROOM)\//.test(path)){
   const hi=await asset('MDATA/'+path.slice(path.indexOf('/')+1),'application/octet-stream',900000)
   if(hi)return hi
  }
  return asset(path,'application/octet-stream',900000)
 }
}
// Original PM2 113:0x198b career card mapping: W017C + LAST/Zxxx + LAST/ZxxxM at (160, 40).
const MISSING_LAST_STEMS=new Set([38,44,61])
function careerLastStem(code){
 if(!Number.isInteger(code))return null
 if(code===74)return 'Z060'
 if(code>=1&&code<=63&&!MISSING_LAST_STEMS.has(code))return 'Z'+String(code).padStart(3,'0')
 return null
}
// Original PM2 segment 98/99 wedding CG & 8bpp MDATA/FACE portraits by marriage primary ID.
const MARRIAGE_EVENT_SPECS=Object.freeze({
 0:Object.freeze({event:'Z065',faces:Object.freeze([])}),
 1:Object.freeze({event:'Z068',faces:Object.freeze(['F199','F088','F200'])}),
 2:Object.freeze({event:'Z069',faces:Object.freeze(['F199','F201'])}),
 3:Object.freeze({event:'Z070',faces:Object.freeze(['F203','F204'])}),
 4:Object.freeze({event:'Z072',faces:Object.freeze(['F202'])}),
 5:Object.freeze({event:'Z071',faces:Object.freeze(['F144'])})
})
function composeEndingLayers(background,...layers){
 const rgba=background.rgba.slice(),{width,height}=background
 for(const [pic,x,y] of layers){
  if(!pic)continue
  for(let j=0;j<pic.height;j++)for(let i=0;i<pic.width;i++){
   const dx=x+i,dy=y+j
   if(dx<0||dy<0||dx>=width||dy>=height)continue
   const at=4*(j*pic.width+i)
   if(pic.rgba[at+3])rgba.set(pic.rgba.subarray(at,at+4),4*(dy*width+dx))
  }
 }
 return {width,height,rgba}
}
function frameWeddingScene(background,eventPic){
 if(!background||!eventPic)return background||eventPic||null
 const {width,height}=background
 const rgba=background.rgba.slice()
 const ox=Math.floor((width-eventPic.width)/2),oy=72
 const pad=6
 for(let y=oy-pad;y<oy+eventPic.height+pad;y++){
  if(y<0||y>=height)continue
  for(let x=ox-pad;x<ox+eventPic.width+pad;x++){
   if(x<0||x>=width)continue
   const edge=y<oy-pad+2||y>=oy+eventPic.height+pad-2||x<ox-pad+2||x>=ox+eventPic.width+pad-2
   const inner=y<oy||y>=oy+eventPic.height||x<ox||x>=ox+eventPic.width
   if(inner){
    const dst=4*(y*width+x)
    rgba[dst]=edge?240:64;rgba[dst+1]=edge?200:24;rgba[dst+2]=edge?136:24;rgba[dst+3]=255
   }
  }
 }
 for(let j=0;j<eventPic.height;j++){
  const dy=oy+j
  if(dy<0||dy>=height)continue
  for(let i=0;i<eventPic.width;i++){
   const dx=ox+i
   if(dx<0||dx>=width)continue
   const src=4*(j*eventPic.width+i),dst=4*(dy*width+dx)
   rgba[dst]=eventPic.rgba[src];rgba[dst+1]=eventPic.rgba[src+1];rgba[dst+2]=eventPic.rgba[src+2];rgba[dst+3]=255
  }
 }
 return {width,height,rgba}
}
function completeGoldenMedia(asset,programSource,listDirectory){
 const preferMData=preferMDataReader(asset)
 let pending
 const program=()=>pending??=programSource()
 const adventure=()=>mapReader??=program().then(require('./adventure-map.cjs').openExpeditionResources)
 let mapReader
 const adventureMap=async(name,flags)=>{
  const maps=require('./adventure-map.cjs')
  if(!Object.hasOwn(maps.sizes,name))return null
  return maps.southTerrain(maps.northTerrain(await (await adventure())(name),flags),flags)
 }
 const stems={RPGE:'CIPE',RPGW:'CIPW',RPGS:'CIPS',RPGN1:'CIPN1',RPGN2:'CIPN2',RPGN3:'CIPN3'}
 const terrain=new Map()
 const northWaterArt=require('./north-swim-presentation.cjs')
 const adventureView=async(name,x,y,walker,night=false,viewMap)=>{
  const map=viewMap?.region===name?viewMap:await adventureMap(name)
  if(!map)return null
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+28>map.width||y+24>map.height)
   throw Error('Expedition viewport leaves its map')
  const stem=stems[name],key=name+(night?' night':' day')
  // Segment 31's resource table uses the day atlas for RPGN3 in both phases.
  if(!terrain.has(key))terrain.set(key,Promise.all([night&&name!=='RPGN3'?'N':'','M'].map(async suffix=>{
   const f=await asset('DATA/RPG/'+stem+suffix+'.DAT','application/octet-stream',131072)
   if(!f)throw Error('Missing original expedition tiles')
   const bmp=indexedBMP(unpackDat(await f.arrayBuffer()),896)
   if(bmp.width!==256||bmp.height%16)throw Error('Invalid expedition tile atlas')
   return bmp
  })))
  const [atlas,mask]=await terrain.get(key)
  if(atlas.height!==mask.height)throw Error('Expedition atlas and mask sizes differ')
  const width=448,height=384,rgba=new Uint8ClampedArray(width*height*4)
  function blit(tile,col,row,masked){
   const sx=(tile%16)*16,sy=Math.floor(tile/16)*16
   if(sy+16>atlas.height)throw Error('Expedition tile falls outside its atlas')
   for(let yy=0;yy<16;yy++)for(let xx=0;xx<16;xx++){
    const i=((sy+yy)*256+sx+xx)*4
    if(masked&&(mask.rgba[i]||mask.rgba[i+1]||mask.rgba[i+2]))continue
    rgba.set(atlas.rgba.subarray(i,i+4),((row*16+yy)*width+col*16+xx)*4)
   }
  }
  for(let row=0;row<24;row++)for(let col=0;col<(row<6?27:28);col++){
   const i=(y+row)*map.width+x+col
   blit(map.tiles[i],col,row,false)
   if(map.masks[i])blit(map.masks[i],col,row,true)
  }
  if(walker){
   const {column,row,facing,stride=0}=walker
   if(!Number.isInteger(column)||!Number.isInteger(row)||!Number.isInteger(facing)||facing<0||facing>3||
      !Number.isInteger(stride)||stride<0)throw Error('Invalid expedition figure position')
   const wet=name==='RPGS'&&require('./south-secondary.cjs').southWaterFlag(map,x+column,y+row+2)===-1
   for(const {source:[sx,sy,w,h],position:[dx,dy]} of northWaterArt.southSwimLayers(name==='RPGS'?3:0,wet,column,row,facing,stride,walker.waterFrame??stride)){
    if(sx+w>256||sy+h>atlas.height)throw Error('Expedition figure outside its atlas')
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
     const px=dx+xx,py=dy+yy
     if(px<0||py<0||px>=width||py>=height)continue
     const i=((sy+yy)*256+sx+xx)*4
     if(mask.rgba[i]||mask.rgba[i+1]||mask.rgba[i+2])continue
     rgba.set(atlas.rgba.subarray(i,i+4),(py*width+px)*4)
    }
   }
  }
  return {width,height,rgba}
 }
 const forestReader=async()=>{
  return require('./adventure-map.cjs').encounterReader(await program())
 }
 const treeReader=async()=>{
  return require('./adventure-map.cjs').sacredTreeReader(await program())
 }
 const eastDragonReader=async()=>{
  return require('./adventure-map.cjs').eastDragonReader(await program())
 }
 const dragonBountyReader=async()=>{
  return require('./adventure-map.cjs').dragonBountyReader(await program())
 }
 const westSignsReader=async()=>{
  return require('./adventure-map.cjs').westSignsReader(await program())
 }
 const southSignsReader=async()=>{
  return require('./adventure-map.cjs').southSignsReader(await program())
 }
 const southSpecialReader=async()=>{
  return require('./adventure-map.cjs').southSpecialReader(await program())
 }
 async function duelFace(opponent){
  const id=require('./martial-portraits.json')[opponent]
  if(!id)return null
  const f=await preferMData('DATA/FACE/'+id+'.DAT')
  if(!f)return null
  const pic=indexedBMP(unpackDat(await f.arrayBuffer()))
  return pic.width===96&&pic.height===104?pic:null
 }
 async function openingFace(id=198){
  if(!Number.isInteger(id)||![85,86,198].includes(id)&&!(id>=187&&id<=196))return null
  const f=await preferMData('DATA/FACE/F'+String(id).padStart(3,'0')+'.DAT')
  if(!f)return null
  const pic=indexedBMP(unpackDat(await f.arrayBuffer()))
  return pic.width===96&&pic.height===(id>=187&&id<=196?140:104)?pic:null
 }
 const fatherTextParts=new Map()
 async function fatherTalkLine({segment,text}){
  const spec=dialogueSegments()[segment]
  if(!spec||!Number.isInteger(text)||text<0||text>=spec[1])throw Error('Invalid home dialogue pointer')
  if(!fatherTextParts.has(segment))fatherTextParts.set(segment,(async()=>{
   const expeditionFile=await program()
   if(spec[0]+spec[1]>expeditionFile.size)throw Error('Truncated home dialogue segment')
   const buf=await expeditionFile.slice(spec[0],spec[0]+spec[1]).arrayBuffer()
   const bytes=new Uint8Array(buf)
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('')
   if(sha!==spec[2])throw Error('Unrecognized home dialogue segment')
   return bytes
  })())
  const bytes=await fatherTextParts.get(segment)
  const end=bytes.indexOf(0,text)
  if(end<=text||end-text>512)throw Error('Invalid home dialogue')
  return new TextDecoder('big5',{fatal:true}).decode(bytes.subarray(text,end))
 }
 async function fatherTalkVoice(id){
  if(!Number.isInteger(id)||id<1||id>284)return null
  return asset('VOICE/T'+String(id).padStart(3,'0')+'.WAV','audio/wav',2*1024*1024)
 }
 async function northernSequence(kind){
  const scene=kind==='stairs'?northWaterArt.northStairsScene:kind==='bridge'?northWaterArt.northBridgeScene:null
  if(!scene)throw Error('Unknown northern presentation')
  const readArt=async(stem)=>{
   const f=await asset('DATA/'+stem,'application/octet-stream',131072)
   if(!f)throw Error('Missing northern scene art')
   return indexedBMP(unpackDat(await f.arrayBuffer()),stem.startsWith('RPG/')?896:undefined)
  }
  const [lines,daughter,other,spirit,mask,restore]=await Promise.all([
   Promise.all(scene.captions.map(p=>fatherTalkLine(p))),
   readArt((scene.daughter??scene.portrait).asset),
   scene.openingPortrait?readArt(scene.openingPortrait.asset):null,
   scene.spirit?readArt(scene.spirit.asset):null,
   scene.spirit?readArt(scene.spirit.mask):null,
   scene.restore?readArt(scene.restore.asset):null
  ])
  if(spirit){
   if(spirit.width!==mask.width||spirit.height!==mask.height)throw Error('Invalid northern sprite mask')
   for(let i=0;i<spirit.rgba.length;i+=4)
    if(mask.rgba[i]||mask.rgba[i+1]||mask.rgba[i+2])spirit.rgba[i+3]=0
  }
  return {scene,lines,daughter,other,spirit,restore}
 }
 async function martialAwardDialogue(award,daughter){
  const {martialAwardCues}=require('./martial-presentation.cjs')
  const faces=new Map()
  const picture=id=>{
   if(!id)return null
   if(!faces.has(id))faces.set(id,(async()=>{
    const blob=await preferMData('DATA/FACE/'+id+'.DAT')
    if(!blob)throw Error('Missing original award portrait')
    const pic=indexedBMP(unpackDat(await blob.arrayBuffer()))
    if(pic.width!==96||pic.height!==104)throw Error('Unexpected martial award portrait')
    return pic
   })())
   return faces.get(id)
  }
  return Promise.all(martialAwardCues(award,daughter).map(async({role,face,parts})=>{
   const [portrait,...lines]=await Promise.all([picture(face),...parts.map(async ({offset,args})=>{
    let i=0
    const raw=await fatherTalkLine({segment:24,text:offset})
    const line=raw.replace(/%s/g,()=>args[i++])
    if(i!==args.length||/%[ds]/.test(line)||line.includes('\uFFFD'))throw Error('Unrecognized native award format')
    return line
   })])
   return {role,face,portrait,text:lines.join('')}
  }))
 }
 async function campaignReview(state){
  const {source,creditRows,creditPan,recapValues,recapAssessment,scoreCaption}=require('./final-review.cjs')
  const read=text=>fatherTalkLine({segment:source.segment,text})
  const art=await preferMData('DATA/ENDING/W016.DAT')
  if(!art)throw Error('Missing original review image')
  const portrait=indexedBMP(unpackDat(await art.arrayBuffer(),1400000))
  const rows=await Promise.all(recapValues(state).map(async ({text,value})=>(await read(text)).replace(/%4d/,String(value)).trimEnd()))
  const credits=await Promise.all(creditRows.map(async ({text,y})=>({y,line:(await read(text)).trim()})))
  const {total,rank}=recapAssessment(state)
  const [label,judgment]=await Promise.all([read(scoreCaption),read(rank)])
  return {portrait,rows,credits,pan:creditPan,assessment:{total,label:label.replace(/%4d/,String(total)).trimEnd(),judgment:judgment.trim()}}
 }
 async function endingAssessmentVoice(id){
  if(!Number.isInteger(id)||id<285||id>349)return null
  return asset('VOICE/T'+String(id).padStart(3,'0')+'.WAV','audio/wav',2*1024*1024)
 }
 // Event dispatch F7 → 113:0B06; FD is the separate Western-dragon marriage.
 async function specialCareerArt(s){
  const scene=require('./f7-career-scenes.json'),rows=scene.cues[scene.routes[s.planet]]
  if(!rows)throw Error('Unknown guardian for F7')
  const read=async path=>{
   const file=path.startsWith('FACE/')?await preferMData('DATA/'+path):await asset('MDATA/'+path,'application/octet-stream',384*1024)
   if(!file)throw Error('Missing original special ending image')
   return file.arrayBuffer()
  }
  const images=new Map()
  const image=key=>{
   if(!images.has(key))images.set(key,read(key).then(b=>indexedBMP(unpackDat(b,500000))))
   return images.get(key)
  }
  const compose=(background,...layers)=>{
   const rgba=background.rgba.slice(),{width,height}=background
   for(const [pic,x,y] of layers)for(let j=0;j<pic.height;j++)for(let i=0;i<pic.width;i++){
    const at=4*(j*pic.width+i)
    if(pic.rgba[at+3])rgba.set(pic.rgba.subarray(at,at+4),4*((y+j)*width+x+i))
   }
   return {width,height,rgba}
  }
  const [jobName,guardianFrame]=await Promise.all([fatherTalkLine({segment:62,text:require('./extended-career-scenes.json').specialCareerTitle}),marriageArt(s.planet)])
  if(!guardianFrame)throw Error('Missing F7 guardian scene')
  const {background,frame,face}=guardianFrame
  const epilogue=compose(background,[frame,480,160],[face,488,168])
  const stages=[],lines=[]
  let portrait=null,isFinal=false
  for(const [kind,_ip,...data] of rows){
   if(kind==='face')portrait=data[1]
   if(kind==='bitmap'){isFinal=true;portrait=null}
   if(kind==='career-card'){
    const [base,picture,mask]=await Promise.all([image(data[1]),read(data[2]),read(data[3])])
    stages.push({asset:'W017C/Z060',art:compose(base,[maskedLayer(picture,mask),160,40])})
   }
   if(kind==='caption'){
    const [segment,text]=data,line=(await fatherTalkLine({segment,text})).replace(/%s/g,()=>s.daughter)
    lines.push(line)
    stages.push({line,...(isFinal?{asset:'Z075/FRM02/F'+guardianFrame.faceId,art:epilogue}:portrait?{face:portrait.slice(5,-4),pic:await image(portrait)}:{})})
   }
  }
  const first=stages.find(x=>x.pic)
  return {pic:first?.pic??null,face:first?.face??null,lines,jobName,title:null,backdrop:null,stages,
   finalBackdrop:epilogue,finalBackdropAsset:'Z075/FRM02/F'+guardianFrame.faceId}
 }
 async function occupationArt(s){
  const {code,variant:v}=s.ending??{}
  if(!Number.isInteger(code)||code<1||code>74||![1,2,3].includes(v))throw Error('Unknown occupation scene')
  if(code===74)return specialCareerArt(s)
  let lines,face,jobName
  const extended=require('./extended-career-scenes.json').scenes[code]
  if(extended){
   const [segment,title,variations]=extended
   const [id,cues]=variations[v-1]
   face='F'+String(id).padStart(3,'0')
   const words=await Promise.all([fatherTalkLine({segment:62,text:title}),...cues.map(async ([text,args])=>{
    const value=await fatherTalkLine({segment,text})
    let index=0
    // Several original Big5 strings contain a daughter slot even when
    // the original caller supplies none. Keep the slot usable in the browser.
    return value.replace(/%s/g,()=>args[index++]?s.parent:s.daughter)
   })])
   ;[jobName,...lines]=words
  }else if(code>=39){
   const [segment,title,variations]=require('./dominant-career-scenes.json')[code]
   const [id,cues]=variations[v-1]
   face='F'+String(id).padStart(3,'0')
   const words=await Promise.all([fatherTalkLine({segment:62,text:title}),...cues.map(async ([text,parentFirst])=>{
    const value=await fatherTalkLine({segment,text})
    let next=parentFirst?s.parent:s.daughter
    return value.replace(/%s/g,()=>{const token=next;next=s.daughter;return token})
   })])
   ;[jobName,...lines]=words
  }else{
  const offsets=s.ending.code===26
   ?[null,[0x659,0x676,0x6e7,0x738],[0x765,0x782,0x7b9,0x7fe],[0x819,0x836,0x87d,0x930,0x96b]][v]
   :s.ending.code===24
   ?[null,[0x76,0x8d,0x11c],[0x155,0x16c,0x1ab,0x1ec],[0x21b,0x22e,0x273,0x2e4,0x311]][v]
   :s.ending.code===25
   ?[null,[0x338,0x35b,0x3da,0x415],[0x432,0x455,0x496,0x4cd],[0x4de,0x501,0x53a,0x5cf,0x608]][v]
   :s.ending.code===28
   ?[null,[0xcd2,0xce3,0xd4c,0xd8f],[0xdae,0xdbf,0xdf2,0xe17,0xe3e],[0xe5b,0xe6c,0xec3,0xf34,0xf63]][v]
   :s.ending.code===27
   ?[null,[0x9a0,0x9b7,0xa30,0xa85],[0xab2,0xac9,0xb6a],[0xb97,0xbae,0xbe1,0xc6c,0xc99]][v]
   :s.ending.code===29
   ?[null,[0xf8e,0xfa5,0x1020,0x104b],[0x1072,0x1089,0x10be,0x10fb,0x112e],[0x114f,0x1166,0x11b1,0x11de,0x1283,0x12be]][v]
   :s.ending.code===30
   ?[null,[0x12e5,0x12fe,0x136b,0x139c,0x13fd],[0x1434,0x144e,0x147f,0x14c2,0x1501],[0x1540,0x1559,0x15b2,0x1621,0x166e,0x16a7]][v]
   :s.ending.code===31
   ?[null,[0x16da,0x16f7,0x175e,0x179f],[0x17d0,0x17ed,0x181c,0x1885],[0x18a8,0x18c5,0x190c,0x19ad,0x19e4]][v]
   :s.ending.code===32
   ?[null,[0x1a19,0x1a2e,0x1a9d,0x1aee],[0x1b1b,0x1b30,0x1b63,0x1bb0],[0x1be9,0x1bfe,0x1c51,0x1ce2,0x1d0f]][v]
   :s.ending.code===33
   ?[null,[0x1d3e,0x1d54,0x1dcf,0x1e22],[0x1e6b,0x1e80,0x1ecb,0x1f16],[0x1f49,0x1f5e,0x1fb1,0x1ffa,0x2031]][v]
   :s.ending.code===34
   ?[null,[0x2062,0x2087,0x20e0,0x2123],[0x2144,0x216a,0x21bf,0x21ee,0x2221],[0x2252,0x2277,0x22c0,0x232d]][v]
   :s.ending.code===35
   ?[null,[0x2364,0x238d,0x23de,0x243f,0x248e],[0x24c7,0x24f0,0x2541,0x256c,0x25b3,0x25dc],[0x2603,0x262c,0x267d,0x26c8,0x2735,0x276c]][v]
   :s.ending.code===36
   ?[null,[0x27ab,0x27d2,0x280d,0x2854,0x2893],[0x28ce,0x28f5,0x2930,0x296d,0x29a0],[0x29d1,0x29f8,0x2a45,0x2a92,0x2af3]][v]
   :s.ending.code===37
   ?[null,[0x2b24,0x2b4b,0x2b80,0x2bc7,0x2c26],[0x2c53,0x2c7a,0x2caf,0x2cea,0x2d39,0x2d6a],[0x2dbb,0x2de2,0x2e17,0x2e3c,0x2e8f,0x2ee6]][v]
   :[null,[0x2f1f,0x2f48,0x2f75,0x2fa8],[0x2fd7,0x3000,0x304f],[0x308a,0x30b3,0x30ee,0x313b]][v]
  lines=await Promise.all(offsets.map(async text=>(await fatherTalkLine({segment:91,text})).replace(/%s/g,()=>text===0x2f75?s.parent:s.daughter)))
  face=s.ending.code===35?[null,'F030','F029','F028'][v]:s.ending.code===36?[null,'F033','F038','F032'][v]:
   s.ending.code===37?[null,'F030','F029','F031'][v]:s.ending.code===34?[null,'F021','F029','F023'][v]:s.ending.code===32?[null,'F030','F020','F028'][v]:
   s.ending.code===33?[null,'F020','F038','F028'][v]:[29,30].includes(s.ending.code)&&v===1?'F030':[null,'F021','F020','F031'][v]
  }
  const faceCache=new Map()
  function faceArt(stem){
   if(!faceCache.has(stem))faceCache.set(stem,(async()=>{
    const f=await preferMData('DATA/FACE/'+stem+'.DAT')
    return f?indexedBMP(unpackDat(await f.arrayBuffer())):null
   })())
   return faceCache.get(stem)
  }
  const pic=await faceArt(face)
  // 113:1782/1837 use the common occupation title and backdrop.
  async function scene(stem){
   const f=await asset('MDATA/ENDING/'+stem+'.DAT','application/octet-stream',192*1024)
   return f?indexedBMP(unpackDat(await f.arrayBuffer(),308278)):null
  }
  const art=await Promise.allSettled(['Z074','W017A','W017C'].map(scene))
  const lastStem=careerLastStem(code)
  let card=null,cardAsset=null
  if(lastStem&&art[2].value){
   const [zPic,zMask]=await Promise.all([
    preferMData('MDATA/LAST/'+lastStem+'.DAT'),
    preferMData('MDATA/LAST/'+lastStem+'M.DAT')
   ])
   if(zPic&&zMask){
    const [pb,mb]=await Promise.all([zPic.arrayBuffer(),zMask.arrayBuffer()])
    card=composeEndingLayers(art[2].value,[maskedLayer(pb,mb),160,40])
    cardAsset='W017C/'+lastStem
   }
  }
  return {pic,face,lines,jobName,title:art[0].value??null,backdrop:art[1].value??null,card,cardAsset}
 }
 // Win16 numeric BITMAP resources referenced by BRUSH02..21 in style 1.
 // The validated Golden executable is read locally, never executed or bundled.
 async function openingBrushes(){
  const expeditionFile=await program()
  const read=async(start,end)=>{
   if(start<0||end>expeditionFile.size||start>=end)throw Error('Truncated NE resource')
   return new DataView(await expeditionFile.slice(start,end).arrayBuffer())
  }
  const mz=await read(0,64),ne=mz.getUint32(60,true),header=await read(ne,ne+40)
  if(mz.getUint16(0,true)!==0x5a4d||header.getUint16(0,true)!==0x454e)throw Error('Expected Golden NE')
  const table=await read(ne+header.getUint16(36,true),ne+header.getUint16(38,true))
  const u16=i=>table.getUint16(i,true),shift=u16(0),bitmaps=new Map()
  if(shift>16)throw Error('Invalid NE resource alignment')
  for(let i=2;i+2<=table.byteLength;){
   const type=u16(i)
   if(!type)break
   const count=u16(i+2)
   i+=8
   if(i+count*12>table.byteLength)throw Error('Invalid NE resource table')
   for(let j=0;j<count;j++,i+=12)if(type===0x8002)
    bitmaps.set(u16(i+6),[u16(i)*2**shift,u16(i+2)*2**shift])
  }
  const brushes=[]
  for(let step=2;step<=21;step++){
   const bitmap=bitmaps.get(0x8000+step)
   if(!bitmap||bitmap[1]<80)throw Error('Missing BRUSH bitmap')
   const dib=await read(bitmap[0],bitmap[0]+80)
   if(dib.getUint32(0,true)!==40||dib.getInt32(4,true)!==8||dib.getInt32(8,true)!==8||
      dib.getUint16(12,true)!==1||dib.getUint16(14,true)!==1||dib.getUint32(16,true)!==0)
    throw Error('Unexpected BRUSH bitmap')
   brushes.push(Uint8Array.from({length:8},(_,y)=>dib.getUint8(48+(7-y)*4)))
  }
  return brushes
 }
 async function marriageArt(planet){
  const faceId=187+planet
  if(!Number.isInteger(planet)||planet<0||planet>9)throw Error('Unknown marriage guardian')
  const read=async(path,width,height)=>{
   const blob=await asset(path,'application/octet-stream',384*1024)
   if(!blob)return null
   const pic=indexedBMP(unpackDat(await blob.arrayBuffer(),500000))
   if(pic.width!==width||pic.height!==height)throw Error('Unexpected marriage scene image')
   return pic
  }
  const [background,frame,face]=await Promise.all([
   read('MDATA/ENDING/Z075.DAT',640,480),read('MDATA/ROOM/FRM02.DAT',112,156),openingFace(faceId)])
  if(!background||!frame||!face)return null
  return {background,frame,face,faceId}
 }
 // 18-year-old prelude cutscenes: MDATA/ENDING/END1..END3.DAT (640x480 8bpp).
 async function endingOpeningArt(s){
  const sin=Number.isFinite(s?.sin)?s.sin:0
  const assetName=sin<=5?'END1':sin<=150?'END2':'END3'
  const blob=await preferMData('MDATA/ENDING/'+assetName+'.DAT')
  const art=blob?indexedBMP(unpackDat(await blob.arrayBuffer(),500000)):null
  const daughter=s?.daughter||'女兒'
  const lines=['八年的時間像夢一樣的過去了……',daughter+'也滿十八歲，終於成為大人了。']
  return {asset:assetName,art,lines}
 }
 // Spouse-specific wedding CG (MDATA/EVENT/Z068..Z072) + 256-color MDATA/FACE portraits + segment 85 lines.
 async function marriageEventArt(s,primary){
  const p=Number.isInteger(primary)?primary:0
  const spec=MARRIAGE_EVENT_SPECS[p]||MARRIAGE_EVENT_SPECS[0]
  const planet=Number.isInteger(s?.planet)&&s.planet>=0&&s.planet<=9?s.planet:0
  const readFace=async id=>{
   const blob=await preferMData('DATA/FACE/'+id+'.DAT')
   if(!blob)return null
   const pic=indexedBMP(unpackDat(await blob.arrayBuffer(),500000))
   return pic.width===96&&pic.height===104?{id,pic}:null
  }
  const readEvent=async stem=>{
   const blob=await preferMData('MDATA/EVENT/'+stem+'.DAT')
   if(!blob)return null
   return indexedBMP(unpackDat(await blob.arrayBuffer(),500000))
  }
  const [guardian,eventPic,faceList]=await Promise.all([
   marriageArt(planet).catch(()=>null),
   readEvent(spec.event).catch(()=>null),
   Promise.all(spec.faces.map(id=>readFace(id).catch(()=>null)))
  ])
  const faces=faceList.filter(Boolean)
  const lines=[]
  if(p>=1&&p<=5){
   try{
    const {marriageLines,marriageStyle}=require('./butler-ending.cjs')
    const style=marriageStyle[planet]||1
    const offset=marriageLines[p]?.[style-1]
    if(offset!=null){
     const raw=await fatherTalkLine({segment:85,text:offset})
     const args=[s?.daughter||'女兒',s?.parent||'父親']
     const formatted=raw.replace(/%s/g,()=>args.shift()??'')
     if(formatted)lines.push(...formatted.split(/\n+/).filter(Boolean))
    }
   }catch{}
  }
  const scene=guardian?.background&&eventPic?frameWeddingScene(guardian.background,eventPic):(eventPic||guardian?.background||null)
  return {primary:p,eventAsset:spec.event,eventPic,faces,guardian,scene,lines}
 }
 async function cityServiceArt(s){
  const {cityServicePresentation,fillCityCue}=require('./city-service-scenes.cjs')
  const scene=cityServicePresentation(s)
  if(!scene)return null
  const readArt=async(path,width,height)=>{
   const blob=await asset(path,'application/octet-stream',131072)
   if(!blob)throw Error('Missing original service art')
   const pic=indexedBMP(unpackDat(await blob.arrayBuffer(),500000))
   if(pic.width!==width||pic.height!==height)throw Error('Unexpected original service image dimensions')
   return pic
  }
  const faceId='F'+String(scene.face).padStart(3,'0')
  const [face,frame,plate,...lines]=await Promise.all([
   preferMData('DATA/FACE/'+faceId+'.DAT').then(async blob=>{
    if(!blob)throw Error('Missing original service art')
    const pic=indexedBMP(unpackDat(await blob.arrayBuffer(),500000))
    if(pic.width!==96||pic.height!==104)throw Error('Unexpected original service image dimensions')
    return pic
   }),readArt('MDATA/ROOM/FRM01.DAT',112,120),
   scene.plate?readArt('MDATA/EVENT/'+scene.plate+'.DAT',200,128):null,
   ...scene.cues.map(async cue=>fillCityCue(await fatherTalkLine(cue),cue.args))
  ])
  return {kind:scene.kind,faceId,face,frame,plate,plateId:scene.plate,lines}
 }
 return {...goldenMedia(asset,openingBrushes),openingFace,duelFace,martialAwardDialogue,cityServiceArt,marriageArt,marriageEventArt,endingOpeningArt,occupationArt,fatherTalkLine,fatherTalkVoice,endingAssessmentVoice,campaignReview,adventureMap,adventureView,forestReader,treeReader,eastDragonReader,dragonBountyReader,westSignsReader,southSignsReader,southSpecialReader,northernSequence}
}
// 23:20FC / 21E2 / 2287, in native blit order. Art frame 0 is
// entry (23:203A); 23:08D5 advances through another 20 frame passes.
const artPoses=[[17,73],[5,77],[3,81],[28,79],[35,73],[49,82],[40,79],[9,89],[21,74]]
const artFrames=['000000011111111','222223333322333333','4444555544455555','6666777766667777777',
 '8888888889999',[10],[11],[12],[13]]
function artContestFrame(tick){
 return artPoses.map(([x,y],i)=>[x,y,Number(artFrames[i][tick%artFrames[i].length])])
}
// 25:1D88 draws the six odd roster entries and two auxiliary sprites.
// The original normal-speed delay operands are 420 + 60 on a 12-unit draw.
const cookingWarmupPositions=[[29,89],[40,89],[23,89],[14,89],[44,89],[1,89],[11,97],[37,97]]
const cookingWarmupFrames=[
 [0,1,0,1,0,1,0,1,0,1,0,1,2,3,2,3,2,3,2,3,2,3,2,3,4,4,4,4,4,4],
 [6,7,6,7,6,7,6,7,8,9,10,9,10,9,10,8,10,9,10,9,10,9,10,9,10],
 [20,21,20,21,22,23,22,23,22,23,22,23],
 [16,17,16,17,16,17,16,17,18,18,18,18,16,17,16,17,16,17,16,17],
 [25,26,25,26,25,26,25,26,25,26,27,28,27,28,27,28,27,28,27,28],
 [12,13,12,13,12,13,12,13,12,13,12,13,12,13,12,13,14,14,14,14,12,13,12,13],
 [0,1,2,3],
 [4,5,6,7]
]
function cookingWarmupFrame(tick){
 return cookingWarmupPositions.map(([x,y],i)=>[i<6?2:3,x,y,cookingWarmupFrames[i][tick%cookingWarmupFrames[i].length]])
}
// 25:1E7A / 1C3C, six independent tile loops across all 45 draws.
const cookingServingCycles=[
 [0,0,...Array(13).fill(1),0,2,3,2,3,2,3,2,3,2,3,2,2,2,2],
 [4,5,4,5,4,5,4,5,4,5,4,4,4,4],
 [6,7,6,7,6,7,6,7,6,7,7,7,7,7],
 [8,9,8,9,8,9,8,9,8,9,8,9,8,9,8,9,10,10,10,10,10,10],
 [11,12],
 [14,13,14,13,14,13,14,13,14,15,13,14,13,14,15,13,14,13,14,13]
]
function cookingServingIntroFrame(tick){
 return [5,18,26,32,42,47].map((x,i)=>[2,x,89,cookingServingCycles[i][tick%cookingServingCycles[i].length]])
}
// Judge identifiers follow the 120+60 native clocks, not the shuffled dishes.
function cookingJudgeCue(frame){
 return frame>=51&&frame<86&&(frame-51)%15<5?[0x1495,0x14a0,0x14ab][Math.floor((frame-51)/15)]:null
}
// [original numeric rank-label resource, board anchor x], in announcement order.
const festivalAwardSpecs=Object.freeze({
 cooking:Object.freeze([[0x16a,240],[0x17a,40],[0x17c,440]]),
 art:Object.freeze([[0x178,440],[0x176,40],[0x174,240]]),
 dance:Object.freeze([[0x172,40],[0x170,440],[0x16e,240]])
})
function goldenMedia(asset,openingBrushes){
 const preferMData=preferMDataReader(asset)
 async function personalMedia(blobs){
  for(const [path,[mime,cap]] of personalPaths()){
   const f=await asset(path,mime,cap)
   if(f)await blobs(path,f)
  }
 }
 async function outfitArt(id,age=10){
  if(!Number.isInteger(id)||!Number.isInteger(age))return null
  const row=require('./wardrobe-catalog.json').find(x=>x.id===id)
  const stem=row?.dressByAge[Math.max(10,Math.min(17,age))-10]
  if(!stem)return null
  const files=await Promise.all(['','M'].map(s=>asset('DATA/DRESS/'+stem+s+'.DAT','application/octet-stream',131072)))
  if(files.some(f=>!f))return null
  return Promise.all(files.map(f=>f.arrayBuffer())).then(([a,b])=>dressedArt(a,b))
 }
 async function specialPortrait(pose,age){
  if(!Number.isInteger(age))return null
  const stem=pose==='sick'?'A007':pose==='delinquent'?(age<=12?'A006':age<=15?'A028':'A053'):null
  if(!stem)return null
  const files=await Promise.all(['','M'].map(s=>asset('DATA/GIRL/'+stem+s+'.DAT','application/octet-stream',131072)))
  if(files.some(f=>!f))return null
  return Promise.all(files.map(f=>f.arrayBuffer())).then(([a,b])=>dressedArt(a,b))
 }
 async function portraitArt(id,age=10,form='medium'){
  const row=standingPortrait(id,age,form)
  if(!row)return null
  // Original standing renderer still draws the two base layers when the
  // native selector supplies no third (dress) layer. A missing file is different.
  const stems=['GIRL/'+row.body,'GIRL/'+row.body+'B']
  if(row.dress)stems.push('DRESS/'+row.dress)
  const ab=async (path)=>{const f=await asset('DATA/'+path+'.DAT','application/octet-stream',131072);return f?.arrayBuffer()}
  const layers=await Promise.all(stems.map(stem=>Promise.all([ab(stem),ab(stem+'M')])))
  if(layers.some(p=>p.some(x=>!x)))return null
  return composeStanding(layers)
 }
 async function scienceAnimation(variant,rolls){
  if(![0,1,2].includes(variant))return null
  const blobs=await Promise.all(['T001','T001M','T001BG'].map(stem=>preferMData('DATA/SCHOOL/'+stem+'.DAT')))
  if(blobs.some(x=>!x))return null
  const [atlas,mask,bg]=await Promise.all(blobs.map(f=>f.arrayBuffer()))
  return scienceFrames(atlas,mask,bg,variant,rolls)
 }
 // options.backdrop==='T005BX' selects the sword dojo backdrop without the wall crest.
 async function activityAnimation(id,variant,options){
  const items=require('./activity-animation-oracle.json')
  if(typeof id!=='string'||!Object.hasOwn(items,id))return null
  const recipe=variant===undefined?items[id]:require('./activity-variants-oracle.json')[id]?.[variant]
  if(!recipe)return null
  const read=async file=>{
   const path=spritePath(file)
   if(!path)return null
   return (await preferMData(path))?.arrayBuffer()
  }
  // Original pm2win.exe loads SCHOOL\T005BX.DAT (string id 0x295) at 120:2546 when the
  // battle type DS:[0x65AA] is 3 (dojo scene); sword class itself draws T005BG.
  const backdrop=id==='sword'&&options?.backdrop==='T005BX'?'SCHOOL\\T005BX.DAT':recipe.backdrop
  const bg=await read(backdrop)
  if(!bg)return null
  const entries=await Promise.all(Object.entries(recipe.atlases).map(async ([slot,[mode,img,mask]])=>{
   const [a,b]=await Promise.all([read(img),read(mask)])
   return [slot,a&&b?{mode,...maskedLayer(a,b)}:null]
  }))
  if(entries.some(([,v])=>!v))return null
  return composeActivity(recipe,indexedBMP(unpackDat(bg)),Object.fromEntries(entries))
 }
 // Decode backdrop (preferring 256-color MDATA/) and sprite atlases ONCE per 10-day period for ActivityAnimator.
 async function activityAssets(id,options){
  const items=require('./activity-animation-oracle.json')
  if(typeof id!=='string'||!Object.hasOwn(items,id))return null
  const recipe=items[id]
  const read=async file=>{
   const path=spritePath(file)
   if(!path)return null
   return (await preferMData(path))?.arrayBuffer()
  }
  const backdrop=id==='sword'&&options?.backdrop==='T005BX'?'SCHOOL\T005BX.DAT':recipe.backdrop
  const bgBuf=await read(backdrop)
  if(!bgBuf)return null
  const entries=await Promise.all(Object.entries(recipe.atlases).map(async ([slot,[mode,img,mask]])=>{
   const [a,b]=await Promise.all([read(img),read(mask)])
   return [slot,a&&b?{mode,...maskedLayer(a,b)}:null]
  }))
  if(entries.some(([,v])=>!v))return null
  return {bg:indexedBMP(unpackDat(bgBuf)),atlases:Object.fromEntries(entries)}
 }
 // Only bounded, named assets from the Golden disc. Opening bitmaps exceed the normal costume cap.
 async function openingArt(index){
  const stem=index===0?'PM2TITL':Number.isInteger(index)&&index>=1&&index<=10?'O'+String(index).padStart(3,'0'):null
  if(!stem)return null
  const file=await asset('MDATA/OPENING/'+stem+'.DAT','application/octet-stream',192*1024)
  if(!file)return null
  const cap=index===9?471094:index===0?308278:262144
  return indexedBMP(unpackDat(await file.arrayBuffer(),cap),index===9?1224:480)
 }
 async function openingFinale(){
  const [background,logo,mask]=await Promise.all([
   openingArt(7),asset('MDATA/OPENING/O008.DAT','application/octet-stream',192*1024),
   asset('MDATA/OPENING/O008M.DAT','application/octet-stream',192*1024)])
  if(!background||!logo||!mask)return null
  const layer=maskedLayer(await logo.arrayBuffer(),await mask.arrayBuffer())
  if(background.width!==640||background.height!==400||layer.width!==640||layer.height!==400)
   throw Error('Unexpected original ending-title dimensions')
  // A partial resource read should not discard the otherwise playable finale.
  const brushes=await openingBrushes?.().catch(()=>null)
  return {background,layer,brushes}
 }
 // Original 26:2078 / 2212 atlas routing. Decode only the current cast.
 async function dancePerformance(result){
  const {danceMotion}=require('./royal-dance-motion.cjs')
  const ids=result.scores.map(row=>row.entry)
  if(ids.length!==8||new Set(ids).size!==8||!ids.every(id=>Number.isInteger(id)&&id>=1&&id<=11))throw Error('Invalid dance lineup')
  const performances=Object.fromEntries(ids.map(id=>[id,danceMotion(id)]))
  const suffix={46:'A',47:'B',48:'C',49:'D',50:'E',51:'A',52:'G',53:'H'}[result.visualDress??result.dress]
  if(!suffix)throw Error('Invalid dancer costume')
  const atlasNames=['S001'+suffix,'S002','S003','S004','S005','S006','S007','S008','S009','S012','S013']
  const pairs=await Promise.all(ids.map(async id=>{
   const stem=atlasNames[id-1],buffers=await Promise.all(['','M'].map(async mask=>
    (await asset('MDATA/DANCE/'+stem+mask+'.DAT','application/octet-stream',131072))?.arrayBuffer()))
   if(buffers.some(b=>!b))throw Error('Missing original dance poses')
   const atlas=maskedLayer(...buffers)
   if(atlas.width!==640||atlas.height!==80)throw Error('Unexpected dance atlas')
   return [id,atlas]
  }))
  const cast=new Map(pairs)
  const frame=(background,id,draws)=>{
   const out=background.rgba.slice(),atlas=cast.get(id)
   for(const {column,y,pose} of draws){
    const left=8*column
    for(let j=0;j<80&&y+j<180;j++)for(let k=0;k<80;k++){
     const tx=left+k
     if(tx<0||tx>=432)continue
     const i=4*(640*j+80*pose+k),to=4*(432*(y+j)+tx)
     if(atlas.rgba[i+3]){out[to]=atlas.rgba[i];out[to+1]=atlas.rgba[i+1];out[to+2]=atlas.rgba[i+2]}
    }
   }
   return out
  }
  return {ids,performances,frame,suffix}
 }
 async function musicArchive(){
  const tracks=[]
  for(let i=1;i<=31;i++){
   const id='G'+String(i).padStart(2,'0')
   const blob=await asset('BGM/'+id+'.WAV','audio/wav',32*1024*1024)
   if(await waveOK(blob))tracks.push({id,blob})
  }
  return tracks
 }
 const martialAtlasCache=new Map()
 async function martialArt(opponent,equippedId,age){
  const {martialAtlases}=require('./martial-presentation.cjs'),stems=martialAtlases(opponent,equippedId)
  const read=async stem=>{
   if(!martialAtlasCache.has(stem)){
    const layer=id=>asset('DATA/BATTLE/'+id+'.DAT','application/octet-stream',131072)
    martialAtlasCache.set(stem,Promise.all([layer(stem),layer(stem+'M')]).then(async ([img,mask])=>{
     if(!img||!mask)throw Error('Missing local martial atlas')
     return maskedLayer(await img.arrayBuffer(),await mask.arrayBuffer())
    }).catch(e=>{martialAtlasCache.delete(stem);throw e}))
   }
   return martialAtlasCache.get(stem)
  }
  const [scene,player,enemy]=await Promise.all([festivalArt('battle',opponent,age,equippedId),read(stems[1]),read(stems[2])])
  return {scene,atlases:{1:player,2:enemy}}
 }
 async function martialAwardArt(){
  const read=async name=>(await asset('DATA/FESTIVAL/'+name+'.DAT','application/octet-stream',131072))?.arrayBuffer()
  const raw=await read('U002')
  if(!raw)return null
  const scene=indexedBMP(unpackDat(raw)),source=require('./martial-presentation.cjs').martialAwardPresentation(null)
  const layers=await Promise.all(source.board.map(async ({art,mask,x,y})=>{
   const [image,cut]=await Promise.all([read(art),read(mask)])
   return {layer:image&&cut?maskedLayer(image,cut):null,x,y}
  }))
  if(layers.some(l=>!l.layer))return null
  const frames=[scene.rgba.slice()]
  for(let cut=0;cut<2;cut++){
   for(const {layer,x,y} of layers.slice(cut*2,cut*2+2)){
    for(let row=0;row<layer.height;row++)for(let col=0;col<layer.width;col++){
     const a=(row*layer.width+col)*4
     if(layer.rgba[a+3])scene.rgba.set(layer.rgba.subarray(a,a+4),((y+row)*scene.width+x+col)*4)
    }
   }
   frames.push(scene.rgba.slice())
  }
  return {...scene,frames}
 }
 async function festivalArt(phase,opponent,age,weapon=null){
  const awardKind=phase.endsWith('-awards')?phase.split('-')[0]:null
  const introKind=phase.endsWith('-intro')?phase.split('-')[0]:null
  const titleName={art:'E19ARTS',dance:'E19DANC',cooking:'E19COOK'}[introKind]
  if(!['lobby','arena','battle','cooking','art','dance'].includes(phase)&&
     !['cooking','art','dance'].includes(awardKind)&&!titleName)return null
  const readDat=async(name)=>(await asset('DATA/FESTIVAL/'+name+'.DAT','application/octet-stream',131072))?.arrayBuffer()
  // Measured in original 640x480 game coordinates, before browser scaling.
  // 27:0523 (registration), 27:069A (arena), 120:305F (start of the bout).
  const [art,maskName,x0,y0,w,h]=awardKind?['E19','E19M',184,40,280,90]:titleName?[titleName,'E19M',184,80,280,90]:{
   lobby:['E19SYU',null,184,166,280,128],
   arena:['E19BATL','E19M',184,80,280,90],
   battle:['WSS1','WSS1M',48,30,544,282],
   dance:['WSS2','WSS2M',48,30,544,282],
   art:['WSS3','WSS3M',48,30,544,282],
   cooking:['WSS4','WSS4M',48,30,544,282]
  }[phase]
  const [base,picture,mask]=await Promise.all([readDat('U002'),readDat(art),maskName?readDat(maskName):null])
  if(!base||!picture||(maskName&&!mask))return null
  const scene=indexedBMP(unpackDat(base)),overlay=mask?maskedLayer(picture,mask):indexedBMP(unpackDat(picture))
  if(scene.width!==640||scene.height!==480||overlay.width!==w||overlay.height!==h)
   throw Error('Unexpected original tournament layer dimensions')
  const overlayAt=(layer,left,top)=>{
   for(let y=0;y<layer.height;y++)for(let x=0;x<layer.width;x++){
    const src=(y*layer.width+x)*4
    if(layer.rgba[src+3])scene.rgba.set(layer.rgba.subarray(src,src+4),((y+top)*scene.width+x+left)*4)
   }
  }
  overlayAt(overlay,x0,y0)
  if(awardKind){
   const spec=festivalAwardSpecs[awardKind]
   const rankLabels=spec.map(([id])=>String(1+(id-0x16a)/2).padStart(2,'0'))
   const positions=spec.map(([,x])=>x)
   const pieces=['SSSHOU','SSSHOUM',...rankLabels.flatMap(id=>['SMOJI'+id,'SMOJI'+id+'M'])]
   const [board,boardM,first,firstM,second,secondM,third,thirdM]=await Promise.all(pieces.map(readDat))
   if(![board,boardM,first,firstM,second,secondM,third,thirdM].every(Boolean))return null
   const panel=maskedLayer(board,boardM)
   if(panel.width!==192||panel.height!==134)throw Error('Invalid original cooking award board')
   scene.awardPositions=positions
   scene.awardFrames=[scene.rgba.slice()]
   // Native reveal order: cooking first to third, art bronze to gold,
   // dance technical, artistic and grand.
   for(const [i,[pic,m]] of [[first,firstM],[second,secondM],[third,thirdM]].entries()){
    const x=positions[i]
    overlayAt(panel,x-8,162)
    const sign=maskedLayer(pic,m)
    if(sign.width!==136||sign.height!==40)throw Error('Invalid original cooking rank label')
    overlayAt(sign,x+20,182)
    scene.awardFrames.push(scene.rgba.slice())
   }
   return scene
  }
  // The movement/presentation rectangle is shared by the four original stages.
  // Native setup: 120:2723, 25:2009, 23:2364, and 26:1F57 respectively.
  const floorName={battle:'G001B',cooking:'C001B1',art:'C003B',dance:'G004'}[phase]
  const floor=floorName?await readDat(floorName):null
  // Existing personal packs may predate the optional stage backgrounds.
  const viewport=floor?indexedBMP(unpackDat(floor)):null
  if(viewport){
   if(viewport.width!==432||viewport.height!==180)throw Error('Unexpected original festival viewport dimensions')
   overlayAt(viewport,104,94)
  }
  if(floor&&phase==='dance')scene.danceFloor=viewport
  if(floor&&(phase==='art'||phase==='cooking')){
   // 25:1803 / 1D4D and 23:203A, with the 23:2067 judging pass for art.
   const cooking=phase==='cooking'
   const name=cooking?'C001A1':'C003A'
   const [atlasData,atlasMask,foreground,foregroundMask]=await Promise.all(
    [name,name+'M',...(cooking?['C001B2','C001B2M']:[])].map(readDat))
   if(atlasData&&atlasMask&&(!cooking||foreground&&foregroundMask)){
    const atlas=maskedLayer(atlasData,atlasMask)
    const width=cooking?80:40,columns=cooking?8:13
    const sprites=cooking?[[29,89,5],[40,89,11],[23,89,24],[14,89,19],[44,89,29],[1,89,15]]:
     artContestFrame(0)
    if(atlas.width!==width*columns||atlas.height!==(cooking?320:160))
     throw Error('Unexpected original festival contestant atlas dimensions')
    const tiles=new Map()
    function tileFor(frame){
     if(tiles.has(frame))return tiles.get(frame)
     const sx=frame%columns*width,sy=Math.floor(frame/columns)*80
     const rgba=new Uint8ClampedArray(width*80*4)
     for(let j=0;j<80;j++){
      const from=((sy+j)*atlas.width+sx)*4
      rgba.set(atlas.rgba.subarray(from,from+width*4),j*width*4)
     }
     const tile={width,height:80,rgba}
     tiles.set(frame,tile)
     return tile
    }
    for(const [x,y,frame] of sprites)overlayAt(tileFor(frame),104+8*x,94+y)
    if(!cooking){
     // Redraw the full native presentation rectangle on every pass,
     // including the uncovered background pixels, without changing scores.
     const reuse=new Map(),frames=[]
     for(let i=1;i<=20;i++){
      const poses=artContestFrame(i),key=poses.map(p=>p[2]).join(',')
      if(!reuse.has(key)){
       const rgba=viewport.rgba.slice()
       for(const [x,y,frame] of poses){
        const tile=tileFor(frame)
        for(let j=0;j<80;j++)for(let k=0;k<width;k++){
         const src=(j*width+k)*4
         if(tile.rgba[src+3])rgba.set(tile.rgba.subarray(src,src+4),((y+j)*432+8*x+k)*4)
        }
       }
       reuse.set(key,rgba)
      }
      frames.push(reuse.get(key))
     }
     scene.judging={frames,width:432,height:180,left:104,top:94}
    }
    if(cooking){
     const counter=maskedLayer(foreground,foregroundMask)
     if(counter.width!==432||counter.height!==180)throw Error('Unexpected original cooking foreground dimensions')
     overlayAt(counter,104,94)
     const [aux,auxMask,nextCounter,nextMask]=await Promise.all(['C001A2','C001A2M','C001B3','C001B3M'].map(readDat))
     if(aux&&auxMask&&nextCounter&&nextMask){
      const smallAtlas=maskedLayer(aux,auxMask),next=maskedLayer(nextCounter,nextMask)
      if(smallAtlas.width!==520||smallAtlas.height<80||next.width!==432||next.height!==180)
       throw Error('Unexpected original cooking warmup asset dimensions')
      const compose=(poses,front,servingAtlas=null,servingCounter=null)=>{
       const rgba=viewport.rgba.slice()
       const blend=(layer,left,top)=>{
        for(let j=0;j<layer.height;j++)for(let k=0;k<layer.width;k++){
         const src=(j*layer.width+k)*4
         if(layer.rgba[src+3])rgba.set(layer.rgba.subarray(src,src+4),((top+j)*432+left+k)*4)
        }
       }
       for(const [slot,x,y,frame] of poses){
        if(slot===2&&!servingAtlas){blend(tileFor(frame),8*x,y);continue}
        const atlas=servingAtlas??smallAtlas
        const rgba=new Uint8ClampedArray(40*80*4)
        const sx=frame%13*40,sy=Math.floor(frame/13)*80
        for(let j=0;j<80;j++){
         const from=((sy+j)*atlas.width+sx)*4
         rgba.set(atlas.rgba.subarray(from,from+160),j*160)
        }
        blend({rgba,width:40,height:80},8*x,y)
       }
       blend(front,0,0)
       if(servingCounter)blend(servingCounter,0,0)
       return rgba
      }
      const frames=Array.from({length:40},(_,i)=>compose(cookingWarmupFrame(i),counter))
      // 25:1E1A restores the opening figures with the next kitchen overlay.
      frames.push(compose(sprites.map(row=>[2,...row]),next))
      const [chef,chefMask,service,serviceMask]=await Promise.all(['C002A','C002AM','C001B4','C001B4M'].map(readDat))
      if(chef&&chefMask&&service&&serviceMask){
       const serviceAtlas=maskedLayer(chef,chefMask),serviceCounter=maskedLayer(service,serviceMask)
       if(serviceAtlas.width===520&&serviceAtlas.height===160&&serviceCounter.width===432&&serviceCounter.height===180)
        for(let i=0;i<45;i++)frames.push(compose(cookingServingIntroFrame(i),next,serviceAtlas,serviceCounter))
      }
      scene.judging={frames,width:432,height:180,left:104,top:94}
     }
    }
   }
  }
  const face=phase==='battle'&&require('./martial-portraits.json')[opponent]
  if(face){
   const readFace=id=>preferMData('DATA/FACE/'+id+'.DAT')
   // The opening expression is 17 at 120:12DB. Segment 5 assigns its age-specific filename.
   const girl=Number.isInteger(age)&&age>=10&&age<=18?(age<14?'F018':'F037'):null
   const [frame,frameMask,portrait,playerPortrait]=await Promise.all([readDat('SSFACE'),readDat('SSFACEM'),
    readFace(face),girl?readFace(girl):null])
   if(frame&&frameMask){
    const border=maskedLayer(frame,frameMask)
    if(border.width!==128||border.height!==140)throw Error('Unexpected original contestant portrait frame dimensions')
    const drawPortrait=async(blob,left)=>{
     const head=indexedBMP(unpackDat(await blob.arrayBuffer()))
     if(head.width!==96||head.height!==104)throw Error('Unexpected original contestant portrait dimensions')
     overlayAt(border,left,126);overlayAt(head,left+16,144)
    }
    // Left enemy and right player layers come from 120:311F–315B and 120:31AE–31D0/32DD.
    if(portrait)await drawPortrait(portrait,0)
    if(playerPortrait)await drawPortrait(playerPortrait,512)
   }
  }
  if(phase==='battle'&&weapon==null){
   // 120:2880–29BD selects by the native equipped weapon record; only unarmed is mapped.
   // 30:14D4 uses 80px frame mode, with x in octets.
   const stem='B001A'
   const layer=id=>asset('DATA/BATTLE/'+id+'.DAT','application/octet-stream',131072)
   const [picture,mask]=await Promise.all([layer(stem),layer(stem+'M')])
   if(picture&&mask){
    const atlas=maskedLayer(await picture.arrayBuffer(),await mask.arrayBuffer())
    if(atlas.width!==640||atlas.height!==160)throw Error('Unexpected original combat sprite atlas dimensions')
    const left=104+32*8,top=94+97,size=80
    const frames=[0,1].map(tile=>{
     const rgba=new Uint8ClampedArray(size*size*4)
     for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const src=(y*atlas.width+tile*size+x)*4,bg=((top+y)*scene.width+left+x)*4
      rgba.set(atlas.rgba[src+3]?atlas.rgba.subarray(src,src+4):scene.rgba.subarray(bg,bg+4),(y*size+x)*4)
     }
     return rgba
    })
    scene.idle={frames,left,top,size}
   }
  }
  return scene
 }
 async function roomArt(state={}){
  const dirs=['MDATA/ROOM','DATA/ROOM']
  const names=new Set()
  if(typeof listDirectory==='function'){
   for(const dir of dirs){
    try{for(const name of await listDirectory(dir))names.add(dir+'/'+name)}catch{}
   }
  }
  for(const dir of dirs){
   for(const stem of ['ROOM','ROOM1','ROOM2','ROOM3','ROOM4','R001','R002','R003','R004','HEYA','HEYA1','HEYA2','HEYA3','HEYA4','U001','BACK'])
    names.add(dir+'/'+stem+'.DAT')
  }
  const pics=[]
  for(const path of names){
   if(!/\.DAT$/i.test(path)||/M\.DAT$/i.test(path)||/\/FRM\d/i.test(path))continue
   try{
    const file=await asset(path,'application/octet-stream',800000)
    if(!file)continue
    const pic=indexedBMP(unpackDat(await file.arrayBuffer(),900000),640)
    if(pic.width>=320&&pic.height>=200)pics.push({path,pic})
   }catch{}
  }
  if(!pics.length)return null
  pics.sort((a,b)=>a.path.localeCompare(b.path))
  const month=state?.date?.month??1
  const season=month===12||month<=2?4:month<=5?1:month<=8?2:3
  const seasonal=pics.find(row=>new RegExp('(?:ROOM|HEYA|R00)'+season+'\\.DAT$','i').test(row.path))
  const chosen=seasonal||pics[(season-1)%pics.length]
  return {...chosen.pic,path:chosen.path,season}
 }
 async function readUiBmp(paths,maxHeight=480){
  for(const p of paths){
   try{
    const f=await asset(p,'application/octet-stream',900000)
    if(!f)continue
    return indexedBMP(unpackDat(await f.arrayBuffer(),900000),maxHeight)
   }catch{}
  }
  return null
 }
 async function roomOverlays(){
  const loadMasked=async stem=>{
   for(const dir of ['MDATA/ROOM','DATA/ROOM']){
    try{
     const [img,mask]=await Promise.all([
      asset(dir+'/'+stem+'.DAT','application/octet-stream',256*1024),
      asset(dir+'/'+stem+'M.DAT','application/octet-stream',256*1024)
     ])
     if(img&&mask)return maskedLayer(await img.arrayBuffer(),await mask.arrayBuffer())
    }catch{}
   }
   return null
  }
  const loadPlain=async stem=>{
   for(const dir of ['MDATA/ROOM','DATA/ROOM']){
    try{
     const file=await asset(dir+'/'+stem+'.DAT','application/octet-stream',256*1024)
     if(!file)continue
     const pic=indexedBMP(unpackDat(await file.arrayBuffer(),256*1024),640)
     if(pic&&pic.width>0&&pic.height>0)return pic
    }catch{}
   }
   return null
  }
  const [h1,h2,h3,h4,h5,p1,p2,p3,p4,p5,p6]=await Promise.all([
   loadMasked('H001'),loadMasked('H002'),loadMasked('H003'),loadMasked('H004'),loadMasked('H005'),
   loadPlain('P001'),loadPlain('P002'),loadPlain('P003'),loadPlain('P004'),loadPlain('P005'),loadPlain('P006')
  ])
  return {flowers:[h1,h2,h3,h4,h5],paintings:[p1,p2,p3,p4,p5,p6]}
 }
 async function swordAlternateBackdrop(){
  const f=await preferMData('DATA/SCHOOL/T005BX.DAT')
  if(!f)return null
  const pic=indexedBMP(unpackDat(await f.arrayBuffer()))
  return pic.width===320&&pic.height===128?pic:null
 }
 async function vacationArt(index){
  if(!Number.isInteger(index)||index<1||index>32)return null
  const name='VACANCE/V'+String(index).padStart(3,'0')+'.DAT'
  return readUiBmp(['MDATA/'+name,'DATA/'+name],480)
 }
 async function sceneArt(relPath){
  if(!/^(MDATA|DATA)\/(EVENT|ROOM)\/[A-Z0-9_]+\.DAT$/i.test(relPath))return null
  try{
   const file=await asset(relPath,'application/octet-stream',512*1024)
   if(!file)return null
   return indexedBMP(unpackDat(await file.arrayBuffer(),512*1024),640)
  }catch{return null}
 }
 async function uiArt(){
  const [fxclnd,fxprof,fxcmnd,fxschd,pm2icon]=await Promise.all([
   readUiBmp(['MDATA/ROOM/FXCLND.DAT','DATA/ROOM/FXCLND.DAT']),
   readUiBmp(['MDATA/ROOM/FXPROF.DAT','DATA/ROOM/FXPROF.DAT']),
   readUiBmp(['MDATA/ROOM/FXCMND.DAT','DATA/ROOM/FXCMND.DAT']),
   readUiBmp(['MDATA/ROOM/FXSCHD.DAT','DATA/ROOM/FXSCHD.DAT']),
   readUiBmp(['DATA/PATTERN/PM2ICON.DAT','MDATA/PATTERN/PM2ICON.DAT'])
  ])
  return {fxclnd,fxprof,fxcmnd,fxschd,pm2icon}
 }
 async function faceById(id){
  if(!Number.isInteger(id)||id<1||id>250)return null
  const stem='F'+String(id).padStart(3,'0')+'.DAT'
  return readUiBmp(['MDATA/FACE/'+stem,'DATA/FACE/'+stem],200)
 }
 return {openingArt,openingFinale,outfitArt,portraitArt,specialPortrait,scienceAnimation,activityAnimation,activityAssets,personalMedia,musicArchive,festivalArt,martialArt,martialAwardArt,dancePerformance,roomArt,roomOverlays,sceneArt,vacationArt,swordAlternateBackdrop,uiArt,faceById,listDirectory:typeof listDirectory==='function'?listDirectory:async()=>[],portrait:()=>asset('MDATA/RES/F001.BMP','image/bmp',131072),
  music:()=>asset('BGM/G07.WAV','audio/wav',32*1024*1024),
  voice:()=>asset('VOICE/T001.WAV','audio/wav',2*1024*1024)}
}
function indexedBMP(data,maxHeight=480){
 const d=new DataView(data)
 if(d.byteLength<54||d.getUint16(0)!==0x424d||d.getUint32(2,true)!==d.byteLength
  ||d.getUint32(14,true)!==40||d.getUint16(26,true)!==1||![1,4,8].includes(d.getUint16(28,true)))throw Error('原版肖像格式不符')
 const width=d.getInt32(18,true),rawHeight=d.getInt32(22,true),height=Math.abs(rawHeight)
 const bpp=d.getUint16(28,true),offset=d.getUint32(10,true),palette=d.getUint32(46,true)||(1<<bpp),row=Math.ceil(width*bpp/32)*4
 const compression=d.getUint32(30,true)
 if(width<1||width>640||height<1||height>maxHeight||palette>(1<<bpp)||offset<54+palette*4||offset>d.byteLength)throw Error('原版肖像尺寸無效')
 if(compression!==0&&(compression!==1||bpp!==8||rawHeight<0))throw Error('原版肖像壓縮方式不符')
 if(compression===0&&offset+row*height>d.byteLength)throw Error('原版肖像像素不足')
 const pixels=compression===1?rle8Indexes(d,offset,width,height):null
 const rgba=new Uint8ClampedArray(width*height*4)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const bit=x*bpp
  const ink=pixels?pixels[(height-y-1)*width+x]:(d.getUint8(offset+(rawHeight<0?y:height-y-1)*row+(bit>>3))>>(8-bpp-(bit&7)))&((1<<bpp)-1)
  if(ink>=palette)throw Error('原版肖像色盤無效')
  const p=54+ink*4,n=(y*width+x)*4
  rgba[n]=d.getUint8(p+2);rgba[n+1]=d.getUint8(p+1);rgba[n+2]=d.getUint8(p);rgba[n+3]=255
 }
 return {width,height,rgba}
}
// Windows BI_RLE8 bitmap embedded in some of the original LZSS DATs.
function rle8Indexes(d,offset,width,height){
 const len=d.getUint32(34,true)||d.byteLength-offset,end=offset+len
 if(end>d.byteLength)throw Error('RLE8 檔案長度有誤')
 const pixels=new Uint8Array(width*height)
 let p=offset,x=0,y=0
 const byte=()=>{if(p>=end)throw Error('RLE8 資料不完整');return d.getUint8(p++)}
 const run=n=>{if(y>=height||x+n>width)throw Error('RLE8 像素超出範圍')}
 while(p<end){
  const n=byte(),value=byte()
  if(n){
   run(n);pixels.fill(value,y*width+x,y*width+x+n);x+=n
  }else if(value===0){
   x=0;if(++y>height)throw Error('RLE8 列超出範圍')
  }else if(value===1)return pixels
  else if(value===2){
   x+=byte();y+=byte()
   if(x>width||y>=height)throw Error('RLE8 位移超出範圍')
  }else{
   run(value)
   for(let i=0;i<value;i++)pixels[y*width+x++]=byte()
   if(value&1)byte()
  }
 }
 throw Error('RLE8 缺少結尾')
}
async function waveOK(blob){
 if(!blob||blob.size<44)return false
 const d=await read(blob,0,12)
 return ascii(d,0,4)==='RIFF'&&ascii(d,8,4)==='WAVE'&&d.getUint32(4,true)+8<=blob.size
}
// The original DAT is a size-prefixed LZSS stream; output is bounded before decode.
function unpackDat(data,maxBytes=262144){
 const d=new DataView(data)
 if(d.byteLength<5)throw Error('衣片資料不完整')
 const n=d.getUint32(0,true)
 if(n<54||n>maxBytes)throw Error('衣片資料尺寸無效')
 const dst=new Uint8Array(n),ring=new Uint8Array(4096)
 let input=4,k=0,head=0xfee
 function get(){
  if(input>=d.byteLength)throw Error('衣片資料不完整')
  return d.getUint8(input++)
 }
 function put(byte){dst[k++]=byte;ring[head]=byte;head=(head+1)&4095}
 while(k<n){
  const flags=get()
  for(let bit=1;bit<=128&&k<n;bit<<=1){
   if(flags&bit)put(get())
   else {
    const lo=get(),hi=get(),offset=lo|(hi&0xf0)<<4,len=(hi&15)+3
    if(k+len>n)throw Error('衣片資料超出邊界')
    for(let i=0;i<len;i++)put(ring[(offset+i)&4095])
   }
  }
 }
 return dst.buffer
}
function standingPortrait(id,age,form){
 if(!Number.isInteger(id)||!Number.isInteger(age)||!['slim','medium','heavy'].includes(form))return null
 const group=require('./wardrobe-portrait-oracle.json')[Math.max(10,Math.min(17,age))-10]
 const row=group.forms[form==='heavy'?1:0]
 if(!Object.hasOwn(row.outfits,id))return null
 return {body:row.body,dress:row.outfits[id]}
}
function maskedLayer(image,mask){
 const pic=indexedBMP(unpackDat(image)),m=indexedBMP(unpackDat(mask))
 if(pic.width!==m.width||pic.height!==m.height)throw Error('原版圖層與遮罩尺寸不同')
 for(let i=0;i<pic.rgba.length;i+=4)if(m.rgba[i]||m.rgba[i+1]||m.rgba[i+2])pic.rgba.fill(0,i,i+4)
 return pic
}
function composeStanding(layers){
 if(![2,3].includes(layers.length))throw Error('立繪需要原版的底圖與表情，服裝層依原版選擇')
 const decoded=layers.map(([image,mask])=>maskedLayer(image,mask))
 const {width,height}=decoded[0]
 const pic={width,height,rgba:new Uint8ClampedArray(width*height*4)}
 for(const layer of decoded){
  if(layer.width!==width||layer.height!==height)throw Error('立繪圖層尺寸不同')
  for(let i=0;i<layer.rgba.length;i+=4)if(layer.rgba[i+3]){
   pic.rgba.set(layer.rgba.subarray(i,i+4),i)
  }
 }
 return cropLayer(pic)
}
function dressedArt(image,mask){return cropLayer(maskedLayer(image,mask))}
function cropLayer(pic){
 let x0=pic.width,y0=pic.height,x1=0,y1=0
 for(let y=0;y<pic.height;y++)for(let x=0;x<pic.width;x++){
  const i=(y*pic.width+x)*4
  if(pic.rgba[i+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)}
 }
 if(x0>=x1||y0>=y1)throw Error('衣片沒有可見像素')
 const width=x1-x0,height=y1-y0,rgba=new Uint8ClampedArray(width*height*4)
 for(let y=0;y<height;y++){
  const i=((y+y0)*pic.width+x0)*4
  rgba.set(pic.rgba.subarray(i,i+width*4),y*width*4)
 }
 return {width,height,rgba}
}
// 52:0EF4,1058,1150 and 30:14D4. The source cells are 40x80.
function scienceFrames(atlas,mask,bg,variant,rolls=[1,1,1,1,1]){
 if(!Array.isArray(rolls)||rolls.length!==5||rolls.some(v=>![1,2,3].includes(v)))throw Error("Invalid presentation rolls")
 const src=maskedLayer(atlas,mask),base=indexedBMP(unpackDat(bg))
 if(src.width!==520||src.height!==80||base.width!==320||base.height!==128)throw Error('科學課動畫尺寸不符')
 const active=[[0,1,0,1,0],[3,3,4,4,3],[5,6,5,6,5]][variant]
 let third=0
 const frames=active.map((student,k)=>{
  const rgba=base.rgba.slice()
  const positions=[[7+k%2,112],[9+k%2,176],[11+third,8],[student,240]]
  for(const [tile,x0] of positions)for(let y=0;y<80;y++)for(let x=0;x<40;x++){
   const s=(y*520+tile*40+x)*4,d=((y+34)*320+x+x0)*4
   if(src.rgba[s+3])rgba.set(src.rgba.subarray(s,s+4),d)
  }
  if(rolls[k]!==1)third^=1
  return {width:320,height:128,rgba}
 })
 // 12 original countdown units; default speed 2 and a 16 ms timer unit.
 return {frames,frameMs:192}
}
function spritePath(file){
 return typeof file==='string'&&/^(JOB|SCHOOL)\\[A-Z0-9]+\.DAT$/.test(file)?'DATA/'+file.replace('\\','/'):null
}
function composeActivity(recipe,bg,atlases){
 if(bg.width!==320||bg.height!==128)throw Error('活動背景尺寸不符')
 const frames=recipe.frames.map(steps=>{
  const rgba=bg.rgba.slice()
  for(const [slot,x0,y0,tile] of steps){
   if(tile<0)continue
   const a=atlases[slot]
   const w=a.mode===2?a.width:a.mode===1?80:40,h=a.mode===2?a.height:80
   const columns=a.mode===2?1:a.mode===1?8:13
   const sx=tile%columns*w,sy=Math.floor(tile/columns)*h
   if(sx+w>a.width||sy+h>a.height)throw Error('活動影格超出圖集')
   for(let y=Math.max(0,-y0);y<Math.min(h,128-y0);y++)
    for(let x=Math.max(0,-x0);x<Math.min(w,320-x0);x++){
     const s=((sy+y)*a.width+sx+x)*4,d=((y+y0)*320+x+x0)*4
     if(a.rgba[s+3])rgba.set(a.rgba.subarray(s,s+4),d)
    }
  }
  return {width:320,height:128,rgba}
 })
 return {frames,frameMs:(recipe.delays[0]??12)*16}
}
function personalPaths(){
 const map=new Map([['MDATA/RES/F001.BMP',['image/bmp',131072]],['VOICE/T001.WAV',['audio/wav',2097152]],...['G04','G05','G06','G07','G08','G09','G10','G11','G22','G23'].map(id=>['BGM/'+id+'.WAV',['audio/wav',33554432]])])
 const add=p=>map.set(p,['application/octet-stream',131072])
 const pair=(dir,stem)=>{add('DATA/'+dir+'/'+stem+'.DAT');add('DATA/'+dir+'/'+stem+'M.DAT')}
 for(const row of require('./wardrobe-portrait-oracle.json'))for(const {body,outfits} of row.forms){
  pair('GIRL',body);pair('GIRL',body+'B')
  for(const stem of Object.values(outfits))if(stem)pair('DRESS',stem)
 }
 for(const stem of ['E19SYU','E19M','E19BATL','E19','SSSHOU','SSSHOUM','SMOJI01','SMOJI01M','SMOJI09','SMOJI09M','SMOJI10','SMOJI10M','U002','WSS1','WSS1M','WSS2','WSS2M','WSS3','WSS3M','WSS4','WSS4M','SSFACE','SSFACEM','G001B','C001B1','C001A1','C001A1M','C001B2','C001B2M','C001A2','C001A2M','C001B3','C001B3M','C002A','C002AM','C001B4','C001B4M','C003B','C003A','C003AM','G004'])add('DATA/FESTIVAL/'+stem+'.DAT')
 pair('BATTLE','B001A')
 for(const stem of ['F018','F037',...Object.values(require('./martial-portraits.json'))])add('DATA/FACE/'+stem+'.DAT')
 for(const stem of ['A006','A007','A028','A053'])pair('GIRL',stem)
 for(const key of [...Object.values(require('./activity-animation-oracle.json')),...Object.values(require('./activity-variants-oracle.json')).flat()]){
  for(const file of [key.backdrop,...Object.values(key.atlases).flatMap(a=>a.slice(1))]){
   const p=spritePath(file);if(p)add(p)
  }
 }
 return map
}
// All disc-backed browser routes share the same decoders and bounded files.
const personalDirectories=Object.freeze(['BGM','VOICE','DATA/BATTLE','DATA/DRESS','DATA/ENDING','DATA/FACE',
 'DATA/FESTIVAL','DATA/GIRL','DATA/JOB','DATA/RPG','DATA/SCHOOL','MDATA/DANCE','MDATA/ENDING',
 'MDATA/EVENT','MDATA/LAST','MDATA/OPENING','MDATA/VACANCE','DATA/VACANCE','MDATA/FACE','MDATA/SCHOOL','MDATA/JOB','MDATA/RES','MDATA/ROOM'])
const personalByteLimit=224*1024*1024
const personalProgramSize=1978368
function personalSpec(key){
 const range=/^@NE\/(\d{1,7})-(\d{1,7})$/.exec(key)
 if(range){
  const start=Number(range[1]),end=Number(range[2])
  if(start>=0&&end>start&&end<=personalProgramSize&&end-start<=65536)return ['application/octet-stream',end-start]
  return null
 }
 const i=key.lastIndexOf('/'),dir=key.slice(0,i),name=key.slice(i+1)
 if(!personalDirectories.includes(dir))return null
 if(dir==='BGM')return /^G(?:0[1-9]|[12][0-9]|3[01])\.WAV$/.test(name)?['audio/wav',32*1024*1024]:null
 if(dir==='VOICE')return /^T(?:00[1-9]|0[1-9]\d|[12]\d\d|3[0-4]\d)\.WAV$/.test(name)?['audio/wav',2097152]:null
 if(dir==='MDATA/RES')return name==='F001.BMP'?['image/bmp',131072]:null
 return /^[A-Z0-9_]{1,16}\.DAT$/.test(name)?['application/octet-stream',400000]:null
}
function openGoldenPack(pack){
 const legacy=pack?.format==='pm2-personal-media-1'
 if((!legacy&&pack?.format!=='pm2-personal-media-2')||!pack.files||typeof pack.files!=='object'||Array.isArray(pack.files))
  throw Error('個人素材包格式錯誤')
 const allowed=legacy?personalPaths():null
 let total=0
 for(const key of Object.keys(pack.files)){
  const data=pack.files[key]
  const spec=legacy?allowed.get(key):personalSpec(key)
  if(!spec||typeof data!=='string'||data.length>Math.ceil(spec[1]/3)*4||data.length%4)
   throw Error('個人素材包含不支援的檔案')
  total+=data.length
  if(total>Math.ceil(personalByteLimit/3)*4+16384)throw Error('個人素材包過大')
 }
 if(!Object.hasOwn(pack.files,'MDATA/RES/F001.BMP'))throw Error('個人素材包缺少基本影像')
 const decode=(key,cap)=>{
  const raw=atob(pack.files[key])
  if(!raw.length||raw.length>cap)throw Error('個人素材包大小錯誤')
  const bytes=new Uint8Array(raw.length)
  for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n)
  return bytes
 }
 const asset=async(key,mime,cap)=>Object.hasOwn(pack.files,key)?new Blob([decode(key,cap)],{type:mime}):null
 if(legacy)return goldenMedia(asset)
 for(const key of ['@NE/0-64','MDATA/OPENING/O008.DAT','BGM/G31.WAV'])
  if(!Object.hasOwn(pack.files,key))throw Error('個人素材包不完整：'+key)
 const program={size:personalProgramSize,slice(start,end){
  const key='@NE/'+start+'-'+end
  if(!personalSpec(key)||!Object.hasOwn(pack.files,key))throw Error('個人素材包缺少原版資料區段')
  const bytes=decode(key,end-start)
  if(bytes.length!==end-start)throw Error('個人素材包資料區段大小錯誤')
  return new Blob([bytes])
 }}
 return completeGoldenMedia(asset,async()=>program,async path=>{
  const prefix=path.toUpperCase().replace(/\/$/,'')+'/'
  return Object.keys(pack.files).filter(key=>key.startsWith(prefix)&&!key.slice(prefix.length).includes('/')).map(key=>key.slice(prefix.length))
 })
}

module.exports={openGoldenISO,openGoldenPack,careerLastStem,MARRIAGE_EVENT_SPECS,festivalAwardSpecs,personalByteLimit,indexedBMP,waveOK,unpackDat,dressedArt,standingPortrait,composeStanding,scienceFrames,composeActivity,artContestFrame,cookingWarmupFrame,cookingServingIntroFrame,cookingJudgeCue}
module.exports.endingOpeningMedia=require('./ending-opening-media.cjs')
