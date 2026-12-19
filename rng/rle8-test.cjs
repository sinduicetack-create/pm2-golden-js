'use strict'
const assert=require('node:assert/strict'),{indexedBMP}=require('./iso-media.cjs')
const rle=[4,1,0,0,0,2,1,0,0,3,2,1,2,0,0,0,0,4,2,2,1,1,0,0,0,1]
const palette=[0,0,0,0,0,0,255,0,0,255,0,0]
function bmp(a){
 const b=Buffer.alloc(66+a.length)
 b.write('BM');b.writeUInt32LE(b.length,2);b.writeUInt32LE(66,10);b.writeUInt32LE(40,14)
 b.writeInt32LE(4,18);b.writeInt32LE(3,22);b.writeUInt16LE(1,26);b.writeUInt16LE(8,28)
 b.writeUInt32LE(1,30);b.writeUInt32LE(a.length,34);b.writeUInt32LE(3,46)
 b.set(palette,54);b.set(a,66)
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
}
const image=indexedBMP(bmp(rle))
assert.deepEqual([image.width,image.height],[4,3])
const indices=[]
for(let i=0;i<image.rgba.length;i+=4)indices.push(image.rgba[i]?1:image.rgba[i+1]?2:0)
assert.deepEqual(indices,[2,2,1,1,0,2,1,2,1,1,1,1])
assert.throws(()=>indexedBMP(bmp([5,1,0,1])),/RLE8/)
assert.throws(()=>indexedBMP(bmp([0,2,5,0,0,1])),/RLE8/)
assert.throws(()=>indexedBMP(bmp(rle.slice(0,-2))),/RLE8/)
assert.throws(()=>indexedBMP(bmp([0,3,2,1])),/RLE8/)
console.log('RLE8 runs, escapes, padding, row order, and malformed data verified')
