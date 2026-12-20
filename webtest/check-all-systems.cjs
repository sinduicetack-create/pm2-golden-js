'use strict';
const {spawnSync}=require('node:child_process'),{existsSync}=require('node:fs'),{resolve}=require('node:path');
const args=process.argv.slice(2),iso=args.find(x=>!x.startsWith('--'));
const width=args.includes('--visible')?'--visible':args.includes('--mobile')?'--mobile':null;
if(!iso||!existsSync(iso)||!width)throw Error('Pass local Golden ISO and --visible (4K) or --mobile (390px touch)');
const matrix=[
 ['opening','check-opening-media.cjs','--quick'],
 ['original ending voice and O008','check-ending-opening-media.cjs'],
 ['adult review and G31','check-final-review.cjs'],
 ['scene music and audio restore','check-scene-bgm.cjs'],
 ['new and v1 save','check-standard-start.cjs'],
 ['daily jobs, classes, shops, condition and travel','check-daily-regression.cjs'],
 ['cross-year compulsory events and duels','check-daily-events.cjs'],
 ['four-region expeditions','check-region-regression.cjs'],
 ['point-to-walk expedition controls','check-adventure-tap.cjs'],
 ['three noncombat festivals','check-three-festival-years.cjs'],
 ['martial tournament and sale','check-life-sale-and-martial.cjs'],
 ['original castle and officer ending','check-castle-fidelity.cjs'],
 ['restaurant and hospital','check-city-service-scenes.cjs'],
 ['five marriage candidates','check-marriage-campaign.cjs'],
 ['career balance, art and sin routes','check-final-careers.cjs']
];
const only=args.find(x=>x.startsWith('--only='))?.slice(7);
const rows=matrix.filter(([label])=>!only||label.includes(only));
if(!rows.length)throw Error('No system test matches');
for(const [label,file,...extra] of rows){
 console.log('=== '+label+' '+width+' ===');
 const r=spawnSync(process.execPath,[resolve(__dirname,file),resolve(iso),width,...extra],{stdio:'inherit'});
 if(r.error)throw r.error;
 if(r.status!==0)process.exit(r.status??1);
}
console.log(rows.length+'/'+rows.length+' game-system suites at '+width);
