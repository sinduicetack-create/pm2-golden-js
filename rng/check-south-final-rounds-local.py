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
from struct import pack,unpack
from random import Random
r=Random(197)
battle=native.Oracle(51)
variance=native.Oracle(13)
math=native.Oracle(119)
first,length,_=native.seg[1]
math.u.mem_write(0x50000,native.b[first:first+length])
for pos,t,f,m,value in reloc(119):
 if (t,f,m)==(3,0,1) and value in (0x386,0x3bc):
  math.u.mem_write(native.CODE+pos,pack('<HH',value,0x5000))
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
 if ip in (0x170b,0x170d):return battle.stop(vm,a,size,None)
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
 elif ip==0x1825:
  math.call(0xf56,arg,pct);battle.set(0x7861,math.get(0x7861))
 vm.reg_write(UC_X86_REG_IP,ip+5)
battle.u.hook_add(UC_HOOK_CODE,control)
# Verified Dragonhead profile writes, independent from the random fixture setup.
for off,value in [(0x9cb3,13),(0x9cc1,30),(0x9cc3,40),(0x9cc7,60),(0x9cc9,60),
 (0x9ccf,0),(0x9cd1,0),(0x9cd7,100),(0x9cd9,25),(0x9cad,0)]:
 battle.set(off,value)
rows=[]
for i in range(600):
 spell=i%2
 hp=r.choice([10,120,300])
 skill=r.choice([0,30,120,210])
 power=r.choice([65,80,120,250])
 defense=r.choice([0,30,120,180])
 will=r.choice([0,200])
 turn=r.choice([0,18,19])
 event=24+i%2
 foeAtk=r.choice([45,48,50]) if event==24 else r.choice([60,65,70])
 foeWard=r.choice([45,55,60]) if event==24 else r.choice([30,32,35])
 foeSkill=r.choice([30,35,40]) if event==24 else r.choice([40,48,55])
 aSize,arm,magic,magicPower,foeMP,escape,crit=(45,55,0,0,r.choice([1,9,10,20]),100,15) if event==24 else (60,50,0,0,0,90,50)
 free=i%6==1
 foeHP=r.choice([1,50,780])
 foeWill=r.choice([1,999])
 rolls=[]
 for offset,value in [(0x9cb3,event),(0x9cc1,aSize),(0x9cc7,arm),(0x9cc9,arm),(0x9ccf,magic),(0x9cd1,magicPower),(0x9cd7,escape),(0x9cd9,crit),(0x7d49,21),(0x9cc3,foeSkill),(0x9cc5,foeAtk),(0x9cd3,foeWard),(0x7db7,hp),(0x7db9,20),(0x7dbb,will),(0x7d3f,skill),(0x7d41,power),(0x7d43,defense),(0x7d45,skill),(0x7d47,power),(0x9ca1,3),(0x9cab,foeHP),(0x9cad,foeMP),(0x9cd5,foeWill),(0x9c93,0),(0x9ca7,turn),(0x8a8d,int(free))]:battle.set(offset,value)
 battle.call(0x169e)
 rows.append([[hp,skill,power,defense,will,turn,foeHP,foeWill,spell,foeAtk,foeWard,free,foeSkill,event,arm,magic,magicPower,foeMP,escape,crit],rolls,[battle.get(o) for o in (0x7db7,0x7db9,0x7dbb,0x9cab,0x9cad,0x9cd5,0x9ca7,0x9c93)]])
script="""
const {event1Trial,event1Turn}=require('./rng/secondary-settlement.cjs')
const rows=JSON.parse(require('fs').readFileSync(0,'utf8')),assert=require('node:assert/strict')
const counts=[0,0,0,0,0]
for(const [args,rolls,expected] of rows){
 const [hp,skill,power,pDef,resolve,turn,foeHP,foeWill,spell,foeAtk,foeWard,free,foeSkill,event,arm,magic,magicPower,foeMP,escape,crit]=args
 const t=event1Trial({hp,mp:20,resolve},{pSkill:skill,pAtk:power,pDef,pMDef:21,critical:3},skill,power,{opponent:event,combat:[foeAtk,foeWard,foeHP,0],stats:[0,foeSkill,arm,arm,magic,magicPower,30,escape,crit,foeMP]})
 t.turn=turn;t.foe.resolve=foeWill;t.hero.freeMagic=!!free
 let i=0
 const result=event1Turn(t,spell?'spell':'attack',n=>{
  const [bound,value]=rolls[i++]
  assert.equal(n,bound)
  return value
 })
 const {hero:h,foe:f,status}=result
 assert.deepEqual([h.hp,h.mp,h.resolve,f.hp,f.mp,f.resolve,result.turn,status],expected,JSON.stringify([args,rolls,result]))
 assert.equal(i,rolls.length)
 counts[status]++
}
assert(counts.every(Boolean))
console.log(rows.length+' Mermaid and Giant rounds matched including draw bounds and counts',counts)
"""
subprocess.run(['node','-e',script],cwd=root,input=json.dumps(rows),text=True,check=True)
