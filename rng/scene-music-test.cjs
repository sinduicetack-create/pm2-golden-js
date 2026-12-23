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
const {activitySceneTrack}=require('./scene-music.cjs')
for(const [key,track] of [['farm','G12'],['church','G12'],['housework','G12'],['science','G13'],['dance','G13'],
 ['free','G20'],['surveillance','G20'],['vacation-mountain','G19'],['vacation-coast','G18'],['unknown',null]]){
 assert.equal(activitySceneTrack(key),track)
}
assert.equal(activitySceneTrack({kind:'vacation-coast',stage:'coastal-charm'}),'G27')
assert.equal(activitySceneTrack({kind:'vacation-coast',paid:false}),null)
assert.equal(activitySceneTrack({kind:'farm',preview:true}),null)
assert.equal(sceneTrack(start,{activity:{kind:'farm'}}),'G12')
assert.equal(sceneTrack(start,{activity:{kind:'science'}}),'G13')
assert.equal(sceneTrack(start,{activity:{kind:'science',preview:true}}),'G07')
assert.equal(sceneTrack(start,{activity:{kind:'vacation-coast',paid:false}}),'G07')
for(const [phase,track] of [['shop-sell','G10'],['shop-sale-offer','G10'],['shop-sale-result','G10'],['jester-home','G28'],['expedition','G14'],['expedition-secondary','G15'],
 ['expedition-combat','G17'],['daily-duel','G23'],['duel-result',null]]){
 assert.equal(sceneTrack({...start,phase}),track)
}
assert.equal(sceneTrack({phase:'expedition'},{expeditionCue:'ordinary-encounter'}),'G16')
assert.equal(sceneTrack({phase:'expedition'},{expeditionCue:'dragon-audience'}),'G29')
assert.equal(sceneTrack({phase:'expedition-combat'},{expeditionCue:'ordinary-encounter'}),'G17')
assert.equal(sceneTrack({phase:'daily-event',log:[{dailyEvent:{id:21}}]}),'G29')
assert.equal(sceneTrack({phase:'post',awards:[{place:1}]}),'G26')
const result={phase:'festival-contest-result',festivalResult:{kind:'art'}}
assert.equal(sceneTrack(result,{festivalMode:'contest'}),'G21')
assert.equal(sceneTrack(result,{festivalMode:'interlude'}),null)
assert.equal(sceneTrack(result,{festivalMode:'awards'}),'G26')
for(const code of [38,74]){
 const ending={...start,phase:'ending',ending:{code,variant:1}}
 assert.equal(sceneTrack(ending),code===74?'G02':'G30')
 assert.equal(sceneTrack(ending,{endingStage:'assessment'}),null)
 assert.equal(sceneTrack(ending,{endingStage:'epilogue'}),'G31')
}
assert.equal(sceneTrack({phase:'jester-home'},{jesterStage:'entrance'}),null)
