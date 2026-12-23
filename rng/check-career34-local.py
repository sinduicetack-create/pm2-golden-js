"""Original tutor selection, subtype, rank score and original scene cues."""
from itertools import product
from pathlib import Path
import importlib, os, sys

study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
v=c.Oracle(86)
n=0
for skill,xp in product([49,50,79,80,32767,32768],[4,5,6,20]):
    for addr in range(0x9c2f,0x9c6b,2):v.set(addr,0)
    for i,value in enumerate([25,28,41,69,23,2,0,15,8,5,20,10,11,19,22,28]):v.set(0x7d37+2*i,value)
    for a,value in {0x7d23:100,0x7d2d:100,0x7d2f:50,0x7d31:0,0x7d4f:skill,0x8a65:0,0x8965:xp}.items():v.set(a,value)
    for at in (0x135,0x113f,0x174,0x223,0xd57,0x13ef):v.call(at)
    signed=skill if skill<32768 else skill-65536
    variant=1 if signed>=80 else 2 if signed>=50 else 3
    assert [v.get(a) for a in (0x9c33,0x9c35,0x9c37)]==[3,34 if xp>=5 else 38,variant if xp>=5 else 3],(skill,xp)
    if xp>=5:assert v.get(0x9c4f)==50
    n+=1
a=c.seg[62][0];r=c.w(a+0xc02+2*33);o=c.w(a+r+8)
assert c.b[a+o:].split(b'\0')[0].decode('cp950')=='家庭教師'
print(f'{n} original tutor selector cases, signed conversation thresholds and score verified.')

from struct import unpack
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP
scene=c.Oracle(91)
external={i-1:(m,n) for i,t,f,m,n in c.reloc(91) if (t,f)==(3,0) and m!=91}
portraits=[]; captions=[]
def observe(u,addr,size,_):
    ip=addr-c.CODE
    if ip not in external:return
    sp=u.reg_read(UC_X86_REG_SP)
    args=unpack('<7H',u.mem_read(c.STACK+sp,14))
    if external[ip]==(10,0x2502):portraits.append(args[1])
    if external[ip]==(1,0x1f47):
        assert args[4]==0x7d5d
        captions.append(args[2])
    if external[ip]==(10,0x2604) and args[1]!=0x95bb:captions.append(args[1])
    u.reg_write(UC_X86_REG_IP,ip+5)
scene.u.hook_add(UC_HOOK_CODE,observe)
lines=[[0x2062,0x2087,0x20e0,0x2123],[0x2144,0x216a,0x21bf,0x21ee,0x2221],[0x2252,0x2277,0x22c0,0x232d]]
for variant,face in enumerate([0x6acc,0x6bbc,0x6b08],1):
    portraits.clear(); captions.clear()
    scene.set(0x9c35,34);scene.set(0x9c37,variant)
    scene.call(0x315e)
    assert portraits==[face] and captions==lines[variant-1],(portraits,captions)
print('Three original tutor narratives and portrait requests verified.')
