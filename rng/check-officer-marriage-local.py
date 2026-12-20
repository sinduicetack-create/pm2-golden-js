"""Verify candidate 1 and its original first-style ending dispatch using the local NE oracle."""
from itertools import product
from pathlib import Path
from struct import unpack
import importlib, os, sys

study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

for relation,charm,temperament,moral,sin in product((89,90,96),(199,200),(249,250),(29,30),(99,100)):
    v=c.Oracle(86)
    for a,x in {0x8a63:relation,0x7d2b:charm,0x7d29:temperament,0x7d2d:moral,0x7d31:sin}.items():
        v.set(a,x)
    v.call(0x113f)
    eligible=relation>=90 and charm>=200 and temperament>=250 and moral>=30 and sin<100
    assert v.get(0x9c61)==eligible and v.get(0x9c39)==int(eligible)
    if eligible:
        v.call(0x182c)
        assert v.get(0x9c57)==200

v=c.Oracle(86)
for a,x in {0x8a63:96,0x7d27:300,0x7d29:258,0x7d2b:250,0x7d2d:100,
           0x7d2f:100,0x7d31:98,0x7d33:250,0x8a65:100,0x8a67:100}.items():
    v.set(a,x)
v.call(0x113f)
assert [v.get(a) for a in (0x9c61,0x9c63,0x9c65,0x9c39,0x9c3b)]==[1,1,1,1,2]
v.call(0x182c)
assert v.get(0x9c57)==200

scene=c.Oracle(85)
for a,x in {0x7da5:6,0x9c33:7,0x9c39:1}.items():scene.set(a,x)
pointers=[]
def hook(u,addr,size,_):
    ip=addr-c.CODE
    if ip==0x1e98:u.reg_write(UC_X86_REG_IP,0x2a68)
    if ip==0x2a89:u.reg_write(UC_X86_REG_IP,0x2a8e)
    if ip==0x2a9b:
        args=unpack('<4H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),8))
        pointers.append(args[1])
        scene.stop(u,addr,size,_)
scene.u.hook_add(UC_HOOK_CODE,hook)
scene.call(0x1e10)
assert scene.get(0x9c6b)==1 and pointers==[0xc71]
print('48 isolated officer thresholds, three simultaneous candidates, score 200, and original marriage text dispatch.')
