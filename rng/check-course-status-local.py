"""Isolate the ten original course failure overrides and verify the chosen animation branches."""
from pathlib import Path
import importlib,inspect,itertools,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study';sys.path.insert(0,str(study));os.chdir(study)
m=importlib.import_module('job-prefix-oracle')
from rel import b,seg
source=inspect.getsource(m.run).replace(
 "setval(0x7861 if off==0xDB2 else 0x7C93,value)","setval(0x7861,value); setval(0x7c93,value)")
scope=vars(m).copy();exec(source,scope)
run=scope['run']
starts=[0x12c0,0x11ed,0x114d,0x104d,0x114d,0x116c,0x109b,0x1084,0x1094,0x1072]
rows=[]
for segment,start in enumerate(starts,52):
 base=seg[segment][0]
 assert b[base+start:base+start+5]==bytes.fromhex('83 3e d9 7d 00')
 assert b[base+start+28:base+start+30]==bytes.fromhex('1f cb')
 for passed,scandal,roll in itertools.product([0,1],[0,1],[1,19,20,21,100]):
  out=run(segment,start,start+28,[roll-1],{0x9ad9:passed,0x7dd9:scandal})
  rows.append([[passed,scandal,roll],out['after']['9AD9'],len(out['draws'])])
js="""const a=require('node:assert/strict'),C=require('./rng/activities.cjs'),rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [[pass,scandal,roll],expected,calls] of rows){let i=0; a.equal(Number(C.coursePass(!!pass,scandal,(lo,hi)=>{i++;a.deepEqual([lo,hi],[1,100]);return roll})),expected);a.equal(i,calls)}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
print(f'{len(rows)} original course status outcome branches matched.')
