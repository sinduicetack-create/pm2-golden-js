'use strict'
const {spawnSync}=require('node:child_process')
const {existsSync}=require('node:fs')
const path=require('node:path')
const args=process.argv.slice(2),iso=args.find(arg=>!arg.startsWith('--'))
if(!iso||!existsSync(iso)||args.some(arg=>arg.startsWith('--')&&!['--visible','--mobile'].includes(arg))
 ||args.includes('--visible')&&args.includes('--mobile')){
 console.error('Usage: node webtest/check-daily-regression.cjs <Golden ISO> [--visible | --mobile]')
 process.exit(2)
}
const full=path.resolve(iso),mode=args.includes('--visible')?'--visible':args.includes('--mobile')?'--mobile':null
const suites=[
 ['daily-campaign',true],['health-campaign',true],['care-campaign',false],
 ['work-conditions',false],['course-campaign',true],['surveillance',true],
 ['restaurant',false],['market-effects',false],['allowance-outing',false],['rest-outing',false],['vacation-campaign',false],['home-items',false],['coastal-charm-campaign',false],['month-priority-campaign',false]
]
let passed=0
for(const [name,needsISO] of suites){
 console.log('\n== '+name+' ==')
 const r=spawnSync(process.execPath,[path.join(__dirname,'check-'+name+'.cjs'),
  ...(needsISO?[full]:[]),...(mode?[mode]:[])],{stdio:'inherit',timeout:120000})
 if(r.status!==0){
  console.error(r.error?.message||('Suite failed: '+name+' ('+String(r.status??r.signal)+')'))
  process.exit(r.status||1)
 }
 passed++
}
console.log('\n'+passed+'/'+suites.length+' daily Edge scenarios passed.')
