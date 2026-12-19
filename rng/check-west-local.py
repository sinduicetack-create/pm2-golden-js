"""Compare West Desert routing, light transitions and exit paths in RAM."""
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
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_AX, UC_X86_REG_SI

desert=native.Oracle(47)
phase_trace=[]
def trace_desert(vm,address,length,_):
    ip=address-native.CODE
    if ip==0x4a5:
        desert.set(0x7863,remaining_light)
        vm.reg_write(UC_X86_REG_IP,ip+5)
    elif ip==0x82d:
        desert.set(0x7cef,desert.get(0x7cef)+1)
        phase_trace.append('advance')
        vm.reg_write(UC_X86_REG_IP,ip+5)
    elif ip in (0x838,0x843):
        vm.reg_write(UC_X86_REG_IP,ip+5)
    elif ip in (0x10c,0x528,0x78a):
        phase_trace.append({0x10c:'hold',0x528:'switch',0x78a:'return'}[ip])
        desert.stop(vm,address,length,None)
desert.u.hook_add(UC_HOOK_CODE,trace_desert)
phase_cases=[]
for day,hi in [(3,12),(11,12),(12,12),(28,29),(29,29)]:
    for phase in (1,2,3,4):
        for remaining_light in (0,1,400):
            phase_trace.clear()
            for addr,value in [(0x7cef,day),(0x996f,hi),(0x9c1f,phase),(0x9c21,0),(0x9c1b,0)]:
                desert.set(addr,value)
            desert.call(0x4a5)
            phase_cases.append([day,hi,phase,remaining_light,desert.get(0x7cef),desert.get(0x9c1f),phase_trace[:]])
node_phases='''
const fs=require("node:fs"),assert=require("node:assert/strict")
const {expeditionForestPhase}=require("./rng/adventure-clock.cjs")
const cases=JSON.parse(fs.readFileSync(0,"utf8"))
for(const [day,hi,phase,remaining,expectedDay,expectedPhase,trace] of cases){
 const actual=expeditionForestPhase(day,hi,phase,remaining)
 assert.deepEqual([actual.day,actual.phase,actual.action],[expectedDay,expectedPhase,trace.at(-1)])
 assert.equal(actual.day!==day,trace.includes('advance'))
}
console.log(cases.length+" original West Desert light and calendar dispatcher cases matched.")
'''
subprocess.run(['node','-e',node_phases],cwd=root,input=json.dumps(phase_cases),text=True,check=True)
# Select west and follow the main switch to the original region handler.
departure=native.Oracle(15)
main=native.Oracle(5)
def stop_at(vm,address,length,oracle):
 oracle.stop(vm,address,length,None)
departure.u.hook_add(UC_HOOK_CODE,stop_at,departure,begin=native.CODE+0x3f7,end=native.CODE+0x3f7)
departure.set(0x996b,1)
departure.call(0x391)
code=departure.u.reg_read(UC_X86_REG_AX)
assert code==0x57
main.u.hook_add(UC_HOOK_CODE,stop_at,main,begin=native.CODE+0x616,end=native.CODE+0x616)
main.u.reg_write(UC_X86_REG_SI,code)
main.call(0x2a3)
assert main.u.reg_read(UC_X86_REG_IP)==0x616
assert any(i==0x617 and m==47 and k==0x7d for i,t,f,m,k in reloc(5))
print('West route 0x57 -> 47:007D matched')
gate=native.Oracle(47)
def trace_exit(vm,a,size,_):
 global branch
 ip=a-native.CODE
 if ip in (0x10c,0x4a5,0x812):
  branch=ip
  return gate.stop(vm,a,size,None)
 if size==5 and vm.mem_read(a,1)[0]==0x9a:
  if ip in (0x198,0x229):gate.set(0x789d,choice)
  vm.reg_write(UC_X86_REG_IP,ip+5)
gate.u.hook_add(UC_HOOK_CODE,trace_exit)
for x,lo,hi in [(193,63,66),(197,35,38)]:
 for y in range(lo,hi+1):
  for left in (x-1,x):
   for choice in (0,1):
    branch=None
    for off,v in [(0x9f27,left),(0x9f29,y),(0x9f2b,3),(0x9f2f,1),(0x9f31,0),(0x8b6d,0)]:gate.set(off,v)
    gate.call(0x151)
    assert branch==(0x10c if left<x else 0x4a5 if choice else 0x812),(left,y,choice,branch)
    if branch==0x812:
     assert gate.u.reg_read(UC_X86_REG_AX)==0xad and gate.get(0x8b6d)==int(x==193)
print('32 desert exit paths matched')
