'use strict'
const assert=require('node:assert/strict')
const pack=require('../webtest/hd-texture-pack.cjs')

assert.equal(pack.portraitKey(10,'medium',43),'10_medium_43.webp')
assert.equal(pack.portraitKey(15,'medium',47),'15_medium_47.webp')
assert.equal(pack.portraitKey(17,'medium',51),'17_medium_51.webp')
assert.equal(pack.portraitKey(9,'slim',43),'10_slim_43.webp')
assert.equal(pack.portraitKey(18,'heavy',53),'17_heavy_53.webp')
assert.equal(pack.portraitKey(12,'wide',99),'12_medium_43.webp')
assert.deepEqual(pack.candidateKeys(14,'slim',46),['14_slim_46.webp','14_slim_46.png'])

assert.deepEqual(pack.parsePortraitFileName('folder/10_medium_43.webp'),{age:10,bodyForm:'medium',outfitId:43,ext:'webp',key:'10_medium_43.webp'})
assert.equal(pack.parsePortraitFileName('notes.txt'),null)
assert.equal(pack.parsePortraitFileName('10_medium_99.webp'),null)
assert.equal(pack.expectedPortraitCount(),8*3*11)

assert.equal(pack.joinBaseUrl('https://cdn.example/hd/','10_medium_43.webp'),'https://cdn.example/hd/10_medium_43.webp')
assert.equal(pack.joinBaseUrl('http://cdn.example/hd','10_medium_43.webp'),null)
assert.equal(pack.joinBaseUrl('http://localhost:8080/hd','10_medium_43.webp'),'http://localhost:8080/hd/10_medium_43.webp')
assert.equal(pack.joinBaseUrl('http://127.0.0.1/hd','10_medium_43.webp'),'http://127.0.0.1/hd/10_medium_43.webp')
assert.equal(pack.joinBaseUrl('','10_medium_43.webp'),null)

const off=pack.resolvePortrait({enabled:false,age:10,bodyForm:'medium',outfitId:43,localKeys:['10_medium_43.webp'],baseUrl:'https://cdn.example/hd'})
assert.equal(off.source,'original')
assert.equal(off.url,null)

const local=pack.resolvePortrait({enabled:true,age:10,bodyForm:'medium',outfitId:43,localKeys:new Set(['10_medium_43.webp'])})
assert.equal(local.source,'indexeddb')
assert.equal(local.key,'10_medium_43.webp')

const png=pack.resolvePortrait({enabled:true,age:15,bodyForm:'slim',outfitId:47,localKeys:['15_slim_47.png']})
assert.equal(png.source,'indexeddb')
assert.equal(png.key,'15_slim_47.png')

const remote=pack.resolvePortrait({enabled:true,age:17,bodyForm:'medium',outfitId:51,localKeys:[],baseUrl:'https://r2.example/portraits'})
assert.equal(remote.source,'remote')
assert.equal(remote.url,'https://r2.example/portraits/17_medium_51.webp')

const missing=pack.resolvePortrait({enabled:true,age:11,bodyForm:'heavy',outfitId:45,localKeys:[],baseUrl:''})
assert.equal(missing.source,'original')
assert.equal(missing.key,'11_heavy_45.webp')

const settings=require('../webtest/display-settings.cjs')
const compare=settings.memoryStorage()
settings.writeHdEnabled(true,compare)
settings.writeHdBaseUrl('https://cdn.example/hd',compare)
const loaded=['10_medium_43.webp']
settings.writeScaling('pixel',compare)
const native1997=pack.resolvePortrait({
 enabled:settings.hdOverridesActive(compare),
 age:10,bodyForm:'medium',outfitId:43,
 localKeys:loaded,baseUrl:settings.readHdBaseUrl(compare)
})
assert.equal(native1997.source,'original')
assert.deepEqual(loaded,['10_medium_43.webp'])
assert.equal(settings.readHdEnabled(compare),true)
settings.writeScaling('smooth',compare)
const modern2026=pack.resolvePortrait({
 enabled:settings.hdOverridesActive(compare),
 age:10,bodyForm:'medium',outfitId:43,
 localKeys:loaded,baseUrl:settings.readHdBaseUrl(compare)
})
assert.equal(modern2026.source,'indexeddb')
assert.equal(modern2026.key,'10_medium_43.webp')

console.log('HD texture pack key resolution and fallback passed')
