"""Offline Win16 round oracle. Only presentation, choices and draws are controlled."""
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
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_AX, UC_X86_REG_SP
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
def control(vm,a,size,_):
 global span
 ip=a-native.CODE
 if ip==0x166c:items.append(unpack('<H',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),2))[0])
 if ip==0x156f:battle.set(0x7c93,100)
 if ip in (0x170b,0x14bc):return battle.stop(vm,a,size,None)
 if ip in (0x16aa,0x16d0):
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  vm.reg_write(UC_X86_REG_IP,ip+3)
 if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
 arg,pct=unpack('<HH',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),4))
 if ip==0x173f:battle.set(0x789d,spell)
 elif ip in (0x2392,0x23b4,0x23e2):
  span=arg*2*pct//100
  variance.call(0xe0c,arg,pct)
  battle.set(0x7861,variance.get(0x7861))
 elif ip in (0x1afb,0x1d49,0x1d26,0x1fb8,0x1feb,0x1835):battle.set(0x7c93,draw(arg))
 elif ip==0x1825:battle.set(0x7861,0) # zero MP
 vm.reg_write(UC_X86_REG_IP,ip+5)
battle.u.hook_add(UC_HOOK_CODE,control)
battle.call(0x3fed,7)
rows=[]
for i in range(240):
 spell=i%2
 hp=r.choice([10,120,300])
 skill=r.choice([0,30,120,210])
 power=r.choice([65,80,120,250])
 defense=r.choice([0,30,120,180])
 will=r.choice([0,200])
 turn=r.choice([0,19,58,59])
 foeHP=r.choice([1,50,780])
 foeWill=r.choice([1,999])
 rolls=[]
 for offset,value in [(0x7db7,hp),(0x7db9,20),(0x7dbb,will),(0x7d3f,skill),(0x7d41,power),(0x7d43,defense),(0x7d45,skill),(0x7d47,power),(0x9ca1,3),(0x9cab,foeHP),(0x9cad,0),(0x9cd5,foeWill),(0x9c93,0),(0x9ca7,turn),(0x8a8d,0)]:battle.set(offset,value)
 battle.call(0x169e)
 rows.append([[hp,skill,power,defense,will,turn,foeHP,foeWill,spell],rolls,[battle.get(o) for o in (0x7db7,0x7db9,0x7dbb,0x9cab,0x9cd5,0x9ca7,0x9c93)]])
script="""
const {guardianTrial,runTrialRound}=require('./rng/forest-attack-study.cjs')
const rows=JSON.parse(require('fs').readFileSync(0,'utf8')),assert=require('node:assert/strict')
const counts=[0,0,0,0,0]
for(const [args,rolls,expected] of rows){
 const [hp,skill,power,pDef,resolve,turn,foeHP,foeWill,spell]=args
 const t=guardianTrial({hp,mp:20,resolve},{pSkill:skill,pAtk:power,pDef,critical:3},skill,power)
 t.turn=turn;t.foe.hp=foeHP;t.foe.resolve=foeWill
 let i=0
 const result=runTrialRound(t,spell?'spell':'attack',n=>{
  const [bound,value]=rolls[i++]
  assert.equal(n,bound)
  return value
 })
 const {hero:h,foe:f,status}=result
 assert.deepEqual([h.hp,h.mp,h.resolve,f.hp,f.resolve,result.turn,status],expected,JSON.stringify([args,rolls,result]))
 assert.equal(i,rolls.length)
 counts[status]++
}
assert(counts.every(Boolean))
console.log(rows.length+' guardian rounds matched including draw bounds and counts',counts)
"""
subprocess.run(['node','-e',script],cwd=root,input=json.dumps(rows),text=True,check=True)

for result in (1,2,3,4):
 for bags in (49,50):
  items=[]
  for off,v in [(0x9c93,result),(0x7d31,4),(0x8a67,90),(0x7e85,bags),(0x7e87,50)]:battle.set(off,v)
  battle.call(0x1206)
  assert battle.get(0x7d31)==(7 if result==1 else 4)
  assert battle.get(0x8a67)==(92 if result==2 else 90)
  assert items==([9] if bags<50 and result==1 else [])
print('Eight reward boundaries matched, inventory insertion intercepted')
