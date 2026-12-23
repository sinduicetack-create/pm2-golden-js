"""NE monthly precedence and rating effects, with no Windows media or file writes."""
from pathlib import Path
import importlib, os, sys
from itertools import product
from struct import pack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
a=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP

v=a.Oracle(7)
def intercept(u,address,size,_):
    ip=address-a.CODE
    if ip==0x19c:
        v.stopped=True
        u.emu_stop()
        hits.append('later')
    elif ip==0x55e:
        v.set(0x7c93,roll)
        u.reg_write(UC_X86_REG_IP,ip+5)
    elif ip==0x117:
        v.set(0x7861,egg)
        u.reg_write(UC_X86_REG_IP,ip+5)
    elif ip==0x824:u.reg_write(UC_X86_REG_IP,ip+5)
    elif ip==0x431:
        hits.append(u.reg_read(a.UC_X86_REG_AX))
v.u.hook_add(UC_HOOK_CODE,intercept)
# Enter with the saved DS, SI, DI of 7:0000. Stop at the first lower priority candidate.
v.u.mem_write(a.CODE+0xfe00,bytes.fromhex('1e5657e9')+pack('<H',0xd0+0x10000-0xfe06))
count=0
for age,roll,bad,sick,first,deferred,egg,span in product([0,2,3,4],[4,5],[0,60,100],[0,1],[0,1],[0,1],[0,1],[11,12]):
    for k,x in {0x30ae:age,0x7dbf:bad,0x7dd5:sick,0x7dbd:sick*10,0x7d33:0,
                0x8a8f:0,0x8a8b:first,0x8aa3:deferred,0x8a95:1,0x7ce9:1212,
                0x7ceb:1,0x8b37:1211,0x8b39:13-span}.items():v.set(k,x)
    hits=[]
    v.call(0xfe00)
    missing=age==0 and bad>=60 and roll==4
    expected=6 if missing else 17 if first else 18 if deferred and egg else 6 if age in (2,3) else 36 if bad==100 and not sick else 14 if span==12 else 'later'
    assert hits==[expected] and v.get(0x8a8f)==int(missing),(hits,expected)
    count+=1
print(count,'original monthly gates before lower visitors')
for segment,start,stop in [(77,0xf81,0xfbd),(8,0x2e2,0x432)]:
    v=a.Oracle(segment)
    def rating_hook(u,address,size,_):
        ip=address-a.CODE
        if ip==stop:
            v.stopped=True
            u.emu_stop()
        elif u.mem_read(address,1)==bytes([0x9a]):u.reg_write(UC_X86_REG_IP,ip+5)
    v.u.hook_add(UC_HOOK_CODE,rating_hook)
    for n in [0,1,9,10,11,199,200,999]:
        for k in range(0x7d37,0x7d3f,2):v.set(k,n)
        v.set(0x7d35,100);v.set(0x7d31,50)
        v.call(start)
        expected=n//10 if segment==77 else n-n//10
        assert all(v.get(k)==expected for k in range(0x7d37,0x7d3f,2))
        if segment==77:assert v.get(0x7d35)==v.get(0x7d31)==0
print('16 rating cases, four categories each')
