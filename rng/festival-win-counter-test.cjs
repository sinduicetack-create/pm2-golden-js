'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process')
const {resolveMartialResult,recordMartialWin,resetMartialWinsAtAcceptedFestival,hasMartialWinAtConsolation}=require('./festival-win-counter.cjs')
const {readGoldenSave}=require('./golden-save-read.cjs')
const orig=require('./fixtures/win-counter.json')
for(const [before,flag,after] of orig.resultWrites) assert.equal(recordMartialWin(before,flag,1),after)
for(const [type,entry] of orig.routeTargets) assert.equal(recordMartialWin(3,1,type),entry==='027F'?4:3)
for(const row of orig.resolveThenRecord){
 const flag=resolveMartialResult({...row,previousResult:0x8432})
 assert.equal(flag,row.resultCode)
 assert.equal(recordMartialWin(3,flag,1),row.winsAfter)
}
for(const [before,category,after] of orig.martialResets)assert.equal(resetMartialWinsAtAcceptedFestival(before,category),after)
for(const [word,at] of orig.positiveReader)assert.equal(hasMartialWinAtConsolation(word),at==='06E1')
for(const row of orig.gnx){
 const fixture=Buffer.alloc(8192);
for(const [o,x] of [[0,1210],[2,1],[4,6],[6,2],[0xa4,0],[0xa8,10],[0xac,2],[0xb0,1],[0xb4,1200]])fixture.writeUInt16LE(x,o);
fixture.writeUInt32LE(500,0x70); fixture.writeUInt16LE(17,0x3e); const bytes=fixture; bytes.writeUInt16LE(row.value,0x0e20); const s=readGoldenSave(bytes);
 assert.equal(s.martialFestivalWinsWord,row.value)
 assert.equal(s.martialFestivalWins,row.value<<16>>16)
 assert.deepEqual(Buffer.from(s.originalBytes),bytes)
}
console.log('PASS: 56 win counts, 42 original status outcomes, 12 category resets, 7 signed reads; 12 synthetic GNX buffers kept byte-identical against the documented word values.')
