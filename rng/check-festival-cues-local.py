"""Compare original Golden stage cue references, without exporting media."""
from pathlib import Path
from struct import unpack_from
import json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
from rel import b,seg,reloc
def word(segment,off):
    return unpack_from('<H',b,seg[segment][0]+off)[0]
def call(segment,off,target,entry):
    assert any(i-1==off and (typ,flag,mod,func)==(3,0,target,entry) for i,typ,flag,mod,func in reloc(segment))
    return True
for site,track,path,destination in [(0x08f7,21,0x82,0x051d),(0x0b57,24,0x83,0x052d),(0x0ceb,25,0x84,0x0525)]:
    assert call(27,site,12,0x1cca)
    assert b[seg[27][0]+site-2:seg[27][0]+site]==bytes([0x6a,track])
    assert destination==word(5,0xa2a+2*path)
for segment,stop,start in [(23,0x09b9,0x09f2),(25,0x0632,0x064b),(26,0x09d5,0x09e1)]:
    assert call(segment,stop,12,0x1dbd) and call(segment,start,12,0x1cca)
    assert b[seg[segment][0]+start-2:seg[segment][0]+start]==bytes([0x6a,26])
# Rank resource and X stores in the three original awards boards.
sites={'cooking':(25,[(0x1662,0x166e),(0x1631,0x163d),(0x1600,0x160c)]),
       'art':(23,[(0x1e37,0x1e43),(0x1e68,0x1e74),(0x1e99,0x1ea5)]),
       'dance':(26,[(0x134e,0x135a),(0x137f,0x138b),(0x13b0,0x13bc)])}
matrix={}
for kind,(segment,rows) in sites.items():
    matrix[kind]=[]
    for x,rank in rows:
        assert b[seg[segment][0]+x:seg[segment][0]+x+2]==bytes([0xc7,0x06]),(segment,hex(x))
        assert call(segment,rank+3,10,0x8b)
        matrix[kind].append([word(segment,rank+1),word(segment,x+4)])
script="""const assert=require('node:assert/strict'),M=require('./rng/iso-media.cjs'),S=require('./rng/scene-music.cjs'),R=require('fs').readFileSync(0,'utf8')
assert.deepEqual(M.festivalAwardSpecs,JSON.parse(R))
assert.deepEqual(S.festivalStageTrack,{art:'G21',dance:'G24',cooking:'G25'})
"""
subprocess.run(['node','-e',script],cwd=root,input=json.dumps(matrix),text=True,check=True)
print('Three native admission tracks, three stop/award shifts and nine board IDs/coordinates matched.')
