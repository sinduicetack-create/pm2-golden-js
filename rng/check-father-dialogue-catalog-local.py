# Parental talk (segment 18): run game code, replacing presentation calls
# and the one decision draw with deterministic stubs. Never access live saves.
import importlib, json, os, subprocess, sys, struct
from pathlib import Path
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from ne import b,seg
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
k=int(sys.argv[1]) if len(sys.argv)>1 else 18
assert k in (18,19)
base=seg[k][0]
dispatch={i-1:(m,n) for i,t,f,m,n in reloc(k) if b[base+i-1]==0x9a and not(f==0 and m==18)}
vm=a.Oracle(k)
cash=a.Oracle(119)
def hook(u,addr,size,_):
 ip=addr-a.CODE
 if ip==(0x3573 if k==18 else 0x361f):
  sp=u.reg_read(UC_X86_REG_SP); voices.append(struct.unpack("<H",u.mem_read(a.STACK+sp+4,2))[0])
 if ip not in dispatch:return
 call=dispatch[ip]; sp=u.reg_read(UC_X86_REG_SP)
 p=lambda j:struct.unpack('<H',u.mem_read(a.STACK+sp+2*j,2))[0]
 if call==(13,0xdb2):
  draws.append(p(0));vm.set(0x7c93,roll)
 elif call==(10,0x2604) and p(2)==(a.CODE>>4):
  lines.append(p(1))
 elif call==(119,0xff0):
  for off in [0x7d59,0x7d5b]:cash.set(off,vm.get(off))
  cash.call(0xff0,p(0))
  for off in [0x7d59,0x7d5b]:vm.set(off,cash.get(off))
 u.reg_write(UC_X86_REG_IP,ip+5)
vm.u.hook_add(UC_HOOK_CODE,hook)
def run():
 for off,val in [(0x7ce9,1211),(0x7ceb,1),(0x7cef,2),(0x8ae1,1211),(0x8adf,1),(0x8b49,2 if repeat else 1),
   (0x7dd5,0),(0x7dd7,0),(0x7875,mode),(0x7877,topic),(0x8a65,rel),(0x8a67,butler),(0x8a69,third),
   (0x8a6b,fourth),(0x7d2f,moral),(0x7d33,sense),(0x7d35,stress),(0x7d91,age),(0x7d59,gold),(0x7d5b,0),
   (0x892b,0),(0x892d,0),(0x892f,0),(0x8931,0),(0x49a,0)]:
  vm.set(off,val)
 for off,val in extra.items():vm.set(off,val)
 vm.call(0)


age=14 if k==18 else 15; gold=500; repeat=1; mode=0
rel=butler=third=fourth=sense=moral=stress=0
def probe(t,r,rating=0,field=None,value=0):
 global topic,roll,extra,lines,draws,voices
 topic=t;roll=r
 extra={v:50 if i==rating else 0 for i,v in enumerate([0x7d37,0x7d39,0x7d3b,0x7d3d])}
 for v in [0x7d8d,0x7da1,0x7da9,0x7dab,0x8a5f,0x8a61]:extra[v]=0
 if field is not None:extra[field]=value
 lines=[];draws=[];voices=[];run()
 assert vm.get(0x8a65)==extra.get(0x8a65,0)
 assert len(lines)==len(voices) and len(lines)<=1,(t,r,lines,voices)
 return [lines[0],voices[0]] if lines else None
recent=[]
for r,off,values in [(1,0x8a65,[0,20,50,80]),(2,0x8a67,[0,20,50,80]),(3,0x8a69,[0,20,50,80]),(4,0x8a6b,[0,1,10,50]),(5,0x7d2f,[0,30,80,200]),(6,0x7d33,[0,30,80,200]),(7,0x7d35,[0,30,60,100])]:
 recent.append([probe(0,r,field=off,value=x) for x in values])
study=[]
for i in range(4):
 row=[]
 for r in range(1,4):
  off=0x7d3f+2*(i*3+r-1)
  levels=[probe(1,r,rating=i,field=off,value=v) for v in [0,30,60,90]]
  for v,level in [(29,0),(59,1),(89,2),(100,3)]:
   assert probe(1,r,rating=i,field=off,value=v)==levels[level],(i,r,v,levels)
  row.append(levels)
 study.append(row)
other=[]
for r,off,values in [
 (1,None,[0]),(2,0x7d8d,list(range(4))),(3,None,[0]),(4,0x7da1,list(range(12))),
 (5,0x7da9,[0,15000,16300,17000]),(6,0x7dab,[0,4500,5200]),(7,None,[0]),
 (8,0x8a5f,list(range(4))),(9,0x8a61,list(range(4))),
 (10,0x8a65,[0,30,60,90]),(11,0x8a67,[0,50,80]),(12,0x8a69,[0,30,80]),(13,0x8a6b,[0,1,10,50])]:
 rows=[probe(2,r,field=off,value=x) for x in values]
 if r==8:
  for v in [1,2,3]:
   extra[0x8a5f]=v;extra[0x7d2b]=120
   lines=[];draws=[];voices=[];run()
   assert len(lines)==len(voices)==1
   rows.append([lines[0],voices[0]])
 other.append(rows)
for rel in [0,1,2,50,100]:
 for repeat in [0,1]:
  mode=2;topic=0;extra={};draws=[];lines=[];voices=[];run()
  assert vm.get(0x8a65)==(rel if repeat else max(0,rel-2))
  assert vm.get(0x7d35)==0 and vm.get(0x8931)==1 and not draws
  assert len(lines)==len(voices)==1 and voices[0]==0x8b
  reprimand=[lines[0],voices[0]]
snapshot=dict(recent=recent,study=study,other=other,reprimand=reprimand)
saved=json.loads((root/'rng/father-dialogue-catalog.json').read_text(encoding='utf8'))
assert saved[str(k)]==snapshot
assert b[base+(0x3569 if k==18 else 0x3615):][:10]==bytes.fromhex('54 25 30 33 64 2e 77 61 76 00')
if k==19:
 assert b[base+0x363d:base+0x3641]==bytes.fromhex('81 c6 91 00')
print(f'Original segment {k}: dialogue and semantic cues match; study thresholds and reprimand are consistent.')
