'use strict'
const assert=require('node:assert/strict')
const settings=require('../webtest/display-settings.cjs')

const store=settings.memoryStorage()
assert.equal(settings.readScaling(store),'pixel')
assert.equal(settings.writeScaling('smooth',store),'smooth')
assert.equal(settings.readScaling(store),'smooth')
assert.equal(store.getItem(settings.KEYS.scaling),'smooth')
assert.equal(settings.writeScaling('pixel',store),'pixel')
assert.equal(settings.readScaling(store),'pixel')
assert.equal(settings.writeScaling('nope',store),'pixel')

assert.equal(settings.readHdEnabled(store),false)
assert.equal(settings.writeHdEnabled(true,store),true)
assert.equal(settings.readHdEnabled(store),true)
assert.equal(settings.writeHdEnabled(false,store),false)

assert.equal(settings.writeHdBaseUrl('https://cdn.example/pack/',store),'https://cdn.example/pack')
assert.equal(settings.readHdBaseUrl(store),'https://cdn.example/pack')
assert.equal(settings.writeHdBaseUrl('http://insecure.example',store),'')
assert.equal(settings.readHdBaseUrl(store),'')
assert.equal(settings.normalizeBaseUrl('not a url'),'')

assert.equal(settings.writeVolume('bgm',0.25,store),0.25)
assert.equal(settings.readVolume('bgm',store),0.25)
assert.equal(settings.writeVolume('voice',2,store),1)
assert.equal(settings.writeMuted(true,store),true)
assert.equal(settings.readMuted(store),true)

const ctx={imageSmoothingEnabled:true,imageSmoothingQuality:'low'}
settings.applyCanvasScaling(ctx,'pixel')
assert.equal(ctx.imageSmoothingEnabled,false)
settings.applyCanvasScaling(ctx,'smooth')
assert.equal(ctx.imageSmoothingEnabled,true)
assert.equal(ctx.imageSmoothingQuality,'high')

const persisted=settings.memoryStorage({[settings.KEYS.scaling]:'smooth'})
assert.equal(settings.readScaling(persisted),'smooth')

console.log('Display scaling and HD preference persistence passed')
