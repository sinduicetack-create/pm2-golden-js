'use strict'
const {readFileSync,writeFileSync}=require('fs'),path=require('path')
const names=['calendar-periods','calendar','settlement','step','core','web-nursery','golden-save-read','startup-zodiac','month-weather','wallet','win16-width','butler-ending','martial-full-bracket','martial-npc-battle','martial-battle','martial-tournament','harvest-initialize']
const content=names.map(n=>JSON.stringify('./'+n+'.cjs')+':function(module,exports,require){\n'+readFileSync(path.join(__dirname,'../rng',n+'.cjs'),'utf8')+'\n}').concat(['startup-zodiac','harvest-fixed-fighters'].map(n=>JSON.stringify('./'+n+'.json')+':function(module){module.exports='+readFileSync(path.join(__dirname,'../rng',n+'.json'),'utf8').replace(/^\\uFEFF/,'')+'; }')).join(',\n')
writeFileSync(path.join(__dirname,'nursery-bundle.js'), '(function(){\n"use strict";const mods={'+content+'},cache={};function req(id){if(!cache[id]){if(!mods[id])throw Error(id);cache[id]={exports:{}};mods[id](cache[id],cache[id].exports,req)}return cache[id].exports}globalThis.PM2Core={...req("./web-nursery.cjs"),...req("./golden-save-read.cjs"),...req("./martial-tournament.cjs")};})();\n')


// Standalone artifact: inline only our own scripts and keep fixture images/audio out.
const inline=readFileSync(path.join(__dirname,'martial.html'),'utf8').replace(/^\uFEFF/,'');
const offline=['nursery-bundle.js','martial-ui.js'].reduce((doc,name)=>
 doc.replace('<script src="'+name+'"></script>',()=>'<script>\n'+readFileSync(path.join(__dirname,name),'utf8').replace(/<\/script/ig,'<\\/script')+'\n</script>'),inline);
writeFileSync(path.join(__dirname,'PM2-Martial-Offline.html'),offline);
