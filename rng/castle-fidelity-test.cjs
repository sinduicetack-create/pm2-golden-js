'use strict'
const test=require('node:test')
const A=require('node:assert/strict')
const {castleOriginalVisitors,castleOriginalMenu,castleOriginalAudience,castleOriginalCues,castleOriginalSegments}=require('./castle-fidelity.cjs')
const personStat={knight:8,general:5,minister:10,bishop:10,favorite:10,queen:10,king:10}
test('Original castle menu and audience stat roles match native jump table',()=>{
 A.deepEqual(castleOriginalMenu({month:1,day:31},2),['guard','knight','general','minister','bishop','favorite','queen','king','jester','officer'])
 A.deepEqual(castleOriginalMenu({month:1,day:31},3),['guard','knight','general','minister','bishop','favorite','queen','king','officer'])
 A.equal(castleOriginalMenu({month:1,day:30},2).at(-1),'jester')
 A.equal(castleOriginalMenu({month:2,day:1},2).at(-1),'jester')
 for(const [p,{manners,cap}] of Object.entries(castleOriginalVisitors)){
  A.deepEqual(castleOriginalAudience(p,manners-1,999,0),{result:'refused',gain:0})
  A.deepEqual(castleOriginalAudience(p,manners,999,cap),{result:'full',gain:0})
  A.deepEqual(castleOriginalAudience(p,manners,personStat[p]-1,0),{result:'talked',gain:0})
  A.deepEqual(castleOriginalAudience(p,manners,personStat[p],cap-1),{result:'talked',gain:1})
 }
 A.equal(castleOriginalAudience('knight',30,80,0).gain,10)
 A.equal(castleOriginalAudience('king',95,800,0).gain,80)
 A.equal(castleOriginalAudience('jester',0,39,999).result,'refused')
 A.equal(castleOriginalAudience('jester',0,40,999).socialCost,15)
})
test('Original castle dialogue selects local signed segments and exact source cues without inferred audio',()=>{
 const s={phase:'castle-guard',daughter:'長女',parent:'老爸'}
 const cue=(person,man,stat,rel)=>castleOriginalCues({...s,castleVisit:{person,...castleOriginalAudience(person,man,stat,rel)}})
 A.deepEqual(cue('guard',10,35,0).at(-1),{segment:16,text:0x82c,args:['7']})
 A.deepEqual(cue('king',95,100,0).find(r=>r.text===0x1efd)?.args,['老爸'])
 A.deepEqual(cue('jester',0,40,0).at(-1),{segment:16,text:0x234a,args:[]})
 A.deepEqual(cue('jester',0,40,15).at(-1),{segment:16,text:0x2337,args:['15']})
 A.deepEqual(cue('jester',0,40,16).at(-1),{segment:16,text:0x2322,args:[]})
 A.equal(castleOriginalCues({...s,phase:'castle-officer',officerVisits:1}).length,13)
 A.equal(castleOriginalCues({...s,phase:'castle-officer',officerVisits:2}).length,4)
 A.equal(castleOriginalCues({...s,phase:'castle-officer-result',officerVisits:2,officerReply:true})[0].text,0x82c)
 A.equal(castleOriginalCues({...s,phase:'castle-officer-result',officerVisits:1,officerReply:false})[0].text,0x310)
 A.deepEqual([1,2,3].map(jesterHomeVisits=>castleOriginalCues({...s,phase:'jester-home',jesterHomeVisits}).length),[14,12,8])
 for(const i of [16,63,77])A.match(castleOriginalSegments[i][2],/^[a-f0-9]{64}$/)
})
