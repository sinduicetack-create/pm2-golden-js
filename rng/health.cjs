'use strict'
const {i16,sub16}=require('./win16-width.cjs')
const clamp=v=>Math.max(0,Math.min(100,v))
// 12:0701–07E9. Minor flags actually control how she replies; severe
// flags are independent and control notices/poses. Code 5 (another form
// of normal) isn't needed by the notice selection below.
function healthStatus(s){
 const stress=i16(s.stress)
 const illness=clamp(sub16(stress,i16(s.stamina)))
 const trouble=clamp(sub16(stress,Math.max(i16(s.moral),i16(s.faith))))
 const sick=illness>=10,bad=trouble>=10,severeSick=illness>=90,severeBad=trouble>=90
 const type=sick&&(!bad||illness>trouble)?3:bad?2:stress===0?4:1
 return {illness,trouble,sick,bad,severeSick,severeBad,type}
}
// Order recovered from 6:04E9–05E1; no extra RNG rolls.
function healthNotice(prior,now){
 if(!prior)return 0
 if(now.severeSick)return prior.severeSick?0:1
 if(now.severeBad&&!prior.severeBad)return 5
 if(prior.type!==3&&now.type===3)return 1
 if(prior.type===3&&[1,4,5].includes(now.type))return 3
 if(prior.type!==2&&now.type===2)return 2
 if(prior.type===2&&now.type!==2)return 4
 return 0
}
const healthNotices=['','女兒生病了。','女兒變壞了。','女兒恢復健康。','女兒變乖了。','女兒加入不良幫派。']
module.exports={healthStatus,healthNotice,healthNotices}
