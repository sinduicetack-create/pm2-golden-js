'use strict'
// Read only the six expedition maps, from the owner's Golden Edition NE resources.
const sizes=Object.freeze({RPGE:[200,100],RPGW:[200,100],RPGS:[160,160],RPGN1:[160,80],RPGN2:[160,96],RPGN3:[40,104]})
const kinds=Object.freeze({ATTR:0xff01,CHIP:0xff02,MASK:0xff04})
const cap=32768
async function read(blob,offset,count){
 if(!Number.isSafeInteger(offset)||offset<0||count<1||offset+count>blob.size)throw Error('Invalid expedition resource offset')
 return new DataView(await blob.slice(offset,offset+count).arrayBuffer())
}
function cstr(view,at,limit){
 let out=''
 while(at<limit){
  const n=view.getUint8(at++)
  if(!n)return [out,at]
  if(n<0x20||n>0x7e)throw Error('Invalid expedition resource name')
  out+=String.fromCharCode(n)
 }
 throw Error('Unterminated expedition resource name')
}
async function openExpeditionResources(exe){
 const mz=await read(exe,0,64)
 if(mz.getUint16(0,true)!==0x5a4d)throw Error('Invalid Golden Edition program header')
 const h=mz.getUint32(60,true),ne=await read(exe,h,64)
 if(ne.getUint16(0,true)!==0x454e)throw Error('Expedition maps need the original Win16 edition')
 const rel=ne.getUint16(0x24,true),end=ne.getUint16(0x26,true)
 if(rel<64||end-rel<2||end-rel>cap)throw Error('Invalid expedition resource directory')
 const t=await read(exe,h+rel,end-rel),shift=t.getUint16(0,true)
 if(shift>16)throw Error('Invalid expedition resource alignment')
 const scale=2**shift,table=new Map()
 for(let p=2;;){
  if(p+2>t.byteLength)throw Error('Unterminated expedition resource directory')
  const type=t.getUint16(p,true)
  if(!type)break
  if(p+8>t.byteLength)throw Error('Truncated expedition resource type')
  const count=t.getUint16(p+2,true);p+=8
  if(p+12*count>t.byteLength)throw Error('Truncated expedition resource table')
  for(let i=0;i<count;i++,p+=12){
   const key=type+':'+t.getUint16(p+6,true)
   if(table.has(key))throw Error('Duplicate expedition resource')
   table.set(key,[t.getUint16(p,true)*scale,t.getUint16(p+2,true)*scale])
  }
 }
 const nt=table.get(0x800f+':'+0x8001)
 if(!nt||nt[1]>cap)throw Error('Missing expedition resource aliases')
 const names=await read(exe,...nt),aliases=new Map()
 for(let p=0;;){
  if(p+2>names.byteLength)throw Error('Unterminated expedition alias directory')
  const length=names.getUint16(p,true)
  if(!length)break
  if(length<8||p+length>names.byteLength)throw Error('Invalid expedition alias record')
  const type=names.getUint16(p+2,true),id=names.getUint16(p+4,true)
  const [kind,start]=cstr(names,p+6,p+length),[region]=cstr(names,start,p+length)
  p+=length
  if(!Object.hasOwn(kinds,kind)||!Object.hasOwn(sizes,region))continue
  const key=kind+'/'+region,row=table.get(type+':'+id)
  if(!row||type!==kinds[kind]||aliases.has(key))throw Error('Incorrect expedition alias')
  aliases.set(key,row)
 }
 return async region=>{
  if(!Object.hasOwn(sizes,region))return null
  const [width,height]=sizes[region],bytes=width*height*2
  const layers=await Promise.all(Object.keys(kinds).map(async kind=>{
   const row=aliases.get(kind+'/'+region)
   if(!row||row[1]!==Math.ceil(bytes/scale)*scale)throw Error('Incorrect expedition map size')
   const data=await read(exe,row[0],bytes)
   return Uint16Array.from({length:width*height},(_,i)=>data.getUint16(i*2,true))
  }))
  return {region,width,height,attributes:layers[0],tiles:layers[1],masks:layers[2]}
 }
}
module.exports={openExpeditionResources,sizes}

