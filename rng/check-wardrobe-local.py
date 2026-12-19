"""Read the Golden PM2 clothing shelf and weather branch arithmetic in RAM."""
from pathlib import Path
import importlib
import os
import sys

study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
a=importlib.import_module('calendar-oracle')
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP

def cut(vm,end):
    def stop(u,addr,size,data):
        vm.stopped=True
        u.emu_stop()
    vm.u.hook_add(UC_HOOK_CODE,stop,begin=a.CODE+end,end=a.CODE+end)

v=a.Oracle(83)
cut(v,0x28AE)
v.set(0x7877,0)
v.call(0x2822)
shelf=[(v.get(0x7969+2*i),v.get(0x79cd+2*i)) for i in range(2)]
assert shelf==[(44,70),(45,120)],shelf
print('Original stock instruction rows:',shelf)

for kind,item,begin,end,lookup,answer,equip in [
    ('heat',44,0x12A9,0x15C8,0x12AB,0x12F6,0x1314),
    ('cold',45,0x17E9,0x1B0D,0x17EB,0x1836,0x1854),
]:
    for case,owned,worn,yes,want in [
        ('absent',False,False,False,(17,12,43,0,0)),
        ('already-worn',True,True,False,(25,12,item,0,0)),
        ('decline',True,False,False,(25,12,43,1,0)),
        ('accept',True,False,True,(25,7,item,1,1)),
    ]:
        inv=a.Oracle(12)
        inv.set(0x7e85,int(owned)); inv.set(0x7e89,item if owned else 0)
        found=inv.call(0x0e49,1,item,0x7867,a.DATA>>4)
        index=inv.get(0x7867)
        assert found==int(owned)
        v=a.Oracle(61)
        v.set(0x7d23,25);v.set(0x7d35,12);v.set(0x7de9,item if worn else 43)
        far={i-1 for i,t,f,m,n in reloc(61) if t==3 and f==0 and m!=61}
        calls=[0,0]
        def substitute(u,addr,size,data):
            ip=addr-a.CODE
            if ip not in far:return
            if ip==lookup:v.set(0x7861,found);v.set(0x7867,index)
            if ip==answer:
                calls[0]+=1;v.set(0x789d,int(not yes))
            if ip==equip:
                calls[1]+=1
                assert v.get(0x9c23)==index
                v.set(0x7de9,item)
            u.reg_write(UC_X86_REG_IP,ip+5)
        v.u.hook_add(UC_HOOK_CODE,substitute)
        cut(v,end)
        v.call(begin)
        got=(v.get(0x7d23),v.get(0x7d35),v.get(0x7de9),*calls)
        print(kind,case,got)
        assert got==want,(kind,case,got,want)


# Isolate real clothing-slot and worn-bit writes; stub stat and display helpers
# outside the segment, and the unrelated string copying helper inside it.
for idx,item in enumerate((44,45)):
    v=a.Oracle(12)
    for off,value in [(0x7e85,3),(0x7de9,43),(0x7e89,44),(0x7e8b,45),(0x7e8d,43),
                      (0x7f51,3000),(0x7f53,3000),(0x7f55,3001)]:
        v.set(off,value)
    def skip_helpers(u,addr,size,data):
        if addr-a.CODE in (0x1093,0x10BF,0x10D7,0x10E3):
            u.reg_write(UC_X86_REG_IP,addr-a.CODE+5)
    v.u.hook_add(UC_HOOK_CODE,skip_helpers)
    v.call(0x0f92,idx)
    got=tuple(v.get(x) for x in (0x7de9,0x7de7,0x7e85,0x7f51,0x7f53,0x7f55))
    want=(item,item-42,3,3001 if idx==0 else 3000,3001 if idx==1 else 3000,3000)
    print('Original equipment slot and bits:',got)
    assert got==want,(got,want)
