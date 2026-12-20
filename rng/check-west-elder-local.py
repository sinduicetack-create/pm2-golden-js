"""Original West elder chamber gate and small, non-gift branches."""
from itertools import product
from pathlib import Path
from struct import unpack
import importlib,os,sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

v=c.Oracle(47)
def gate_hook(u,addr,size,_):
    if addr-c.CODE==0x11ff or addr-c.CODE==0x11c3:
        u.reg_write(UC_X86_REG_IP,0x129d)
v.u.hook_add(UC_HOOK_CODE,gate_hook)
for x,y,seen in product(range(95,100),range(26,31),[0,1]):
    v.set(0x9f27,x);v.set(0x9f29,y);v.set(0x8b53,seen)
    v.set(0x9f39,0);v.set(0x9f33,0)
    # Execute 47:11A6 with the caller's saved DS.
    from struct import pack
    v.u.mem_write(c.CODE+0xfe00,b'\x1e\xe9'+pack('<H',(0x11a6-0xfe04)&0xffff))
    v.call(0xfe00)
    hit=x in (97,98) and y==28
    assert (v.get(0x9f33),v.get(0x9f39))==(int(hit),0x20 if hit and not seen else 0)

v=c.Oracle(73)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(73) if (t,f)==(3,0) and m!=73}
paths=[]
def cue_hook(u,addr,size,_):
    ip=addr-c.CODE
    t=far.get(ip)
    if not t:return
    args=unpack('<6H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),12))
    if t==(1,0x1f47):
        assert args[4]==0x7d5d
        paths.append(args[2])
    if t==(10,0x2604) and args[1]!=0x95bb:paths.append(args[1])
    assert t!=(13,0xdb2)
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,cue_hook)
for prior,age in [(0,10),(0,14),(0,15),(0,18),(1,10),(2,14)]:
    v.set(0x7d91,age);v.set(0x8a27,prior);v.set(0x8b53,0);v.set(0x8b33,7)
    paths.clear();v.call(0x37b)
    first=prior==0
    expected=([0x125,0x158,0x167,0x18e,0x1d9,0x1e6,0x219]+
      ([0x236] if age<15 else [0x27b,0x2ac,0x2c9])) if first else [0x2f4,0x30b]
    assert (v.get(0x8a27),v.get(0x8b53),v.get(0x8b33))==(prior+1,1,7+int(first and age>=15))
    assert paths==expected,paths
print('50 original West chamber tile cases and six elder visits checked.')
