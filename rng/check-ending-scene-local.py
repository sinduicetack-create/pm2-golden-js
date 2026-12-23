"""Original shared occupation opening and backdrop resource requests."""
from pathlib import Path
from struct import unpack
import importlib,os,sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
v=c.Oracle(113)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(113) if t==3 and f==0}
events=[]
def hook(u,addr,size,_):
    ip=addr-c.CODE
    if not(0x1782<=ip<0x186e and ip in far):
        return
    target=far[ip]
    if target in [(10,0x8b),(10,0xc89)]:
        sp=c.STACK+u.reg_read(UC_X86_REG_SP)
        events.append((target[1],unpack('<HH',u.mem_read(sp,4))))
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
table={}
base=c.h+c.w(c.h+0x24);shift=c.w(base);p=base+2
while c.w(p):
    t,count=c.w(p),c.w(p+2);p+=8
    for i in range(count):
        offset,_,_,rid=unpack('<4H',c.b[p:p+8]);p+=12
        if t!=0x8006:
            continue
        offset<<=shift
        for j in range(16):
            n=c.b[offset]
            table[(rid-0x8001)*16+j]=c.b[offset+1:offset+1+n]
            offset+=n+1
assert table[0x14d]==b'ENDING\\Z074.DAT'
assert table[0x14b]==b'ENDING\\W017A.DAT'
assert b'LAST\\Z038.DAT' not in table.values()
for code in (26,29,30,31,38):
    v.set(0x9c35,code)
    events.clear()
    v.call(0x1782);v.call(0x1837)
    assert events==[(0x8b,(0x14d,0)),(0xc89,(0,0)),(0x8b,(0x14b,0)),(0xc89,(0,0))],events
print('Original common career title Z074 and background W017A at (0,0) for codes 26, 29–31 and 38.')
