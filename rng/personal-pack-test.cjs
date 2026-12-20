'use strict'
const a=require('node:assert/strict')
const {openGoldenPack}=require('./iso-media.cjs')
const dummy='AA==',files={'MDATA/RES/F001.BMP':dummy,'@NE/0-64':dummy,'MDATA/OPENING/O008.DAT':dummy,'BGM/G31.WAV':dummy}
const wrap=(files)=>({format:'pm2-personal-media-2',files})
const media=openGoldenPack(wrap(files))
for(const n of ['openingFinale','occupationArt','marriageArt','adventureMap','adventureView','forestReader',
 'fatherTalkLine','fatherTalkVoice','endingAssessmentVoice','duelFace','openingFace','cityServiceArt','northernSequence'])
 a.equal(typeof media[n],'function',n)
for(const key of ['PM2WIN.EXE','VOICE/T350.WAV','@NE/0-1978368','@NE/1978000-1979000','DATA/FACE/../F018.DAT',
 'DATA/RPG/PM2WIN.EXE','BGM/G32.WAV'])a.throws(()=>openGoldenPack(wrap({...files,[key]:dummy})),key)
a.throws(()=>openGoldenPack(wrap({...files,'MDATA/OPENING/O008.DAT':undefined})))
a.throws(()=>openGoldenPack(wrap({'MDATA/RES/F001.BMP':dummy})))
a.doesNotThrow(()=>openGoldenPack({format:'pm2-personal-media-1',files:{'MDATA/RES/F001.BMP':dummy}}))
;(async()=>{await a.rejects(()=>media.adventureMap('RPGE'),/size|大小/)})().catch(e=>{console.error(e);process.exitCode=1})
