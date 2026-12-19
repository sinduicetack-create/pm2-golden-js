'use strict';
const fs=require('node:fs'), path=require('node:path'), {spawnSync}=require('node:child_process');
const files=fs.readdirSync(__dirname).filter(n=>n.endsWith('-test.cjs')).sort();
const fail=[];
for(const file of files){
 const result=spawnSync(process.execPath,[path.join(__dirname,file)],{cwd:__dirname,encoding:'utf8',timeout:120000});
 if(result.status===0){console.log('PASS '+file);}
 else {fail.push(file);console.error('FAIL '+file+'\n'+(result.error??'')+'\n'+(result.stdout??'')+(result.stderr??''));}
}
console.log(`Summary: ${files.length-fail.length}/${files.length} passed. Offline archived checks, not new original-window launches.`);
if(fail.length||!files.length)process.exitCode=1;
