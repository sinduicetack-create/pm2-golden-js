"""Run the isolated marriage selector and narrative dispatch for the earned route."""
from pathlib import Path
import itertools, importlib, os, sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP
v=c.Oracle(86)
for first,second,fourth,fifth in itertools.product([0,100],repeat=4):
 for addr in range(0x9c2f,0x9c6b,2):v.set(addr,0)
 for i,value in enumerate([25,20,17,15,202,178,206,0,271]):v.set(0x7d23+2*i,value)
 for i,value in enumerate([17,28,41,41,15,2,0,15,8,5,20,10,11,19,22,0]):v.set(0x7d37+2*i,value)
 for addr,value in {0x8a63:first,0x8a65:second,0x8a67:100,0x8b3d:fourth,0x8b3f:fifth}.items():v.set(addr,value)
 v.set(0x9c57,999)
 for entry in (0x113f,0x174,0x182c):v.call(entry)
 assert [v.get(addr) for addr in (0x9c39,0x9c33,0x9c57)]==[3,3,0]
scene=c.Oracle(85)
scene.set(0x7da5,6)
scene.set(0x9c33,3)
scene.set(0x9c39,3)
def hook(u,addr,size,_):
 ip=addr-c.CODE
 if ip==0x1e98:u.reg_write(UC_X86_REG_IP,0x2a68)
 if ip==0x2bcd:u.reg_write(UC_X86_REG_IP,0x2bd2)
 if ip==0x2bdb:
  assert scene.get(0x9c6b)==1
  scene.stopped=True
  u.emu_stop()
scene.u.hook_add(UC_HOOK_CODE,hook)
scene.call(0x1e10)
print('16 isolated priority cases, marriage score and planet 6 narrative dispatch; intervening scenes skipped.')
