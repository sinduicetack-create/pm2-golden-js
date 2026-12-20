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
   (0x7dd5,0),(0x7dd7,0),(0x7875,mode),(0x7877,0),(0x8a65,rel),(0x8a67,butler),(0x8a69,third),
   (0x8a6b,fourth),(0x7d2f,moral),(0x7d33,sense),(0x7d35,stress),(0x7d91,age),(0x7d59,gold),(0x7d5b,0),
   (0x892b,0),(0x892d,0),(0x892f,0),(0x49a,0)]:
  vm.set(off,val)
 vm.call(0)
mode=0; age=10; gold=500
cases=[]
for roll in range(1,8):
 for value in [0,1,9,10,19,20,29,30,49,50,59,60,79,80,99,100,199,200,999]:
  for repeat in [0,1]:
   rel=butler=third=fourth=sense=moral=stress=value
   lines=[];draws=[];run()
   assert len(lines)==1,(roll,value,lines)
   assert draws==[7]
   assert [vm.get(0x892b),vm.get(0x892d)]==[1,1]
   expected=rel if repeat else min(100,rel+1)
   assert vm.get(0x8a65)==expected
   assert [vm.get(h) for h in [0x7d2f,0x7d33,0x7d35,0x7d59]]==[moral,sense,stress,gold]
   cases.append([roll,value,repeat,lines[0],expected])
js="const a=require('assert/strict'),m=require('./rng/father-talk.cjs'),[k,rows]=JSON.parse(process.argv[1]);for(const [r,v,repeat,text,relation] of rows){const s={age:k===18?14:15,date:{year:1211,month:1,day:2},fatherTalkDate:repeat?12110102:null,familyRelation:v,butler:v,familyWord8a69:v,familyWord8a6b:v,moral:v,sense:v,stress:v};const n=m.recentTalk(s,r);a.deepEqual([n.fatherReply.text,n.familyRelation],[text,relation])}"
subprocess.run(['node','-e',js,json.dumps([k,cases])],cwd=root,check=True)
print(f'{len(cases)} original recent-life branch cases match segment {k}.')
mode=1
for age in range(10,19):
 for stress in [0,1,19,20,21,999]:
  lines=[];draws=[];run()
  assert vm.get(0x7d59)==gold-(age-10)*10-20
  assert vm.get(0x7d35)==max(0,stress-20)
  assert [vm.get(0x892b),vm.get(0x892f)]==[1,1]
print('54 original allowance and positive fatigue boundaries match.')
