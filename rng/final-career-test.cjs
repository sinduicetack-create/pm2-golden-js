'use strict'
const a=require('node:assert/strict')
const C=require('./career-ending.cjs'),J=require('./journey.cjs')
const scenes=require('./extended-career-scenes.json').scenes
const normal=require('./dominant-career-scenes.json')
const f7=require('./f7-career-scenes.json')
a.equal(f7.dispatch,0xf7);a.equal(f7.returnEvent,0x109)
a.ok(f7.cues.every(cues=>cues.filter(cue=>cue[0]==='caption').length===42))
const {finalCareerRoute,expected}=require('../webtest/final-career-route.cjs')
for(const [name,want] of Object.entries(expected)){
 const {before,state,actions}=finalCareerRoute(name)
 a.equal(state.lab,false)
 a.equal(state.age,18)
 a.equal(actions.at(-1),'adulthood')
 const {code,variant,occupationScore}=state.ending
 a.deepEqual([code,variant,occupationScore],want,name)
 a.equal(state.seed,before.seed)
 a.equal(state.gold,before.gold)
 a.deepEqual(J.load(J.save(state)),state)
 a.deepEqual(J.load(J.save({...state,ending:{code:null}})),state)
}
const zero=J.create('Ending')
for(let code=1;code<=74;code++){
 const row=code<24||code>63?scenes[code]:code>=39?normal[code]:null
 if(row)a.equal(row[2].length,code===74?1:3)
 const result=C.careerDetail(code,zero)
 a.equal(result.code,code)
 a.ok([1,2,3].includes(result.variant))
 if(code!==38)a.ok(Number.isInteger(result.occupationScore))
}
const stats={...zero,ending:{code:40},sin:500,warrior:301,magic:201,moral:100}
a.equal(C.careerPresentationCode(stats),74,'F7 overrides only the presentation')
a.equal(stats.ending.code,40)
a.equal(C.careerPresentationCode({...stats,sin:499}),40)
const combo={ratings:[210,200,10,20],skills:[0,0,0,0,0,0,0,80,80,0,0,0],art:80,moral:0,sin:100,marriagePrimary:0}
a.equal(C.careerGroup(combo).group,2,'vilification precedes artistic route')
a.equal(C.careerGroup({...combo,sin:99}).group,1)
