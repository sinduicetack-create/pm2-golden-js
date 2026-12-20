'use strict';
const a=require('node:assert/strict'),{northOpponent:o,northEncounter:f}=require('./north-encounters.cjs');
const cases=[[4,50,56,9,9],[4,117,79,9,9],[4,118,79,0,0],[4,20,36,7,4],[4,139,55,7,4],
 [4,4,0,0,1],[4,128,17,0,1],[4,132,17,0,0],[5,7,70,0,1],[5,41,95,0,1],[5,81,55,0,1],
 [5,155,95,0,1],[5,156,95,0,0],[6,16,87,0,0]];
for(const [area,x,y,n,id] of cases){
 let calls=0;
 a.equal(o(area,x,y,m=>{calls++;a.equal(m,n);return n===7?3:n}),id);
 a.equal(calls,Number(n>0));
}
const args={area:4,x:101,y:73,phase:1,signal:75};
a.deepEqual(f(args,n=>n===2?1:9),{id:9,code:0x90});
for(const extras of [{signal:1},{signal:2},{signal:3},{signal:4},{blocked:true},{phase:3},{phase:4}])
 a.equal(f({...args,...extras},()=>a.fail('draw forbidden')),null);
console.log('Northern native regions, boundary and decision rules passed.');
