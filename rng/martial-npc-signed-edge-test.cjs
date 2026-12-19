'use strict'
const assert=require('node:assert/strict')
const fixture=require('./martial-npc-signed-edge-oracle.json')
const {simulateNpcBout}=require('./martial-npc-battle.cjs')
for(const {input,output} of fixture){
 const a=simulateNpcBout(input)
 const {result,seed,drawCount,final}=a
 assert.deepEqual({result,seed,drawCount,final},output,JSON.stringify(input))
}
console.log('PASS: '+fixture.length+' signed-width isolated NPC cases.')
