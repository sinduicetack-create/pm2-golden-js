from pathlib import Path
import importlib,os,sys
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

v=c.Oracle(70)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(70) if (t,f)==(3,0) and m!=70}
def trace(u,addr,size,_):
    ip=addr-c.CODE
    if ip not in far:return
    args=unpack('<6H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),12))
    if far[ip]==(82,0x1451):
        assert args[0]==22
        v.set(0x7861,int(has_ring));v.set(0x7867,7)
    if far[ip]==(22,0x1e):v.set(0x789d,choice)
    if far[ip]==(82,0x140c):removed.append(args[0])
    if ip==0xcbc:lines.append(args[1])
    if ip==0xd16:lines.append(args[2])
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,trace)
has_ring=False;choice=0;removed=[]
for sense in (0,13,100,997,999,32767):
    lines=[]
    for k,x in {0x8ac5:0,0x8ac9:0,0x8b51:0,0x7d33:sense}.items():v.set(k,x)
    v.call(0x106)
    assert v.get(0x7d33)==(sense+2)&0xffff and v.get(0x8b51)==1
    assert lines==[0xc46,0xc76]
has_ring=True
for sense in (0,1,2,13,100,999):
 for choice in (0,1):
    lines=[];removed=[]
    for k,x in {0x8ac5:0,0x8ac9:0,0x8a95:0,0x8b51:0,0x7d33:sense,0x7d29:51,0x7ce9:1211,0x7ceb:9,0x7cef:15}.items():v.set(k,x)
    v.call(0x106)
    assert v.get(0x8b51)==1
    assert v.get(0x8a1f)>0
    if choice:
       assert (v.get(0x7d33),v.get(0x7d29),v.get(0x8ac9),removed)==(sense-(1 if sense==1 else sense//2),51,9,[])
    else:
       assert (v.get(0x7d33),v.get(0x7d29),v.get(0x8a95),removed)==(sense,101,1,[7])
       assert [v.get(k) for k in (0x8b37,0x8b39,0x8b3b)]==[1211,9,15]
a,_,_=c.seg[47]
assert c.b[a+0x6f5:a+0x6f8]==bytes.fromhex('b8 19 00')
a,_,_=c.seg[5]
assert unpack('<H',c.b[a+0xa2a+2*0x19:a+0xa2a+2*0x19+2])[0]==0x485
assert (0x486,3,0,70,0) in c.reloc(5)
print('18 native West spring cases: no item, returned slot and date, or kept ring and halved sense.')
