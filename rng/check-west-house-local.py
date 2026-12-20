"""Trace the original West hut before the player owns the crystal."""
from itertools import product
from pathlib import Path
import importlib,os,sys
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
v=c.Oracle(47)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(47) if (t,f)==(3,0) and m!=47}
def hook(u,addr,size,_):
    ip=addr-c.CODE
    if ip not in far:return
    dest=far[ip]
    args=unpack('<5H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),10))
    if dest==(82,0x1451):
        assert args[0]==27
        v.set(0x7861,crystal)
    if dest==(10,0x2604):text.append(args[1])
    if dest==(31,0x2a26):moves.append(args)
    if dest==(13,0xdb2):raise AssertionError('unexpected draw while inspecting the hut')
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
rows=[]
for x,y,resident,visits,crystal in product([18,19,20,21,22],[44,45,46],range(2),range(2),range(2)):
    text=[];moves=[]
    for addr,val in {0x9f27:x,0x9f29:y,0x9f33:0,0x9f39:0,0x9f2b:1,0x9f2f:1,
                     0x8b85:visits,0x8b8b:resident,0x8b55:0}.items():v.set(addr,val)
    v.call(0x1151)
    at=19<=x<=21 and y==45
    if not at:assert text==moves==[] and v.get(0x9f39)==0
    elif crystal:
        assert text==moves==[] and v.get(0x9f39)==0x23
    else:
        assert moves==[(0,0,0,1,2)]
        assert len(text)==1 and v.get(0x8b85)==visits+resident
        rows.append([x,y,resident,visits,text[0],2])
print('120 native West hut gates, no-crystal dialogue, two-step displacement, and separate crystal dispatch.')
import json,subprocess
root=Path(__file__).resolve().parents[1]
js="""
const assert=require('node:assert/strict'),{westHouseGate,westHouseVisit}=require('./rng/adventure-motion.cjs')
for(const [x,y,resident,visits,text,dy] of JSON.parse(require('node:fs').readFileSync(0,'utf8'))){
 assert.ok(westHouseGate(x,y))
 assert.deepEqual(westHouseVisit(resident,visits),{text,dy,facing:1})
}
"""
subprocess.run(['node','-e',js],input=json.dumps(rows),text=True,cwd=root,check=True)
