'use strict'
const assert=require('node:assert/strict')
const pack=require('../webtest/bgm-pack.cjs')
const settings=require('../webtest/display-settings.cjs')

assert.equal(pack.TRACKS.length,31)
assert.equal(pack.trackFileName('G01'),'G01.mp3')
assert.equal(pack.trackFileName('g31'),'G31.mp3')
assert.equal(pack.trackFileName('G32'),null)
assert.deepEqual(pack.parseTrackFileName('folder/g07.MP3'),{id:'G07',key:'G07.mp3'})
assert.equal(pack.parseTrackFileName('G07.m4a'),null)
assert.equal(pack.parseTrackFileName('notes.mp3'),null)
assert.equal(pack.joinBaseUrl('https://cdn.example/bgm/','G01.mp3'),'https://cdn.example/bgm/G01.mp3')
assert.equal(pack.joinBaseUrl('http://cdn.example/bgm','G01.mp3'),null)
assert.equal(pack.joinBaseUrl('http://localhost:9000/bgm','G01.mp3'),'http://localhost:9000/bgm/G01.mp3')
assert.equal(pack.joinBaseUrl('http://127.0.0.1/bgm','G31.mp3'),'http://127.0.0.1/bgm/G31.mp3')

const store=settings.memoryStorage()
assert.equal(settings.readBgmMode(store),'midi-a-mp3')
assert.equal(settings.writeBgmMode('original-pcm',store),'original-pcm')
assert.equal(settings.readBgmMode(store),'original-pcm')
assert.equal(settings.writeBgmMode('opening-midi',store),'opening-midi')
assert.equal(settings.writeBgmMode('nope',store),'midi-a-mp3')
assert.equal(settings.writeBgmBaseUrl('https://cdn.example/midi-a/',store),'https://cdn.example/midi-a')
assert.equal(settings.readBgmBaseUrl(store),'https://cdn.example/midi-a')

const mp3=pack.resolveTrack({mode:'midi-a-mp3',track:'G04',mp3Url:'blob:g04',pcmUrl:'blob:pcm04'})
assert.equal(mp3.source,'mp3')
assert.equal(mp3.url,'blob:g04')

const fallback=pack.resolveTrack({mode:'midi-a-mp3',track:'G04',mp3Url:null,pcmUrl:'blob:pcm04'})
assert.equal(fallback.source,'pcm')
assert.equal(fallback.url,'blob:pcm04')

const missing=pack.resolveTrack({mode:'midi-a-mp3',track:'G04',mp3Url:null,pcmUrl:null})
assert.equal(missing.source,'none')
assert.equal(missing.url,null)

const pcm=pack.resolveTrack({mode:'original-pcm',track:'G07',mp3Url:'blob:g07',pcmUrl:'blob:pcm07',sceneAUrl:'blob:a'})
assert.equal(pcm.source,'pcm')
assert.equal(pcm.url,'blob:pcm07')

const openingMp3=pack.resolveTrack({mode:'opening-midi',track:'G01',mp3Url:'blob:g01',pcmUrl:'blob:pcm01'})
assert.equal(openingMp3.source,'mp3')
const openingScene=pack.resolveTrack({mode:'opening-midi',track:'G04',mp3Url:'blob:g04',pcmUrl:'blob:pcm04'})
assert.equal(openingScene.source,'pcm')
assert.equal(openingScene.url,'blob:pcm04')

settings.writeScaling('pixel',store)
settings.writeBgmMode('midi-a-mp3',store)
assert.equal(settings.readBgmMode(store),'midi-a-mp3')
assert.equal(settings.readScaling(store),'pixel')

console.log('BGM pack mode, track resolution, and PCM fallback passed')
