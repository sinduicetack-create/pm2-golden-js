'use strict';
const {u16,add16,sub16,clampSigned16}=require('./win16-width.cjs');
const groups=Object.freeze([
 ['7D37','93B1','7D3F','7D41','7D43'],
 ['7D39','93B3','7D45','7D47','7D49'],
 ['7D3B','93B5','7D4B','7D4D','7D4F'],
 ['7D3D','93B7','7D51','7D53','7D55'],
].map(Object.freeze));
function updateCareerRatings(words){
 const x={...words};
 const read=k=>{
  const v=words[k];
  if(!Number.isInteger(v)||v<-32768||v>65535)throw RangeError('invalid career word '+k);
  return v;
 };
 for(const [rating,cache,...stats] of groups){
  const sum=stats.reduce((a,k)=>add16(a,read(k)),0);
  x[rating]=clampSigned16(sub16(add16(sum,read(rating)),read(cache)),0,999);
  x[cache]=u16(sum);
 }
 return x;
}
// Map the currently modeled skill and bonus words through the same signed
// update. This is a projection, not a reconstruction of old monthly caches.
function projectCareerRatings(skills,adjustments){
 if(skills.length!==12||adjustments.length!==4)throw RangeError('invalid career projection')
 const words={}
 groups.forEach(([rating,cache,...statKeys],i)=>{
  words[rating]=u16(adjustments[i]);words[cache]=0
  statKeys.forEach((k,j)=>{words[k]=u16(skills[3*i+j])})
 })
 const updated=updateCareerRatings(words)
 return groups.map(([rating])=>updated[rating])
}
module.exports={groups,updateCareerRatings,projectCareerRatings};
