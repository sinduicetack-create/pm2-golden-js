'use strict'
const {dateInfo}=require('./calendar.cjs')
const {healthStatus}=require('./health.cjs')
const {courseNames}=require('./activities.cjs')
const {byKey:workByKey}=require('./work-catalog.cjs')
const {careKinds}=require('./care.cjs')
// Original normal home dispatchers at NE 6:01BB and 12:006C.
const homeTracks=Object.freeze(['','G04','G05','G06','G07'])
function homeTrack(date){return homeTracks[dateInfo(date).season]||null}
const festivalStageTrack=Object.freeze({art:'G21',dance:'G24',cooking:'G25'})
const townPhases=new Set(['town','hospital','hospital-result','arms','clothes','market','market-offer','shop-sell','shop-sale-offer','shop-sale-result','restaurant','restaurant-offer','restaurant-result','mystery','mystery-upper','mystery-lower'])
// 15:0732/078B, 118:00A3, 119:0302 and 119:0BB9. Do not infer an
// activity from the current month or from a prior log after it has settled.
function activitySceneTrack(activity){
 const kind=typeof activity==='string'?activity:activity?.kind
 if(activity?.preview||activity?.paid===false)return null
 if(Object.hasOwn(courseNames,kind))return 'G13'
 if(Object.hasOwn(workByKey,kind))return 'G12'
 if(kind==='vacation-mountain')return 'G19'
 if(kind==='vacation-coast')return activity?.stage==='coastal-charm'?'G27':'G18'
 if(kind==='free'||kind==='surveillance'||Object.hasOwn(careKinds,kind))return 'G20'
 return null
}
// Ordinary career illustration is after the native assessor and uses G30.
// Final review/credits are a separate not-yet-rendered G31 scene.
const endingStageTrack=Object.freeze({occupation:'G30',epilogue:'G31'})
function sceneTrack(state,{activity,festivalMode,endingStage,expeditionCue,jesterStage}={}){
 if(activity!==undefined){const track=activitySceneTrack(activity);if(track)return track}
 if(festivalMode==='interlude')return null
 if(festivalMode==='contest'&&state?.festivalResult?.kind)return festivalStageTrack[state.festivalResult.kind]??null
 if(state?.phase==='ending'&&endingStage==='assessment')return null
 if(state?.phase==='ending'&&endingStage==='epilogue')return endingStageTrack.epilogue
 if(state?.phase==='expedition'&&expeditionCue==='ordinary-encounter')return 'G16'
 if(state?.phase==='expedition'&&expeditionCue==='dragon-audience')return 'G29'
 if(state?.phase==='expedition')return 'G14'
 if(state?.phase==='expedition-secondary')return 'G15'
 if(state?.phase==='expedition-combat')return 'G17'
 if(state?.phase==='post'&&state.awards?.length)return 'G26'
 if(state?.phase==='jester-home')return jesterStage==='entrance'?null:'G28'

 if(state?.phase==='daily-event'&&state.log?.at(-1)?.dailyEvent?.id===21)return 'G29'
 if(state?.phase==='daily-duel')return 'G23'
 if(state?.phase==='ending'&&state.ending)return require('./career-ending.cjs').careerPresentationCode(state)===74?'G02':endingStageTrack.occupation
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
module.exports={homeTrack,sceneTrack,festivalStageTrack,activitySceneTrack,endingStageTrack}
