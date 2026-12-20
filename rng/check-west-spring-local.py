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
        v.set(0x7861,0)
    if ip==0xcbc:lines.append(args[1])
    if ip==0xd16:lines.append(args[2])
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,trace)
for sense in (0,13,100,997,999,32767):
    lines=[]
    for k,x in {0x8ac5:0,0x8ac9:0,0x8b51:0,0x7d33:sense}.items():v.set(k,x)
    v.call(0x106)
    assert v.get(0x7d33)==(sense+2)&0xffff and v.get(0x8b51)==1
    assert lines==[0xc46,0xc76]
a,_,_=c.seg[47]
assert c.b[a+0x6f5:a+0x6f8]==bytes.fromhex('b8 19 00')
a,_,_=c.seg[5]
assert unpack('<H',c.b[a+0xa2a+2*0x19:a+0xa2a+2*0x19+2])[0]==0x485
assert (0x486,3,0,70,0) in c.reloc(5)
print('Six original West spring stat cases, two text pointers and map dispatch matched.')
