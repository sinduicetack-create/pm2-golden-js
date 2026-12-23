"""Verify original event 23's branch, stamp, latch and subsequent schedule dispatch."""
from itertools import product
from pathlib import Path
from struct import pack,unpack
import importlib, json, os, subprocess, sys

root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study)); os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
event=c.Oracle(68); resume=c.Oracle(15); ratio=c.Oracle(119)
math_addr=0x20000
start,length,_=c.seg[1]
ratio.u.mem_write(math_addr,c.b[start:start+min(length,0x500)])
for pos,kind,flags,module,target in c.reloc(119):
    if (kind,flags,module)==(3,0,1) and target in (0x386,0x3bc):
        ratio.u.mem_write(c.CODE+pos,pack('<HH',target,math_addr>>4))
calls,paths=[],[]
def bind(v,seg):
    sites={i-1:(m,n) for i,t,f,m,n in c.reloc(seg) if (t,f)==(3,0) and m!=seg}
    def hook(u,addr,size,_):
        ip=addr-c.CODE
        if seg==68 and ip in (0x378,0x3fb):
            paths.append(ip)
        if ip not in sites:return
        target=sites[ip]
        sp=u.reg_read(UC_X86_REG_SP)
        args=unpack('<2H',u.mem_read(c.STACK+sp,4))
        if seg==68 and target==(119,0xf56):
            assert args==(combined&0xffff,charm&0xffff)
            ratio.call(0xf56,*args)
            v.set(0x7861,ratio.get(0x7861))
        if target==(13,0xdb2):
            calls.append(args[0])
            v.set(0x7c93,roll)
        if seg==15 and target in ((114,0x1a),(114,0xd)):
            calls.append(target)
        u.reg_write(UC_X86_REG_IP,ip+5)
    v.u.hook_add(UC_HOOK_CODE,hook)
bind(event,68);bind(resume,15)

n=0
rows=[]
for moral,faith,charm,roll in product([0,10,300,999],[0,10,50],[0,20,100],[1,20,100]):
    combined=moral+faith
    paths.clear();calls.clear()
    for addr,value in {0x7ce9:1214,0x7ceb:12,0x7cef:27,0x8a19:7,0x7dd9:0,0x8a91:0,
                      0x7d2d:moral,0x7d2f:faith,0x7d2b:charm,0x8b2b:0,0x8b2d:0,0x8b2f:0}.items():event.set(addr,value)
    assert event.call(0)==0x2d
    threshold=int(combined*100/charm) if charm else 100
    assert paths==[0x378 if roll<=threshold else 0x3fb]
    assert calls==[100]
    expected=[1214,12,27,1,1,8] if roll>threshold else [0,0,0,0,1,8]
    assert [event.get(addr) for addr in (0x8b2b,0x8b2d,0x8b2f,0x7dd9,0x8a91,0x8a19)]==expected
    rows.append([moral,faith,charm,roll,event.get(0x7dd9)])
    n+=1

m=0
for last,kind,detail in product([False,True],[0,1,2,3],[0,1,3]):
    calls.clear()
    for addr,value in {0x8a91:1,0x7dd9:1,0x7c8f:1,0x7c8d:1 if last else 2,
                      0x7c6d:3,0x7c75:4,0x7c6f:kind,0x7c77:detail,0x7c7f:11,0x7c87:20}.items():resume.set(addr,value)
    want=5 if last else [0x3a+detail,0x44+detail,0x55,0x54 if detail==1 else 0x53][kind]
    assert resume.call(0x450)==want
    assert resume.get(0x8a91)==0 and resume.get(0x7dd9)==1
    assert calls==([] if last or kind==2 else [(114,0x1a),(114,0xd)])
    if last:
        assert (resume.get(0x7875),resume.get(0x7877))==(3,4)
    else:
        assert [resume.get(addr) for addr in (0x9969,0x996b,0x996d,0x996f)]==[kind,detail,11,20]
    m+=1
print(f'{n} native event-23 branches and {m} latched schedule resumes (original signed arithmetic; UI and calendar callbacks stubbed).')

js = """const a=require('node:assert/strict'),{scandalOutcome}=require('./rng/scandal-outcome.cjs');
for(const [moral,faith,charm,roll,flag] of JSON.parse(require('node:fs').readFileSync(0,'utf8'))){
 let calls=0;
 const r=scandalOutcome({moral,faith,charm},(lo,hi)=>{a.deepEqual([lo,hi],[1,100]);calls++;return roll});
 a.equal(Number(r.setsFlag),flag);a.equal(calls,1);
}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
