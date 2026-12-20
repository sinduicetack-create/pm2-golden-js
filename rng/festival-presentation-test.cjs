'use strict'
const a=require('node:assert/strict'),{danceMotion}=require('./royal-dance-motion.cjs')
const {danceVisualDress}=require('./dance-festival.cjs')
const {festivalAwardSpecs}=require('./iso-media.cjs')
const count=[49,48,48,48,48,38,34,48,58,56,48]
for(let id=1;id<=11;id++){
 const frames=danceMotion(id)
 a.equal(frames.length,count[id-1])
 a.ok(frames.every(({column,y,pose,ticks})=>column>=4&&column<=38&&y===89&&pose>=0&&pose<=7&&[0,5,8].includes(ticks)))
}
a.equal(danceVisualDress(51,['festival-dress:51','festival-dance-original']),46)
a.equal(danceVisualDress(51,['festival-dress:53','festival-dance-perform','festival-dress:46','festival-dance-back','festival-dress:51','festival-dance-original']),53)
a.equal(danceVisualDress(51,['festival-dress:53','festival-dance-perform','festival-dress:51','festival-dance-original','festival-dress:51','festival-dance-original']),53)
a.equal(danceVisualDress(48,['festival-dress:48','festival-dance-original']),48)
a.deepEqual(festivalAwardSpecs.cooking.map(([id])=>id),[0x16a,0x17a,0x17c])
a.deepEqual(festivalAwardSpecs.art.map(([,x])=>x),[440,40,240])
a.deepEqual(festivalAwardSpecs.dance.map(([,x])=>x),[40,440,240])
