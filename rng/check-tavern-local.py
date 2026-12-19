# Re-run the ordinary Golden edition hotel day before any drawing.
from pathlib import Path
import importlib,sys,os
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from ne import b,seg
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP
k=43;base,size,_=seg[k]
links={i-1:(t,f,m,n) for i,t,f,m,n in reloc(k) if b[base+i-1]==0x9a and not(f==0 and m==k)}
base8,_,_=seg[8]
assert b[base8+0x2bb9:base8+0x2bc0]==bytes.fromhex('83 3e 91 7d 0e 7c 48')
checks=0
for intelligence in (0,1,2,17):
 for stamina,charm in ((59,50),(60,49),(60,50),(70,59),(73,64)):
  for roll in ([1,1,0,0],[2,2,0,0],[1,2,7,11],[2,1,5,10]):
   v=a.Oracle(k)
   table={0x7ce3:19,0x7ce1:11,0x7d27:intelligence,0x7d35:8,0x7d23:stamina,0x7d2b:charm,0x9ad1:3,0x9ad3:1,0x9adf:12,0x9ae1:12,0x7dd9:0,0x7dbf:0}
   for key,value in table.items():v.set(key,value)
   used=[]
   def work(u,addr,size,_):
    ip=addr-a.CODE
    if ip==0x6b4:v.stopped=True;u.emu_stop();return
    dst=links.get(ip)
    if dst:
     if dst in [(3,0,13,0xdb2),(3,0,13,0xdf2)]:
      z=roll[len(used)];used.append(ip)
      v.set(0x7c93,z);v.set(0x7861,z)
     u.reg_write(UC_X86_REG_IP,ip+5)
   v.u.hook_add(UC_HOOK_CODE,work);v.call(0x581)
   assert used==[0x583,0x596,0x613,0x627]
   success=int(stamina-roll[2]>=60 and charm-roll[3]>=50)
   expected={0x7ce3:18+roll[0],0x7ce1:10+roll[1],0x7d27:max(0,intelligence-2),0x7d35:13,0x9ad1:4,0x9ad3:1+success,0x9ae1:12+12*success,0x9ad9:success}
   assert all(v.get(key)==val for key,val in expected.items())
   checks+=1
print(checks,'original ordinary hotel days verified, including work unlock at age 14')
