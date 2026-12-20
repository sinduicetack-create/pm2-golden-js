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
   (0x892b,0),(0x892d,0),(0x892f,0),(0x8931,0),(0x8ad9,0),(0x49a,0)]:
  vm.set(off,val)
 for off,val in extra.items():vm.set(off,val)
 vm.call(0)



age=14 if k==18 else 15;gold=500;repeat=0;topic=0;roll=1
rel=butler=third=fourth=sense=moral=0

rows=[]
for sick,bad in [(1,0),(0,1),(1,1)]:
 for mode in [0,1,2]:
  for gap in [9,10,29,30,59,60,89,90,100]:
   for rel in [0,1,40,98,100]:
    for repeat in [0,1]:
     stress=70
     extra={0x7dd5:sick,0x7dd7:bad,0x7dbd:gap,0x7dbf:gap}
     lines=[];draws=[];voices=[];run()
     assert not draws and len(lines)>=1 and len(voices)==1
     rows.append([[sick,bad,mode,gap,rel,repeat],[lines[0],voices[0],vm.get(0x8a65),vm.get(0x7d35),vm.get(0x7d59),vm.get(0x8ad9)]])
js="const a=require('assert/strict'),m=require('./rng/father-talk.cjs'),[age,rows]=JSON.parse(require('fs').readFileSync(0,'utf8'));for(const [[sick,bad,mode,gap,familyRelation,repeat],e] of rows){const n=m.abnormalTalk({age,gold:500,stress:70,date:{year:1211,month:1,day:2},familyRelation,fatherTalkDate:repeat?12110102:null},['recent','allowance','reprimand'][mode],{sick:!!sick,bad:!!bad,illness:gap,trouble:gap});a.deepEqual([n.fatherReply.text,n.fatherReply.code,n.familyRelation,n.stress,n.gold,+!!n.parentalAllowanceRebel],e);}"
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([age,rows]),text=True,check=True)
print(f'{len(rows)} abnormal dialogue outcomes match segment {k}.')
