'use strict'
const assert=require('node:assert/strict'),{homeTrack}=require('./scene-music.cjs')
for(const [month,day,id] of [[1,2,'G07'],[2,29,'G07'],[3,1,'G04'],[5,31,'G04'],[6,1,'G05'],[8,31,'G05'],[9,1,'G06'],[11,30,'G06'],[12,1,'G07']])
 assert.equal(homeTrack({year:1212,month,day}),id)
console.log('Home selects the original seasonal music number, including leap-year edges')

const {sceneTrack}=require('./scene-music.cjs'),J=require('./journey.cjs')
const start=J.create('Test'),town=J.act(start,'town'),church=J.act(town,'church-visit')
assert.equal(sceneTrack(start),'G07')
assert.equal(sceneTrack(town),'G10')
for(const phase of ['hospital','hospital-result'])assert.equal(sceneTrack({...town,phase}),'G10')
assert.equal(sceneTrack(J.act(town,'clothes')),'G10')
assert.equal(sceneTrack(church),'G11')
const donating=J.act(church,'donate')
assert.equal(donating.gold,400)
assert.equal(J.load(J.save(donating)).phase,'church-visit')
assert.equal(sceneTrack(J.act(donating,'back')),'G10')
assert.equal(J.act(town,'donate').gold,400) // Legacy one-click save replays still load.

assert.equal(sceneTrack({...start,preparedBodyBurdenWord:89}), 'G07')
assert.equal(sceneTrack({...start,preparedBodyBurdenWord:90}), 'G08')
assert.equal(sceneTrack({...start,flag90:true}), 'G07')

for(const kind of ['art','cooking','dance']){
 assert.equal(sceneTrack({phase:'festival-contest-result',festivalResult:{kind}}),'G26')
 assert.equal(sceneTrack({phase:'festival-'+kind}),{art:'G21',dance:'G24',cooking:'G25'}[kind])
 if(kind==='dance')assert.equal(sceneTrack({phase:'festival-dance-ready'}),'G24')
}
assert.equal(sceneTrack({phase:'festival-contest-result'}),null)
