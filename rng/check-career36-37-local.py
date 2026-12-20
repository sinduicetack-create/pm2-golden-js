"""Validate career codes 36 and 37 in the original selector and scenario."""
from itertools import product
from pathlib import Path
import importlib, os, sys

study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
v=c.Oracle(86)
n=0
for code,charm,baseline in product([36,37],[0,99,100,499,500,32767,32768],[0,9]):
    gate=4 if code==36 else 3
    for xp in (gate-1,gate,gate+1):
        for addr in range(0x9c2f,0x9c6b,2):v.set(addr,0)
        for i,value in enumerate([25,28,41,69,23,2,0,15,8,5,20,10,11,19,22,28]):v.set(0x7d37+2*i,value)
        for addr,value in {0x7d2b:charm,0x7d2d:100,0x7d2f:50,0x7d31:0,0x8a65:0,
                           0x8955:baseline,0x8969:xp if code==36 else 0,0x896b:xp if code==37 else 0}.items():
            v.set(addr,value)
        for at in (0x135,0x113f,0x174,0x223,0xd57,0x13ef):v.call(at)
        signed=charm if charm<32768 else charm-65536
        variant=(1 if signed>=500 else 2 if signed>=100 else 3) if xp>=gate else 3
        assert [v.get(x) for x in (0x9c33,0x9c35,0x9c37)]==[3,code if xp>=gate else 38,variant],(code,charm,baseline,xp)
        if xp>=gate:assert v.get(0x9c4f)==50
        n+=1
for code,title in [(36,'不正當場所的女主人'),(37,'舞蹈師')]:
    base=c.seg[62][0];record=c.w(base+0xc02+2*(code-1))
    label=c.w(base+record+8)
    assert c.b[base+label:].split(b'\0')[0].decode('cp950')==title
print(f'{n} original occupation selectors, signed charm thresholds and score verified.')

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
 36:[[0x27ab,0x27d2,0x280d,0x2854,0x2893],[0x28ce,0x28f5,0x2930,0x296d,0x29a0],[0x29d1,0x29f8,0x2a45,0x2a92,0x2af3]],
 37:[[0x2b24,0x2b4b,0x2b80,0x2bc7,0x2c26],[0x2c53,0x2c7a,0x2caf,0x2cea,0x2d39,0x2d6a],[0x2dbb,0x2de2,0x2e17,0x2e3c,0x2e8f,0x2ee6]],
}
for code,variants in lines.items():
    faces=[0x6c34,0x6cca,0x6c16] if code==36 else [0x6bda,0x6bbc,0x6bf8]
    for variant,face in enumerate(faces,1):
        portraits.clear(); captions.clear()
        scene.set(0x9c35,code);scene.set(0x9c37,variant)
        scene.call(0x315e)
        assert portraits==[face],(code,variant,portraits)
        assert captions==variants[variant-1],(code,variant,captions)
print('Six original narratives and adult portrait requests came in the expected order.')
