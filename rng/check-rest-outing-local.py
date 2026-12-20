from itertools import product
from pathlib import Path
from struct import pack,unpack
import importlib,os,sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
a,_,_=c.seg[5]
assert unpack('<H',c.b[a+0xa2a+2*0x34:a+0xa2a+2*0x34+2])[0]==0x2fd
assert any((pos,t,f,m,n)==(0x2fe,3,0,83,0x38d) for pos,t,f,m,n in c.reloc(5))
# The ordinary rest loop updates the status UI/calendar through 114:001A,
# but 12:0118 only refreshes evaluations and clamps body words; unlike
# 12:0233 it does not run the cached illness/trouble calculator.
assert (0x67f,3,0,114,0x1a) in c.reloc(118)
assert (0x54,3,0,12,0x118) in c.reloc(114)
updates={(m,n) for i,t,f,m,n in c.reloc(12) if 0x118<=i<0x12a and (t,f)==(3,0)}
assert updates=={(12,0x149),(12,0xacc)} and (0x25d,3,0,12,0x701) in c.reloc(12)
v=c.Oracle(118)
w=c.Oracle(119)
addr,length,_=c.seg[1]
w.u.mem_write(0x50000,c.b[addr:addr+length])
for pos,t,f,m,n in c.reloc(119):
    if (t,f,m)==(3,0,1) and n in (0x386,0x3bc):
        w.u.mem_write(c.CODE+pos,pack('<HH',n,0x5000))
far={i-1:(m,n) for i,t,f,m,n in c.reloc(118) if (t,f)==(3,0) and m!=118}
def hook(u,at,size,_):
    ip=at-c.CODE
    if ip in [0xb2,0xcd,0xd4,0xdb]: # skip daily actions and presentation; inputs are period-end state
        sp=u.reg_read(UC_X86_REG_SP)
        u.reg_write(UC_X86_REG_SP,sp+2)
        u.reg_write(UC_X86_REG_IP,ip+3)
        return
    if ip not in far:return
    if far[ip]==(119,0x1040):
        sp=u.reg_read(UC_X86_REG_SP); amount=unpack('<H',u.mem_read(c.STACK+sp,2))[0]
        for addr in (0x7d59,0x7d5b):w.set(addr,v.get(addr))
        w.call(0x1040,amount);v.set(0x7861,w.get(0x7861))
    if far[ip]==(13,0xdb2):
        draws.append(1);v.set(0x7c93,roll)
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
count=0
rows=[]
for kind,ill,pending,gold,trouble,roll in product([0,2,3,4],[89,90],range(2),[199,200],[0,15],[1,15,16]):
    draws=[]
    for k,x in {0x7c8f:0,0x7c75:kind,0x7c7d:1,0x7c85:10,0x7dbd:ill,0x8ad9:pending,0x8aa5:0,0x7d59:gold,0x7d5b:0,0x7dbf:trouble}.items():v.set(k,x)
    events=kind!=2 and ill<90 and gold>=200
    expect=events and (pending or trouble>=roll)
    assert v.call(0)==(0x34 if expect else 0x2d),(kind,ill,pending,gold,trouble,roll)
    assert v.get(0x8aa5)==int(expect) and v.get(0x8ad9)==(pending if kind==2 else 0)
    assert len(draws)==int(events and not pending and trouble>0)
    if kind==0:rows.append([ill,pending,gold,trouble,roll,bool(expect),len(draws)])
    count+=1
print(count,'original rest-tail cases, original wallet compare and event 52 dispatcher entry.')

# Compare the modeled free-rest tail to each original kind-0 result. Other
# native types are evaluated above, but the web feature is only for free rest.
import json,subprocess
root=Path(__file__).resolve().parents[1]
js="""
const a=require('node:assert/strict'),{restAllowanceGate:g}=require('./rng/allowance-outing.cjs')
for(const [illness,pending,gold,trouble,roll,expect,n] of JSON.parse(require('node:fs').readFileSync(0,'utf8'))){
 const s={gold,...(pending?{parentalAllowanceRebel:true}:{})}
 let calls=0
 a.equal(g(s,{illness,trouble},(lo,hi)=>{a.deepEqual([lo,hi],[1,100]);calls++;return roll}),expect)
 a.equal(s.parentalAllowanceRebel,undefined)
 a.equal(s.gold,gold);a.equal(calls,n)
}
"""
subprocess.run(['node','-e',js],input=json.dumps(rows),text=True,cwd=root,check=True)
