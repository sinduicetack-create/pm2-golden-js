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
  return file.slice(r.start,r.start+r.size,mime)
 }
 // Only the whitelisted media are reachable via this API; executables are never read or loaded.
 return {portrait:()=>asset('MDATA/RES/F001.BMP','image/bmp',131072),
  music:()=>asset('BGM/G07.WAV','audio/wav',32*1024*1024),
  voice:()=>asset('VOICE/T001.WAV','audio/wav',2*1024*1024)}
}
function indexedBMP(data){
 const d=new DataView(data)
 if(d.byteLength<54||d.getUint16(0)!==0x424d||d.getUint32(2,true)!==d.byteLength
  ||d.getUint32(14,true)!==40||d.getUint16(26,true)!==1||d.getUint16(28,true)!==8||d.getUint32(30,true)!==0)throw Error('原版肖像格式不符')
 const width=d.getInt32(18,true),rawHeight=d.getInt32(22,true),height=Math.abs(rawHeight)
 const offset=d.getUint32(10,true),palette=d.getUint32(46,true)||256,row=Math.ceil(width/4)*4
 if(width<1||width>640||height<1||height>480||palette>256||offset<54+palette*4||offset+row*height>d.byteLength)throw Error('原版肖像尺寸無效')
 const rgba=new Uint8ClampedArray(width*height*4)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const ink=d.getUint8(offset+(rawHeight<0?y:height-y-1)*row+x)
  if(ink>=palette)throw Error('原版肖像色盤無效')
  const p=54+ink*4,n=(y*width+x)*4
  rgba[n]=d.getUint8(p+2);rgba[n+1]=d.getUint8(p+1);rgba[n+2]=d.getUint8(p);rgba[n+3]=255
 }
 return {width,height,rgba}
}
async function waveOK(blob){
 if(!blob||blob.size<44)return false
 const d=await read(blob,0,12)
 return ascii(d,0,4)==='RIFF'&&ascii(d,8,4)==='WAVE'&&d.getUint32(4,true)+8<=blob.size
}
module.exports={openGoldenISO,indexedBMP,waveOK}
