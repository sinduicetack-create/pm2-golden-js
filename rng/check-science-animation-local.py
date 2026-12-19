"""Inspect actual animation tile sequence; original rendering API calls are stubbed."""
from pathlib import Path
import importlib,os,sys
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
for variant,active in enumerate([[0,1,0,1,0],[3,3,4,4,3],[5,6,5,6,5]]):
    v=a.Oracle(52)
    v.call(0xef4)
    sites={i-1:(m,n) for i,t,f,m,n in reloc(52) if t==3 and f==0 and m!=52}
    frames=[];layers=[];delays=[]
    def hook(u,addr,size,ignored):
        step=addr-a.CODE
        if step not in sites:return
        target=sites[step]
        if target==(30,0x11cb):
            sp=u.reg_read(UC_X86_REG_SP)
            x,y,tile=unpack('<HHH',u.mem_read(a.STACK+sp,6))
            layers.append((x*8,y,tile))
        elif target==(30,0x1190):
            frames.append(layers[:]);layers.clear()
        elif target==(29,0x128c):
            sp=u.reg_read(UC_X86_REG_SP)
            delays.append(unpack('<H',u.mem_read(a.STACK+sp,2))[0])
        elif target==(13,0xdb2):
            v.set(0x7c93,[1,2,3,1,2][len(frames)])
        u.reg_write(UC_X86_REG_IP,step+5)
    v.u.hook_add(UC_HOOK_CODE,hook,begin=a.CODE+0x1058,end=a.CODE+0x1121)
    v.call(0x1058,variant)
    expect=[[(112,34,7+i%2),(176,34,9+i%2),(8,34,11+[0,0,1,0,0][i]),(240,34,active[i])] for i in range(5)]
    assert frames==expect,(variant,frames)
    assert delays==[12]*5
print('Original: 3 variants, 5 frames each, 4 masked tiles per frame, 12 delay units.')
