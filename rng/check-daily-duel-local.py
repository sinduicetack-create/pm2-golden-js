"""Check the native invitation selection only. No battle or UI is executed."""
from pathlib import Path
from struct import unpack
import os, sys, importlib, json, subprocess

root = Path(__file__).resolve().parents[1]
study = root.parent / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
c = importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP
v = c.Oracle(67)
def hook(u,address,size,_):
    ip = address-c.CODE
    if ip in (0x1a42,0x1a4e,0x1b47):
        if ip==0x1b47:
            calls.append(unpack('<H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),2))[0])
            v.set(0x7c93,roll)
        u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
rows=[]
for rating in [200,203,204,224,225,299,300]:
    for swap in [0,1]:
        for roll in range(1,14):
            calls=[]
            v.set(0x7d37+2*swap,rating)
            v.set(0x7d39-2*swap,0)
            v.set(0x8a91,0)
            result=v.call(0x1a38)
            assert len(calls)==1 and v.get(0x8a91)==1
            rows.append([rating,swap,roll,calls[0],result])
            if roll==calls[0]:break
js="""const D=require('./rng/daily-events.cjs'),a=require('node:assert/strict')
for(const [score,swap,roll,n,target] of JSON.parse(require('fs').readFileSync(0))){
 const ratings=[0,0,0,0];ratings[swap]=score
 const draws=[[score<300?20:10,2],[n,roll]]
 const s={age:15,date:{year:1215},daily:{age:15,parentYear:1215},stamina:100,stress:0,moral:1,faith:1}
 const e=D.dispatch(s,1,ratings,(lo,hi)=>{const [cap,k]=draws.shift();a.equal(lo,1);a.equal(hi,cap);return k})
 a.equal(e.target,target);a.equal(draws.length,0)
}"""
subprocess.run(['node','-e',js],input=json.dumps(rows),text=True,cwd=root,check=True)
print(len(rows),'original invitations match JS (duel resolution excluded).')
