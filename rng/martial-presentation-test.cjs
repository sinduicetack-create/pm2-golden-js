'use strict'
const assert=require('node:assert/strict')
const P=require('./martial-presentation.cjs')
const raw=require('./martial-presentation-golden.json')
assert.equal(Object.keys(raw.clips).length,476)
assert.equal(Object.values(raw.clips).reduce((n,[i])=>n+raw.frames[i].length,0),7816)
const anita=P.martialMotionFrames('ready',17)
assert.deepEqual(anita[0].draws,[[1,360,191,0],[2,184,191,0]])
const spell=P.martialMotionFrames('playerMagic',17,'critical')
assert.equal(spell.length,9)
assert.deepEqual(spell[0].draws,[[2,216,191,0],[1,360,191,9]])
assert.deepEqual(spell[6].sounds,[3])
assert.equal(P.martialMotionFrames('playerMagic',17,'blocked').some(x=>x.sounds.length),false)
const stages=[
 {type:'pChoice',pAction:1},{type:'drawPanel',hitFlag:2},
 {type:'eChoice',eAction:2},{type:'drawPanel',hitFlag:1,criticalE:1},
 {type:'winner',winner:1}]
assert.deepEqual(P.martialRoundPresentation(stages,17).map(x=>[x.key,x.outcome]),
 [['ready',undefined],['playerPhysical','miss'],['ready',undefined],['enemyMagic','critical'],['playerWin',undefined]])
const award=P.martialAwardPresentation(2)
assert.equal(award.music,'G26')
assert.deepEqual(award.board.map(({art,x,y})=>[art,x,y]),[
 ['SSSHOU',120,162],['SMOJI01',148,182],['SSSHOU',328,162],['SMOJI02',356,182]])
assert.equal(P.martialAwardPresentation(1).player.bonus,3000)
assert.equal(award.player.bonus,1000)
assert.equal(P.martialAwardPresentation(null).player,null)
assert.deepEqual(P.martialAtlases(17,15),{1:'B001F',2:'B017'})
assert.throws(()=>P.martialMotionFrames('ready',1))
const scene={width:640,height:480,rgba:new Uint8ClampedArray(640*480*4)}
const atlas={width:640,height:160,rgba:new Uint8ClampedArray(640*160*4)}
atlas.rgba.set([32,64,192,255],(80*640+80)*4)
const frame=P.compositeMartialTick(scene,{1:atlas},[[1,360,191,9]])
assert.deepEqual([...frame.slice((191*640+360)*4,(191*640+360)*4+4)],[32,64,192,255])
assert.ok(scene.rgba.every(x=>x===0))

const script=(place,wins,champion,item=false)=>P.martialAwardCues({place,wins,champion,item},'Player')
const pointers=lines=>lines.flatMap(row=>row.parts.map(p=>p.offset))
assert.deepEqual(pointers(script(1,4,1,true)),[0x43,0x9a,0xd1,0x100,0x107,0x118,0x13a])
assert.deepEqual(pointers(script(1,4,1)),[0x43,0x9a,0xd1,0x100,0x118,0x13a])
assert.deepEqual(pointers(script(2,3,17)),[0x43,0x173,3600,0x1b2,0x1de])
assert.deepEqual(pointers(script(null,1,17)),[0x43,0x173,3600,0x21b])
assert.deepEqual(pointers(script(null,0,17)),[0x43,0x173,3600,0x24c,0x2a5])
assert.equal(script(2,3,17)[1].parts[0].args[0],require('./martial-names.json')[17])
