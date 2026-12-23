"""Validate original press-on careers, names, three variants and score."""
from itertools import product
from pathlib import Path
import importlib, os, sys

study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
v=c.Oracle(86)
n=0
for code,stamina,baseline in product([32,33],[79,80,199,200,399,400],[0,2,9]):
    gate=10 if code==32 else 7
    for xp in (gate-1,gate,gate+1,20):
        for addr in range(0x9c2f,0x9c6b,2):v.set(addr,0)
        for i,value in enumerate([25,28,41,69,23,2,0,15,8,5,20,10,11,19,22,28]):v.set(0x7d37+2*i,value)
        for addr,value in {0x7d23:stamina,0x7d2d:100,0x7d2f:50,0x7d31:0,0x7d4d:42,0x8a65:0,
                           0x8955:baseline,0x8961:xp if code==32 else 0,0x8963:xp if code==33 else 0}.items():
            v.set(addr,value)
        for at in (0x135,0x113f,0x174,0x223,0xd57,0x13ef):v.call(at)
        low,high=(200,400) if code==32 else (80,200)
        variant=(1 if stamina>=high else 2 if stamina>=low else 3) if xp>=gate else 3
        assert [v.get(x) for x in (0x9c33,0x9c35,0x9c37)]==[3,code if xp>=gate else 38,variant],(code,stamina,baseline,xp)
        if xp>=gate:assert v.get(0x9c4f)==50
        n+=1
for code,low,high,title in [(32,200,400,'獵人'),(33,80,200,'守墓者')]:
    base=c.seg[62][0];record=c.w(base+0xc02+2*(code-1))
    label=c.w(base+record+8)
    assert c.b[base+label:].split(b'\0')[0].decode('cp950')==title
    for raw in (32767,32768,65535):
        v.set(0x9c35,code);v.set(0x7d23,raw);v.call(0xd57)
        assert v.get(0x9c37)==(1 if raw<32768 else 3)
        n+=1
print(f'{n} original hunter and gravekeeper selectors and signed boundaries verified.')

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
lines={
 32:[[0x1a19,0x1a2e,0x1a9d,0x1aee],[0x1b1b,0x1b30,0x1b63,0x1bb0],[0x1be9,0x1bfe,0x1c51,0x1ce2,0x1d0f]],
 33:[[0x1d3e,0x1d54,0x1dcf,0x1e22],[0x1e6b,0x1e80,0x1ecb,0x1f16],[0x1f49,0x1f5e,0x1fb1,0x1ffa,0x2031]],
}
for code,variants in lines.items():
    faces=[0x6bda,0x6aae,0x6b9e] if code==32 else [0x6aae,0x6cca,0x6b9e]
    for variant,face in enumerate(faces,1):
        portraits.clear(); captions.clear()
        scene.set(0x9c35,code);scene.set(0x9c37,variant)
        scene.call(0x315e)
        assert portraits==[face],(code,variant,portraits)
        assert captions==variants[variant-1],(code,variant,captions)
print('Six original narratives and adult portrait requests came in the expected order.')
