"""Original innkeeper and restaurant job endings: selector, title, variants and score."""
from itertools import product
from pathlib import Path
import importlib, os, sys

study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
v=c.Oracle(86)
n=0
for code,xp,baseline in product([25,28],[9,10,11,20],[0,2,9]):
    for addr in range(0x9c2f,0x9c6b,2):v.set(addr,0)
    for i,value in enumerate([25,28,41,69,23,2,0,15,8,5,20,10,11,19,22,28]):v.set(0x7d37+2*i,value)
    for addr,value in {0x7d23:605,0x7d2d:100,0x7d2f:50,0x7d31:0,0x7d4d:42,0x8a65:0,
                      0x8955:baseline,0x8953:xp if code==25 else 0,0x8959:xp if code==28 else 0}.items():
        v.set(addr,value)
    for at in (0x135,0x113f,0x174,0x223,0xd57,0x13ef):v.call(at)
    assert [v.get(x) for x in (0x9c33,0x9c35,0x9c37)]==[3,code if xp>=10 else 38,(1 if code==25 and xp>=10 else 3)]
    if xp>=10:assert v.get(0x9c4f)==50
    n+=1
for code,stat,low,high,title in [(25,0x7d23,100,300,'經營旅館的'),(28,0x7d51,50,80,'餐廳的店員')]:
    base=c.seg[62][0];record=c.w(base+0xc02+2*(code-1))
    label=c.w(base+record+8)
    assert c.b[base+label:].split(b'\0')[0].decode('cp950')==title
    for val in [0,low-1,low,high-1,high,32767,32768]:
        v.set(0x9c35,code);v.set(stat,val)
        v.call(0xd57)
        signed=val if val<32768 else val-65536
        assert v.get(0x9c37)==(1 if signed>=high else 2 if signed>=low else 3)
        n+=1
print(f'{n} original innkeeper and restaurant occupation cases and both names verified.')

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
 25:[[0x338,0x35b,0x3da,0x415],[0x432,0x455,0x496,0x4cd],[0x4de,0x501,0x53a,0x5cf,0x608]],
 28:[[0xcd2,0xce3,0xd4c,0xd8f],[0xdae,0xdbf,0xdf2,0xe17,0xe3e],[0xe5b,0xe6c,0xec3,0xf34,0xf63]],
}
for code,variants in lines.items():
    for variant,face in enumerate([0x6acc,0x6aae,0x6bf8],1):
        portraits.clear(); captions.clear()
        scene.set(0x9c35,code);scene.set(0x9c37,variant)
        scene.call(0x315e)
        assert portraits==[face],(code,variant,portraits)
        assert captions==variants[variant-1],(code,variant,captions)
print('Six original narratives and adult portrait requests came in the expected order.')
