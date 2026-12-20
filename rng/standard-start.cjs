'use strict'
// A v1 replay encodes this immutable starting preset as one action. Never
// add flags to a released preset: introduce a different token for new rules.
const standardMarker='standard-v1'
const standardActions=Object.freeze([
 'work-enable','health-enable','care-enable','work-conditions-enable','vacation-enable',
 'wardrobe','season-enable','back','closure-enable','daily-events-enable','daily-priority-enable','daily-visitors-enable',
 'allowance-outing-enable','allowance-market-enable','rest-outing-enable',
 'festival-art-enable','festival-prizes-enable','dance-prize-enable','recipe-enable','egg-enable',
 'marriage-routes-enable','regional-expedition-enable','coastal-charm-enable','west-fixed-events-enable','castle-fidelity-enable','bounty-enable'
])
const originalHistoryLimit=512
const standardHistoryLimit=4096
const originalSaveLimit=500000
const maxSaveBytes=2*1024*1024
const isStandard=history=>Array.isArray(history)&&history[0]===standardMarker
const historyLimit=history=>isStandard(history)?standardHistoryLimit:originalHistoryLimit
module.exports={standardMarker,standardActions,originalHistoryLimit,standardHistoryLimit,originalSaveLimit,maxSaveBytes,isStandard,historyLimit}
