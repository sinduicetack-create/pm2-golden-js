"""Isolate the original West fixed contact, displacement and win-lock."""
from itertools import product
from pathlib import Path
from struct import unpack
import importlib,os,sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

v=c.Oracle(47)
def trace(u,addr,size,_):
    ip=addr-c.CODE
    if ip==0x1182:
        u.reg_write(UC_X86_REG_IP,0x129d)
    if ip in (0x12b6,0x12cf,0x12e8,0x12f2):
        sp=c.STACK+u.reg_read(UC_X86_REG_SP)
        args=unpack('<5h',u.mem_read(sp,10))
        if ip==0x12f2:cues.append(args[0])
        else:
            dx,dy=args[2],args[3]
            v.set(0x9f27,v.get(0x9f27)+dx)
            v.set(0x9f29,v.get(0x9f29)+dy)
        u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,trace)
for x,y,won in product(range(116,121),range(85,89),[0,1]):
    cues=[]
    for k,value in {0x9f27:x,0x9f29:y,0x8ad5:won,0x9f37:0,0x9f33:0}.items():v.set(k,value)
    v.call(0x1151)
    hit=117<=x<=119 and y in (86,87) and not won
    assert (v.get(0x9f27),v.get(0x9f29),v.get(0x9f37),v.get(0x9f33),cues)==(
         (118,87,16,1,[1]) if hit else (x,y,0,0,[]))
print('40 fixed West contacts: inclusive rectangle, displacement, cue and per-trip win lock.')
