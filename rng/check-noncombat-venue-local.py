"""Verify three native noncombat venue/mask and viewport IDs and placement (not sprite timing)."""
from pathlib import Path
import importlib,os,sys
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

u002=c.b.index(b'FESTIVAL'+bytes([92])+b'U002.DAT')-1
first_block=u002&~511
names={}
for start in range(0x150,0x191,16):
    base=first_block+(start-0x180)//16*512
    for i in range(start,start+16):
        size=c.b[base]
        names[i]=c.b[base+1:base+1+size].decode('ascii').split(chr(92))[-1]
        base+=1+size
for index,segment,entry,stageEntry,stage in [
    (2,26,0x1f2d,0x1f57,'G004.DAT'),
    (3,23,0x244c,0x2364,'C003B.DAT'),
    (4,25,0x1fdd,0x2009,'C001B1.DAT'),
]:
    v=c.Oracle(segment)
    far={i-1:(m,n) for i,t,f,m,n in c.reloc(segment) if t==3}
    calls=[]
    def hook(u,address,size,_):
        ip=address-c.CODE
        target=far.get(ip)
        if not target:return
        args=unpack('<4H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),8))
        if target==(10,0x8b):calls.append(names[args[0]])
        elif target in ((30,0xf24),(30,0x11ec)):calls.append(args)
        elif target in ((10,0x2d66),(30,0x1092)):
            if target==(10,0x2d66):calls.append(args[:2])
            v.stop(u,address,size,_)
            return
        u.reg_write(UC_X86_REG_IP,ip+5)
    v.u.hook_add(UC_HOOK_CODE,hook)
    v.call(entry)
    assert calls==[f'WSS{index}M.DAT',f'WSS{index}.DAT',(48,30)],calls
    calls.clear()
    v.call(stageEntry)
    assert calls==[(104,94,432,180)]*2+[stage],calls
print('Original venue masks and original 432x180 presentation backgrounds matched for all three contests.')
