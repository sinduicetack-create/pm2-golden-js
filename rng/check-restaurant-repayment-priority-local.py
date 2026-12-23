from pathlib import Path
import importlib,os,sys
from itertools import product
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
v=c.Oracle(8)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(8) if (t,f)==(3,0) and m!=8}
def hook(u,address,size,_):
    ip=address-c.CODE
    if ip==0x1fc7:
        v.stopped=True
        u.emu_stop()
        return
    if ip not in far:return
    if far[ip]==(15,0xa8e):
        slot.append(unpack('<3H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),6)))
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
for debt,illness,trouble,lo,hi in product([0,1],[0,38,90,100],[0,100],[1,11],[20,31]):
    slot=[]
    for k,value in {0x8aad:debt,0x7dbd:illness,0x7dbf:trouble,0x7c7d:lo,0x7c85:hi}.items():v.set(k,value)
    v.call(0x1f6e)
    assert slot==([(lo,hi,0x44)] if debt else [])
    if debt:
        assert (v.get(0x7c6d),v.get(0x7c75),v.get(0x9979))==(1,5,1)
    else:
        assert v.get(0x9979)==0
print('64 original planner-entry cases: debt pre-fills first slot before health/rest menu.')
