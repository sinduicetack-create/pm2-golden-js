"""Original item 33 insertion and attribute effect, with local original media only."""
from pathlib import Path
import importlib,itertools,os,sys
from struct import unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_SP,UC_X86_REG_IP
bag=c.Oracle(12); item=c.Oracle(13)
calls=[]
def effect(u,address,size,_):
    sp=u.reg_read(UC_X86_REG_SP)
    prize=unpack('<H',u.mem_read(c.STACK+sp,2))[0]
    calls.append(prize)
    item.set(0x7d29,bag.get(0x7d29))
    item.call(0x324,prize)
    bag.set(0x7d29,item.get(0x7d29))
    u.reg_write(UC_X86_REG_IP,0xdbb)
bag.u.hook_add(UC_HOOK_CODE,effect,begin=c.CODE+0xdb6,end=c.CODE+0xdb6)
# String copies are unrelated to classification, capacity and the attribute.
def skip_text(u,address,size,_):
    u.reg_write(UC_X86_REG_IP,address-c.CODE+5)
for ip in (0xd73,0xd8e):
    bag.u.hook_add(UC_HOOK_CODE,skip_text,begin=c.CODE+ip,end=c.CODE+ip)

bag.u.mem_write(c.DATA+0xf000,b'Prize\0'.ljust(24,b'\0'))
n=0
for initial,count in itertools.product([0,60,999,32742,32743,32767],[0,49,50]):
    calls.clear()
    for addr,x in {0x7d29:initial,0x7e85:count,0x7e87:50}.items():bag.set(addr,x)
    assert bag.call(0xd20,33,2500,4000,0xf000,c.DATA>>4,0xf000,c.DATA>>4)==int(count>=50)
    assert bag.get(0x7e85)==count+(count<50)
    assert calls==([33] if count<50 else [])
    expected=initial if count>=50 else max(0,(initial+25+32768)%65536-32768)
    assert bag.get(0x7d29)==expected
    n+=1
print(f'{n} original dance prize insertion and type-4000 attribute cases.')
