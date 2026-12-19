'use strict'
const {dateInfo}=require('./calendar.cjs')
// Original normal home dispatchers at NE 6:01BB and 12:006C.
const homeTracks=Object.freeze(['','G04','G05','G06','G07'])
function homeTrack(date){return homeTracks[dateInfo(date).season]||null}
module.exports={homeTrack}
