"""Check the native monthly status refresh's call frequency; no full game UI."""
from pathlib import Path
import importlib,itertools,os,sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP
month=c.Oracle(6); special=c.Oracle(8)
calls=[]
def hooks(origin,lower,upper):
    def hook(u,address,size,_):
        ip=address-c.CODE
        if ip==upper:
            origin.stop(u,address,size,_);return
        if lower<=ip<upper and size==5 and u.mem_read(address,1)==b'\x9a':
            if (origin is month and ip==0x4e4) or (origin is special and ip==0x493):
                calls.append(ip)
            u.reg_write(UC_X86_REG_IP,ip+5)
    origin.u.hook_add(UC_HOOK_CODE,hook)
hooks(month,0x4a2,0x5e1)
hooks(special,0x487,0x498)
n=0
for previous,current,active in itertools.product([0,1,2,11,12],[1,2,11,12],[0,1]):
    calls.clear()
    for addr,val in {0x8b31:previous,0x7ceb:current,0x7dd9:active}.items():month.set(addr,val)
    month.call(0x4a2);month.call(0x4a2);month.call(0x4a2)
    assert calls==([0x4e4] if previous!=current else [])
    assert month.get(0x8b31)==current
    if previous!=current:assert month.get(0x9951)==active
    n+=1
for month_number in [1,2,11,12]:
    calls.clear()
    for addr,val in {0x8b31:month_number,0x7ceb:month_number,0x7d91:14,0x7d93:36}.items():special.set(addr,val)
    special.call(0x487)
    assert calls==[0x493]
    assert [special.get(x) for x in (0x8ab7,0x8aaf)]==[14,36]
print(f'{n} monthly gating sequences and 4 non-guarded refresh suffixes match.')
