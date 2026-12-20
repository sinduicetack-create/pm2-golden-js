"""Original salon and construction job endings: selector, title, variants and score."""
from itertools import product
from pathlib import Path
import importlib, os, sys

study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
v=c.Oracle(86)
n=0
for code,xp,baseline in product([30,31],[9,10,11,20],[0,2,9]):
    for addr in range(0x9c2f,0x9c6b,2):v.set(addr,0)
    for i,value in enumerate([25,28,41,69,23,2,0,15,8,5,20,10,11,19,22,28]):v.set(0x7d37+2*i,value)
    for addr,value in {0x7d23:605,0x7d2d:100,0x7d2f:50,0x7d31:0,0x7d4d:42,0x8a65:0,
                      0x8955:baseline,0x895d:xp if code==30 else 0,0x895f:xp if code==31 else 0}.items():
        v.set(addr,value)
    for at in (0x135,0x113f,0x174,0x223,0xd57,0x13ef):v.call(at)
    assert [v.get(x) for x in (0x9c33,0x9c35,0x9c37)]==[3,code if xp>=10 else 38,(1 if code==31 and xp>=10 else 3)]
    if xp>=10:assert v.get(0x9c4f)==50
    n+=1
for code,stat,low,high,title in [(30,0x7d4d,50,80,'美髮師'),(31,0x7d23,150,400,'水泥匠')]:
    base=c.seg[62][0];record=c.w(base+0xc02+2*(code-1))
    label=c.w(base+record+8)
    assert c.b[base+label:].split(b'\0')[0].decode('cp950')==title
    for val in [0,low-1,low,high-1,high,32767,32768]:
        v.set(0x9c35,code);v.set(stat,val)
        v.call(0xd57)
        signed=val if val<32768 else val-65536
        assert v.get(0x9c37)==(1 if signed>=high else 2 if signed>=low else 3)
        n+=1
print(f'{n} original salon and construction occupation cases and both names verified.')

from struct import unpack
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP
scene=c.Oracle(91)
external={i-1:(m,n) for i,t,f,m,n in c.reloc(91) if (t,f)==(3,0) and m!=91}
portraits=[]
def observe(u,addr,size,_):
    ip=addr-c.CODE
    if ip not in external:return
    if external[ip]==(10,0x2502):
        sp=u.reg_read(UC_X86_REG_SP)
        portraits.append(unpack('<2H',u.mem_read(c.STACK+sp,4))[1])
    u.reg_write(UC_X86_REG_IP,ip+5)
scene.u.hook_add(UC_HOOK_CODE,observe)
for code,faces in [(30,[0x6bda,0x6aae,0x6bf8]),(31,[0x6acc,0x6aae,0x6bf8])]:
    for variant,face in enumerate(faces,1):
        portraits.clear()
        scene.set(0x9c35,code);scene.set(0x9c37,variant)
        scene.call(0x315e)
        assert portraits==[face],(code,variant,portraits)
print('Six original narrative routes request their respective adult portrait.')
