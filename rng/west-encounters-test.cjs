'use strict';
const a=require('node:assert/strict'),{westOpponent:o,westEncounter:f}=require('./west-encounters.cjs');
for(const [x,y,expected] of [[160,45,9],[166,46,9],[159,45,7],[165,46,7],[120,0,-1],[95,45,-1],[94,45,0],[103,44,0],[201,45,0]]){
 const calls=[];
 a.equal(o(x,y,n=>(calls.push(n),n)),expected===7?9:expected===-1?1:expected);
 a.deepEqual(calls,expected>0?[expected]:[]);
}
const args={x:193,y:36,phase:1,signal:75};
a.deepEqual(f(args,n=>n===2?1:9),{id:9,code:0x90});
for(const extras of [{signal:1},{signal:2},{signal:3},{signal:4},{blocked:true},{phase:3},{phase:4}])
 a.equal(f({...args,...extras},()=>a.fail('draw forbidden')),null);
