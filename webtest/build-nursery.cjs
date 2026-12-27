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
const modules=[...names,'journey','standard-start','opening-profile','town','shop-sale','martial-presentation','restaurant','city-service-scenes','allowance-outing','visiting-merchant','father-talk','daily-events','daily-duel','scandal-outcome','health','care','vacation','home-items','cooking-festival','art-festival','dance-festival','work-catalog','ordinary-work-day','activities','monthly-rival-ratings','farm-day','science-day','career-ending','career-ratings','iso-media','physique','job-presentation','scene-music','royal-dance-motion','castle','castle-fidelity','tavern-day','adventure-map','adventure-motion','adventure-clock','adventure-return','forest-events','forest-carry','forest-attack-study','forest-story-study','east-dragons-study','dragon-bounty','south-encounters','north-encounters','west-encounters','secondary-opening','secondary-settlement','south-secondary','secondary-registry','regional-secondary-pools']
modules.push('north-swim-presentation')
modules.push('ending-opening-media','final-review','ending-resolver','event-dispatcher','wardrobe','career-anchor','stat-guide','expedition-camp','orig-dialogues','orig-portraits','activity-animator')
const units=modules.map(n=>JSON.stringify('./'+n+'.cjs')+':function(module,exports,require){\n'+readFileSync(path.join(__dirname,'../rng',n+'.cjs'),'utf8')+'\n}')
for(const n of ['startup-zodiac','harvest-fixed-fighters','course-oracle','job-wages-static','wardrobe-catalog','wardrobe-portrait-oracle','martial-names','martial-portraits','father-dialogue-catalog','activity-animation-oracle','activity-variants-oracle','dominant-career-scenes','extended-career-scenes','western-fixed-scenes','f7-career-scenes','castle-dialogue-cues','martial-presentation-golden']){
 const data=JSON.parse(readFileSync(path.join(__dirname,'../rng',n+'.json'),'utf8').replace(/^\uFEFF/,''))
 units.push(JSON.stringify('./'+n+'.json')+':function(module){module.exports='+JSON.stringify(data)+'}')
}
for(const n of ['career-endings-table','marriage-endings-table','special-events-table','wardrobe-expansion','orig-dialogues','orig-portraits','orig-activity-anims']){
 const data=JSON.parse(readFileSync(path.join(__dirname,'../rng/data',n+'.json'),'utf8').replace(/^\uFEFF/,''))
 units.push(JSON.stringify('./data/'+n+'.json')+':function(module){module.exports='+JSON.stringify(data)+'}')
}
const js='(()=>{const mods={'+units.join(',\n')+'},cache={};function req(id){if(!cache[id]){const m=cache[id]={exports:{}};mods[id](m,m.exports,req)}return cache[id].exports}window.Journey=req("./journey.cjs");window.MartialPresentation=req("./martial-presentation.cjs");window.DiscMedia=req("./iso-media.cjs");window.OrigDialogues=req("./orig-dialogues.cjs");window.OrigPortraits=req("./orig-portraits.cjs");window.ActivityAnimator=req("./activity-animator.cjs");window.Expedition={...req("./adventure-motion.cjs"),...req("./adventure-clock.cjs"),...req("./forest-events.cjs"),...req("./forest-story-study.cjs"),regionalDragonOpportunity:req("./east-dragons-study.cjs").regionalDragonOpportunity,...req("./south-encounters.cjs"),...req("./north-encounters.cjs"),...req("./west-encounters.cjs"),...req("./south-secondary.cjs"),...req("./regional-secondary-pools.cjs"),supportsSecondary:req("./secondary-registry.cjs").supportsSecondary,northTerrain:req("./adventure-map.cjs").northTerrain,southTerrain:req("./adventure-map.cjs").southTerrain}})();'
const ui=readFileSync(path.join(__dirname,'journey.js'),'utf8')
const displaySettings=readFileSync(path.join(__dirname,'display-settings.cjs'),'utf8')
const hdPack=readFileSync(path.join(__dirname,'hd-texture-pack.cjs'),'utf8')
const bgmPack=readFileSync(path.join(__dirname,'bgm-pack.cjs'),'utf8')
const outfitDissolve=readFileSync(path.join(__dirname,'outfit-dissolve.cjs'),'utf8')
const classicWindow=readFileSync(path.join(__dirname,'classic-window.js'),'utf8')
const classic640=readFileSync(path.join(__dirname,'pm2-classic-640.js'),'utf8')
const html=readFileSync(path.join(__dirname,'journey-template.html'),'utf8')
const production=html.replace('<!--qa-start-->','')
function bake(doc,extras=''){return doc.replace('<!--bundle-->',()=>'<script>'+[extras,js,displaySettings,hdPack,bgmPack,outfitDissolve,ui,classicWindow,classic640].join('\n').replace(/<\/script/gi,'<\\/script')+'</script>')}
writeFileSync(path.join(__dirname,'Journey.html'),bake(production))
writeFileSync(path.join(__dirname,'Journey-QA.html'),bake(html.replace('<!--qa-start-->',
 ' <button id="new" type="button">舊版預設</button> <button id="lab">測試局</button>'),'globalThis.PM2_QA=true;'))
