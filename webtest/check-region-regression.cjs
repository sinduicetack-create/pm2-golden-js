'use strict';
const {spawnSync}=require('node:child_process');
const {existsSync}=require('node:fs');
const {resolve}=require('node:path');
const args=process.argv.slice(2),iso=args.find(arg=>!arg.startsWith('--'));
const visible=args.includes('--visible'),mobile=args.includes('--mobile');
if(!iso||!existsSync(iso)||visible===mobile)throw Error('Pass the local Golden ISO and exactly one of --visible or --mobile');
const size=visible?'--visible':'--mobile';
const matrix=[
 ['all four regions: schedule, encounter and return','check-expedition-campaign.cjs'],
 ['all four regions: consumables and timer pickups','check-expedition-campaign.cjs','--pickup-items'],
 ['all four regions: passive carry effects','check-expedition-campaign.cjs','--carry'],
 ['all four regions: natural timer expiration','check-expedition-campaign.cjs','--clock-return'],
 ['East fixed tree and encounter checkpoint','check-east-tree.cjs'],
 ['East two legacy special opponents','check-east-special.cjs'],
 ['East five other special opponents','check-east-special-batch.cjs'],
 ['West type-2000 loot vs shop weapon','check-east-special-batch.cjs','--gear'],
 ['South legacy special families','check-south-special.cjs'],
 ['South fish and snake','check-south-special.cjs','--fish'],
 ['South mermaid and giant','check-south-special.cjs','--final'],
 ['West fixed encounters, crystal, spring and elder','check-west-fixed-batch.cjs'],
 ['North ordinary talk, bypass and fight','check-north-encounter.cjs'],
 ['North event 55 and South swim pixels','check-north-swim-presentation.cjs']
];
const pattern=args.find(arg=>arg.startsWith('--only='))?.slice(7);
const cases=matrix.filter(([label])=>!pattern||label.toLowerCase().includes(pattern.toLowerCase()));
if(!cases.length)throw Error('No regional case matches '+pattern);
for(const [label,script,...flags] of cases){
 console.log('=== '+size+' '+label+' ===');
 const r=spawnSync(process.execPath,[resolve(__dirname,script),resolve(iso),size,...flags],{stdio:'inherit'});
 if(r.error)throw r.error;
 if(r.status!==0){console.error('Regional suite stopped at '+label);process.exit(r.status??1);}
}
console.log(cases.length+'/'+cases.length+' regional scenarios passed at '+size);
