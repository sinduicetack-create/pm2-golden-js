'use strict'
// A checkpoint is a named, stable point in the day, not a transient write.
// No outcome or RNG is inferred from the expected result.
const keys=['year','month','day','phase']
function compare(expected,actual,fields){
 if(!Array.isArray(expected)||!Array.isArray(actual)||!Array.isArray(fields)||!fields.length||new Set(fields).size!==fields.length)throw Error('invalid trace schema')
 if(!expected.length&&!actual.length)return {status:'incomplete',compared:0,missing:'both'}
 let compared=0
 for(let i=0;i<Math.max(expected.length,actual.length);i++){
  const a=expected[i],b=actual[i]
  const result={compared,index:i,at:a?Object.fromEntries(keys.map(k=>[k,a[k]])):null}
  if(!a||!b)return {...result,status:'incomplete',missing:!a?'original':'JS'}
  for(const k of keys){
   if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k))return {...result,status:'incomplete',missing:k}
   if(!Object.is(a[k],b[k]))return {...result,status:'different',field:k,original:a[k],js:b[k],previous:i?{original:expected[i-1],js:actual[i-1]}:null}
  }
  for(const k of fields){
   if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k))return {...result,status:'incomplete',missing:k}
   if(!Object.is(a[k],b[k]))return {...result,status:'different',field:k,original:a[k],js:b[k],previous:i?{original:expected[i-1],js:actual[i-1]}:null}
  }
  compared++
 }
 return {status:'match',compared}
}
if(require.main===module){
 const fs=require('fs')
 const [expected,actual,...fields]=process.argv.slice(2)
 const result=compare(JSON.parse(fs.readFileSync(expected)),JSON.parse(fs.readFileSync(actual)),fields)
 console.log(JSON.stringify(result,null,2))
 if(result.status!=='match')process.exitCode=1
}
module.exports={compare}
