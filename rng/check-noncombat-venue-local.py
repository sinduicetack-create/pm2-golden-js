"""Verify three native noncombat venue/mask IDs and placement (not sprite timing)."""
from pathlib import Path
import importlib,os,sys
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

base=c.b.index(b'FESTIVAL'+bytes([92])+b'U002.DAT')-1
names={}
for i in range(0x188,0x191):
    if i==0x190:
        # The resource-name tables start a new 16-ID block on a 512-byte boundary.
        base=(base+511)&~511
    size=c.b[base]
    names[i]=c.b[base+1:base+1+size].decode('ascii').split(chr(92))[-1]
    base+=1+size
for index,segment,entry in [(2,26,0x1f2d),(3,23,0x244c),(4,25,0x1fdd)]:
    v=c.Oracle(segment)
    far={i-1:(m,n) for i,t,f,m,n in c.reloc(segment) if t==3}
    calls=[]
    def hook(u,address,size,_):
        ip=address-c.CODE
        target=far.get(ip)
        if not target:return
        args=unpack('<4H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),8))
        if target==(10,0x8b):calls.append(names[args[0]])
        elif target==(10,0x2d66):
            calls.append(args[:2])
            v.stop(u,address,size,_)
            return
        u.reg_write(UC_X86_REG_IP,ip+5)
    v.u.hook_add(UC_HOOK_CODE,hook)
    v.call(entry)
    assert calls==[f'WSS{index}M.DAT',f'WSS{index}.DAT',(48,30)],calls
print('All three original noncombat venue masks and drawing coordinates matched.')