// Bounded, read-only access to the known Golden Edition text segment.
async function encounterReader(exe){
 const part=await read(exe,462336,16526)
 const hash=await crypto.subtle.digest('SHA-256',part.buffer)
 if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!==
  'ae80c6bdb6f55aa34e9e7319fdf59062a8c90ebae00a78e5bc2f5b77f2aa0334')throw Error('不支援此版本的遭遇資料')
 const bytes=new Uint8Array(part.buffer),decoder=new TextDecoder('big5',{fatal:true})
 function line(at,index=0){
  for(let i=0;i<=index;i++){
   const end=bytes.indexOf(0,at)
   if(end<at||end-at>256)throw Error('無法讀取遭遇對話')
   if(i===index)return decoder.decode(bytes.subarray(at,end))
   at=end+1
  }
 }
 return (id,phase,action,roll)=>{
  const r=require('./forest-events.cjs').encounterChoice(id,phase,action,roll)
  return {name:line(r.name),intro:line(r.base,r.intro),reply:r.reply===null?null:line(r.base,r.reply),
   response:action===0?line(r.intro?0x47:0x3e):line(0x57),buttons:line(0x23).split(',')}
 }
}
module.exports.encounterReader=encounterReader

// Segment and offsets verified against the exact Golden Edition. Do not
// publish the strings: decode the two bounded fields from the owner's disc.
async function sacredTreeReader(exe){
 const part=await read(exe,663040,6689)
 const digest=await crypto.subtle.digest('SHA-256',part)
 const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
 if(actual!=='97609b5ecd3738a58832516abe1797a7612bd12fb9e546f28520b49bd531d8cb')throw Error('Unsupported sacred tree segment')
 const bytes=new Uint8Array(part.buffer),decoder=new TextDecoder('big5',{fatal:true})
 const offsets=new Set([0xc40,0xc6d,0xc88,0xcd1,0xcee,0xd0f,0xd2e,0xd7f,0xd9a,0xdcd,
  0xde2,0xe1f,0xe38,0xe4b,0xeac,0xee9,0xefb,0xf10,0xf21,0xf44,0xf72,0xf85,0xfb0,0xfc5,0xfe8,
  0x1016,0x1029,0x103c,0x104d,0x106e,0x1099,0x10d6,0x1105])
 return (name,lines=[0xc40,0xc6d])=>lines.map(at=>{
  if(!offsets.has(at))throw Error('Unknown sacred tree line')
  const end=bytes.indexOf(0,at)
  if(end<=at||end-at>256)throw Error('Invalid sacred tree line')
  return decoder.decode(bytes.subarray(at,end)).replace(/%s/g,()=>name)
 })
}
module.exports.sacredTreeReader=sacredTreeReader

async function eastDragonReader(exe){
 const part=await read(exe,648704,11200)
 const digest=await crypto.subtle.digest('SHA-256',part)
 const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
 if(actual!=='324cc5fe78d7fafb59ad7b288cfa8dcac4b055934f840c37fbf8cb30334cdc96')throw Error('Unsupported East dragon segment')
 const bytes=new Uint8Array(part.buffer),decoder=new TextDecoder('big5',{fatal:true})
 function line(at){
  const end=bytes.indexOf(0,at)
  if(end<=at||end-at>256)throw Error('Invalid East dragon line')
  return decoder.decode(bytes.subarray(at,end))
 }
 const choice=line(0x28).split(',')
 if(choice.length!==2)throw Error('Invalid dragon menu')
 const profile=require('./east-dragons-study.cjs').eastDragonProfile
 return stage=>{
  if(![1,2,3].includes(stage))throw Error('Unknown dragon scene')
  const row=profile(stage>=2,stage>=3,false).words
  const [name,opening,reply,spared]=row.slice(17)
  return {name:line(name),intro:[2,opening,0x1d,reply].map(line),choice,spare:[0x3a,spared].map(line)}
 }
}
module.exports.eastDragonReader=eastDragonReader

async function dragonBountyReader(exe){
 const part=await read(exe,747008,2916)
 const digest=await crypto.subtle.digest('SHA-256',part)
 const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
 if(hash!=='20841455973b00e9ba408ee88b1c8a877c4b7db8878a309f35a642b9d2c679ab')throw Error('Unsupported dragon bounty segment')
 const bytes=new Uint8Array(part.buffer),decoder=new TextDecoder('big5',{fatal:true})
 const line=at=>{
  const end=bytes.indexOf(0,at)
  if(end<=at||end-at>256)throw Error('Invalid dragon bounty line')
  return decoder.decode(bytes.subarray(at,end))
 }
 const names=[0x72,0x7e,0x8a].map(line)
 const format=(at,...values)=>{
  let i=0
  const result=line(at).replace(/%s/g,()=>String(values[i++]))
  if(i!==values.length)throw Error('Unexpected bounty format')
  return result
 }
 return (state,reward)=>{
  const named=reward.ids.map(id=>names[id-1]).join(line(0x7b))
  return [line(0x93),format(0xb4,named,state.parent,state.daughter),format(0xf3,named),line(0x11c),line(0x13d),
   format(reward.kind===1?0x173:0x18a,state.daughter,reward.bonus),format(0x1a1,reward.pay)]
 }
}
module.exports.dragonBountyReader=dragonBountyReader
async function southSignsReader(exe){
 const part=await read(exe,439808,7396)
 const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',part)),b=>b.toString(16).padStart(2,'0')).join('')
 if(actual!=='a9fe9dc241c219602780a68fe00eea340684e7b0f1300947bae678b2ca8c9e71')throw Error('Unsupported South sign segment')
 const bytes=new Uint8Array(part.buffer),decoder=new TextDecoder('big5',{fatal:true})
 return [0x1199,0x11c0,0x1203,0x123e].map(at=>{
  const end=bytes.indexOf(0,at)
  if(end<=at||end-at>256)throw Error('Invalid original South sign')
  return decoder.decode(bytes.subarray(at,end))
 })
}
module.exports.southSignsReader=southSignsReader


