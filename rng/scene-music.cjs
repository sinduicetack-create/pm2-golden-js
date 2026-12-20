'use strict'
const {dateInfo}=require('./calendar.cjs')
const {healthStatus}=require('./health.cjs')
// Original normal home dispatchers at NE 6:01BB and 12:006C.
const homeTracks=Object.freeze(['','G04','G05','G06','G07'])
function homeTrack(date){return homeTracks[dateInfo(date).season]||null}
const festivalStageTrack=Object.freeze({art:'G21',dance:'G24',cooking:'G25'})
const townPhases=new Set(['town','hospital','hospital-result','arms','clothes','market','market-offer','shop-sell','shop-sale-offer','shop-sale-result','restaurant','restaurant-offer','restaurant-result','mystery','mystery-upper','mystery-lower'])
function sceneTrack(state){
 if(state?.phase==='daily-event'&&state.log.at(-1)?.dailyEvent?.id===21)return 'G29'
 if(state?.phase==='daily-duel')return 'G23'
 if(state?.phase==='ending'&&state.ending&&require('./career-ending.cjs').careerPresentationCode(state)===74)return 'G02'
 // NE 23:09F2, 25:064B, 26:09E1 -> 12:1CCA. Scoring is synchronous here.
 if(state?.phase==='festival-contest-result'&&['art','cooking','dance'].includes(state.festivalResult?.kind))return 'G26'
 if(['choice','festival-lobby'].includes(state?.phase))return 'G06'
 const stage=state?.phase==='festival-dance-ready'?'dance':state?.phase?.slice(9)
 if(state?.phase?.startsWith('festival-')&&Object.hasOwn(festivalStageTrack,stage))return festivalStageTrack[stage]
 if(state?.phase==='festival-arena')return 'G22'
 if(state?.phase==='battle')return 'G23'
 if(state?.phase==='post')return 'G26'
 if(state?.phase==='church-visit')return 'G11'
 if(state?.phase==='castle'||['castle-guard','castle-officer','castle-officer-result'].includes(state?.phase))return 'G09'
 if(townPhases.has(state?.phase))return 'G10'
 if(state?.phase==='plan'&&!(state.age===18&&state.monthClosed))return (state.healthRules?healthStatus(state).severeSick:(state.preparedBodyBurdenWord??0)>=90)?'G08':homeTrack(state.date)
 return null
}
module.exports={homeTrack,sceneTrack,festivalStageTrack}
