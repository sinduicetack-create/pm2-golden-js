'use strict'
const a=require('node:assert/strict'),E=require('./adventure-motion.cjs')
const w={...E.beginExpedition('RPGE'),cameraX:0,cameraY:0,column:8,row:8}
const map=new Uint16Array(200*100),set=(x,y,t)=>map[y*200+x]=t
for(let y=2;y<=23;y++)for(let x=2;x<=25;x++)set(x,y,1)
for(let y=2;y<=12;y++)for(let x=11;x<=12;x++)set(x,y,0)
set(17,10,7)
function walk(path){
 let curr=w,events=0
 for(const dir of path){
  const next=E.expeditionTerrainStep(curr,dir,map)
  if(next.code===7)events++
  curr=next.state
 }
 return [E.expeditionFoot(curr),events]
}
const target={x:15,y:10}
const detour=E.expeditionTapRoute(w,map,target)
a.ok(detour.length>target.x-8)
a.deepEqual(walk(detour),[target,0])
const event={x:17,y:10}
a.deepEqual(walk(E.expeditionTapRoute(w,map,event)),[event,1])
a.deepEqual(walk(E.expeditionTapRoute(w,map,{x:20,y:10})),[{x:20,y:10},0])
a.deepEqual(E.expeditionTapRoute(w,map,E.expeditionFoot(w)),[])
a.equal(E.expeditionTapRoute(w,map,{x:27,y:12}),null)
a.equal(E.expeditionTapTile(w,27.5/28,1.5/24),null)
a.deepEqual(E.expeditionTapTile({...w,cameraX:88,cameraY:56},14.4/28,16.5/24),{x:102,y:72})
a.equal(E.expeditionTapTile(w,1,0.3),null)
for(let y=13;y<=23;y++)for(let x=11;x<=12;x++)set(x,y,0)
a.equal(E.expeditionTapRoute(w,map,target),null)