// 31:2E46/2E92 mutate CHIP and ATTR of northern level three, not MASK.
function northTerrain(map,flags={}){
 if(map.region!=='RPGN3'||!(flags.northStairsSeen||flags.northBridgeGone))return map
 const {width}=map,tiles=map.tiles.slice(),attributes=map.attributes.slice()
 function range(x,y1,y2){
  for(let y=y1;y<=y2;y++)for(let xx=x;xx<x+2;xx++){
   const i=y*width+xx
   tiles[i]=1
   attributes[i]=0
  }
 }
 if(flags.northStairsSeen)range(17,24,63)
 if(flags.northBridgeGone){
  for(let y=69;y<=75;y++)for(let x=16;x<=17;x++)tiles[y*width+x]=0x56+(y-69)*16+(x-16)
  range(16,76,84)
 }
 return {...map,tiles,attributes}
}
module.exports.northTerrain=northTerrain
function southTerrain(map,flags={}){
 if(map.region!=='RPGS'||!flags.southChests?.length)return map
 const tiles=map.tiles.slice(),masks=map.masks.slice()
 for(const id of flags.southChests){
  const p=[null,[9,45],[107,92],[134,134]][id]
  if(!p)continue
  const at=p[1]*map.width+p[0],layer=masks[at]?masks:tiles
  layer[at]=569
  layer[at+1]=570
 }
 return {...map,tiles,masks}
}
module.exports.southTerrain=southTerrain

async function southSpecialReader(exe){
 const part=await read(exe,481792,26039)
 const digest=await crypto.subtle.digest('SHA-256',part.buffer)
 if(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')!==
  '3f72f84728fabd06cf881115adf5ccc5e38d26ab3fab496953172e4e5cc2449f')throw Error('Unsupported original special encounter segment')
 const buf=new Uint8Array(part.buffer),dec=new TextDecoder('big5',{fatal:true}),
  allowed=new Set([0x11,0x37,0x76,0x96,0xad,0xb4,0xc2,0xdd,0xe8,0x107,0x13f,0x158,0x163,0x17a,
   0x1af,0x1be,0x1d7,0x24eb,0x2542,0x255b,0x2580,0x25a1,0x25be,0x25e7,0x26a7,0x26ce,0x26e1,0x31b0,0x31e4,0x3203,0x3220,0x3233,0x3246,0x3263,0x3d2e,0x3d41,0x3d56,0x3d77,0x3d94,0x3db9,0x3dd6,
   0x3e24,0x3e47,0x3e62,0x3e7b,0x3ea2,0x3ebb,0x3f11,0x3f3a,0x3f4d,0x3f81,0x3f9e,0x3fb1,...require("./secondary-registry.cjs").secondaryQuoteOffsets()])
 return (offset,...args)=>{
  if(!allowed.has(offset))throw Error('Unsupported original special encounter line')
  const end=buf.indexOf(0,offset)
  if(end<=offset||end>offset+192)throw Error('Invalid original special encounter line')
  let i=0
  const text=dec.decode(buf.subarray(offset,end))
  const line=text.replace(/%s/g,()=>String(args[i++]??''))
  if(i!==args.length)throw Error('Invalid original special encounter format')
  return line
 }
}
module.exports.southSpecialReader=southSpecialReader

async function westSignsReader(exe){
 const part=await read(exe,430080,8052)
 const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',part)),b=>b.toString(16).padStart(2,'0')).join('')
 if(actual!=='617524177672bd3723e4c368af60dd8ba9d8d8a947a22d440e7e630ee041af2b')throw Error('Unsupported West sign segment')
 const bytes=new Uint8Array(part.buffer),decoder=new TextDecoder('big5',{fatal:true})
 return [0x1492,0x14c5,0x14e8,0x1511,0x1520,0x152f].map(at=>{
  const end=bytes.indexOf(0,at)
  if(end<=at||end-at>256)throw Error('Invalid original West sign')
  return decoder.decode(bytes.subarray(at,end))
 })
}
module.exports.westSignsReader=westSignsReader
