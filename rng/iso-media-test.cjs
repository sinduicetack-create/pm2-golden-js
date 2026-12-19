'use strict'
const assert=require('node:assert/strict')
const {openGoldenISO,indexedBMP,waveOK,unpackDat}=require('./iso-media.cjs')
const S=2048
const im=Buffer.alloc(S*24)
function pair(x,p,v,n=4){x['writeUInt'+(n*8)+'LE'](v,p);x['writeUInt'+(n*8)+'BE'](v,p+n)}
function rec(name,at,size,dir=false){
 const label=Buffer.from(name,'ascii'),r=Buffer.alloc(33+label.length+Number(label.length%2===0))
 r[0]=r.length;pair(r,2,at);pair(r,10,size);r[25]=dir?2:0;pair(r,28,1,2);r[32]=label.length;label.copy(r,33)
 return r
}
function dir(at,records){Buffer.concat(records).copy(im,at*S)}
im.write('\x01CD001\x01',16*S,'ascii');pair(im,16*S+128,S,2)
rec('\x00',18,S,true).copy(im,16*S+156)
dir(18,[rec('Pm2Win.exe;1',22,8),rec('Mdata',19,S,true)])
dir(19,[rec('Res',20,S,true)])
dir(20,[rec('F001.bmp;1',21,66)])
const bmp=im.subarray(21*S,21*S+66)
bmp.write('BM');bmp.writeUInt32LE(66,2);bmp.writeUInt32LE(62,10);bmp.writeUInt32LE(40,14)
bmp.writeInt32LE(1,18);bmp.writeInt32LE(1,22);bmp.writeUInt16LE(1,26);bmp.writeUInt16LE(8,28)
bmp.writeUInt32LE(2,46);bmp[58]=12;bmp[59]=34;bmp[60]=56;bmp[62]=1
;(async()=>{
 const file=new Blob([im]), m=await openGoldenISO(file)
 const portrait=await m.portrait(), pic=indexedBMP(await portrait.arrayBuffer())
 assert.deepEqual([pic.width,pic.height,...pic.rgba],[1,1,56,34,12,255])
 assert.equal(await m.music(),null)
 assert.equal(await waveOK(null),false)
 assert.equal(await waveOK(new Blob([Buffer.alloc(50)])),false)
 im[16*S+159]^=1
 await assert.rejects(()=>openGoldenISO(new Blob([im])),/不一致/)
 await assert.rejects(()=>openGoldenISO(new Blob([])),/ISO 9660/)
})().catch(e=>{console.error(e);process.exitCode=1})

// Synthetic literal DAT, no original assets in the source tree.
const literal=[...bmp]
const stream=Buffer.concat([Buffer.from([66,0,0,0]),...Array.from({length:9},(_,i)=>
 Buffer.from([255,...literal.slice(i*8,i*8+8)]))])
const arrayBuffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
assert.deepEqual(Buffer.from(unpackDat(arrayBuffer(stream))),bmp)
assert.throws(()=>unpackDat(arrayBuffer(stream.subarray(0,12))))
const oversized=Buffer.from(stream);oversized.writeUInt32LE(262145,0)
assert.throws(()=>unpackDat(arrayBuffer(oversized)))
