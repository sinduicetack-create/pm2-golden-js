"""Compare uninterrupted native bouts to JS. Keep item choice and presentation controlled."""
import importlib
import json
import os
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
study = root.parent / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study))
os.chdir(study)
native = importlib.import_module('calendar-oracle')
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_AX, UC_X86_REG_SP, UC_X86_REG_CS, UC_X86_REG_DS, UC_X86_REG_SS
from struct import unpack
from random import Random
r=Random(197)
battle=native.Oracle(51)
variance=native.Oracle(13)
def draw(n):
 v=r.randint(1,n)
 rolls.append([n,v])
 return v
def vary(vm,a,size,_):
 vm.reg_write(UC_X86_REG_AX,draw(span+1)-1)
 vm.reg_write(UC_X86_REG_IP,0xe30)
variance.u.hook_add(UC_HOOK_CODE,vary,begin=native.CODE+0xe2b,end=native.CODE+0xe2b)
def snapshot():
 return [battle.get(o) for o in (0x7db7,0x7db9,0x7dbb,0x9cab,0x9cd5,0x9ca7,0x9c93,0x9c97)]
def control(vm,a,size,_):
 global span
 ip=a-native.CODE
 if ip==0x2095:
  battle.set(0x9c99,1 if actions[-1]==2 else 2)
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  vm.reg_write(UC_X86_REG_IP,ip+3)
  return
 if ip in (0x170b,0x170d):
  frames.append([actions[-1],list(rolls),snapshot()]);rolls.clear()
  if ip==0x170d:return battle.stop(vm,a,size,None)
 if ip in (0x16aa,0x16d0):
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  vm.reg_write(UC_X86_REG_IP,ip+3)
 if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
 arg,pct=unpack('<HH',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),4))
 if ip==0x173f:
  action=plan[len(actions)%len(plan)]
  if action==1 and battle.get(0x7db9)<10:action=0
  actions.append(action);battle.set(0x789d,min(2,action))
 elif ip in (0x2392,0x23b4,0x23e2):
  span=arg*2*pct//100
  variance.call(0xe0c,arg,pct)
  battle.set(0x7861,variance.get(0x7861))
 elif ip in (0x1afb,0x1d49,0x1d26,0x1fb8,0x1feb,0x1835,0x2179):battle.set(0x7c93,draw(arg))
 elif ip==0x20ca:battle.set(0x7861,19+draw(41))
 elif ip==0x1825:battle.set(0x7861,0) # zero MP
 vm.reg_write(UC_X86_REG_IP,ip+5)
battle.u.hook_add(UC_HOOK_CODE,control)
# Verified event-1 profile writes, independent from the random fixture setup.
for off,value in [(0x9cb3,1),(0x9cc1,50),(0x9cc3,35),(0x9cc7,28),(0x9cc9,20),
 (0x9ccf,0),(0x9cd1,0),(0x9cd7,70),(0x9cd9,0),(0x9cad,0)]:
 battle.set(off,value)

rows=[]
for i in range(96):
 hp=r.choice([30,100,260]);skill=r.choice([25,35,70,120]);power=r.choice([25,85,200])
 defense=r.choice([0,15,55]);will=r.choice([10,60,200])
 foeAtk=r.choice([40,51,65]);foeWard=r.choice([10,13,15]);foeHP=r.choice([60,90,120])
 plans=[[0],[1,0],[2,0],[0,3],[0,1,2,3]]
 plan=plans[i%len(plans)]
 if i==0:hp,skill,power,defense,will=260,0,10,100,300
 if i==1:hp,skill,power,defense,will=30,0,10,0,0
 rolls=[];actions=[];frames=[]
 for offset,value in [(0x7db3,320),(0x9c97,0),(0x9cc5,foeAtk),(0x9cd3,foeWard),(0x7db7,hp),
   (0x7db9,30),(0x7dbb,will),(0x7d3f,skill),(0x7d41,power),(0x7d43,defense),(0x7d45,skill),
   (0x7d47,power),(0x9ca1,3),(0x9cab,foeHP),(0x9cad,0),(0x9cd5,30),(0x9c93,0),(0x9ca7,0),(0x8a8d,0)]:
  battle.set(offset,value)
 battle.stopped=False
 for reg,v in [(UC_X86_REG_CS,native.CODE>>4),(UC_X86_REG_DS,native.DATA>>4),
               (UC_X86_REG_SS,native.STACK>>4),(UC_X86_REG_SP,0xf000)]:
  battle.u.reg_write(reg,v)
 from struct import pack
 battle.u.mem_write(native.STACK+0xf000,pack('<HH',native.RET,native.CODE>>4))
 battle.u.emu_start(native.CODE+0x169e,native.CODE+native.RET+1,count=60000)
 assert battle.stopped and actions and len(frames)==len(actions), [i,actions,frames]
 rows.append([[hp,skill,power,defense,will,foeAtk,foeWard,foeHP],frames])
script='''
const {event1Trial, event1Turn}=require('./rng/secondary-settlement.cjs');
const a=require('node:assert/strict'),rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
let turns=0;const end=[0,0,0,0,0];
for(const [args,frames] of rows){
 const [hp,skill,power,pDef,resolve,foeAtk,foeWard,foeHP]=args;
 let t=event1Trial({hp,maxHp:320,mp:30,resolve},{pSkill:skill,pAtk:power,pDef,critical:3},skill,power,{combat:[foeAtk,foeWard,foeHP,50]});
 for(const [action,rolls,expected] of frames){
  let i=0;
  t=event1Turn(t,['attack','spell','pill','bomb'][action],n=>{
   const [bound,value]=rolls[i++];a.equal(n,bound);return value;
  });
  const {hero:h,foe:f,status}=t;
  a.deepEqual([h.hp,h.mp,h.resolve,f.hp,f.resolve,t.turn,status,t.lastDamage??0],expected,JSON.stringify({args,action,turn:t.turn}));
  a.equal(i,rolls.length);turns++;
 }
 end[t.status]++;
}
a.equal(end[0],0);
a.ok(end[1]&&end[2]&&end[4]);
console.log(rows.length+' original event-1 bouts, '+turns+' consecutive turns; results '+end.slice(1).join('/')+'.');
'''
subprocess.run(['node','-e',script],cwd=root,input=json.dumps(rows),text=True,check=True)
