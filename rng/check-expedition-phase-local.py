"""Original four-map light dispatch, with renderer/overnight callbacks isolated."""
from itertools import product
from pathlib import Path
import importlib, os, sys
study = Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study)); os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP

cases=0
for seg, entry, loop, poll, end, dawn, night in [
    (46,0x4a3,0x106,0x10c,0x788,0x4ef,0x51b),
    (47,0x4a5,0x106,0x10c,0x78a,0x4f1,0x51d),
    (48,0x4a3,0x106,0x10c,0x788,0x4ef,0x51b),
    (49,0x559,0x109,0x111,0x846,0x5a5,0x5d7),
]:
    v=c.Oracle(seg)
    callbacks=[]
    terminal=None
    def hook(u,addr,size,_):
        global terminal
        ip=addr-c.CODE
        if ip==entry:
            v.set(0x7863,remaining)
            u.reg_write(UC_X86_REG_IP,ip+5)
        if ip in (loop,poll,end):
            terminal=ip
            v.stop(u,addr,size,_)
        if ip in (dawn,night):
            callbacks.append(ip)
            # Remove the push CS before the far-style near call.
            u.reg_write(UC_X86_REG_SP,u.reg_read(UC_X86_REG_SP)+2)
            u.reg_write(UC_X86_REG_IP,ip+3)
    v.u.hook_add(UC_HOOK_CODE,hook)
    for phase,remaining,last,counter in product([1,2,3,4],[0,1,1200],[False,True],[65535,0,1]):
        callbacks.clear(); terminal=None
        for offset,value in [(0x9c1f,phase),(0x9c1b,counter),(0x7cef,9),(0x996f,9 if last else 10)]:
            v.set(offset,value)
        v.call(entry)
        gated=phase in (1,2) and counter==65535
        advance=not remaining and not gated and not last
        assert terminal==(poll if remaining else end if last and not gated else loop)
        assert v.get(0x9c1f)==({1:3,2:4,3:2,4:1}[phase] if advance else phase)
        assert callbacks==([night] if advance and phase==2 else [dawn] if advance and phase==4 else [])
        cases+=1
print(f'{cases} native light dispatch cases across four maps; deadline gates overnight call, callbacks substituted.')
