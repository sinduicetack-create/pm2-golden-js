"""Local original paid travel reselect check; destination dialogue and drawing stubbed."""
from pathlib import Path
import importlib, itertools, os, sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP
v=c.Oracle(119)
calls={p-1:(m,n) for p,t,f,m,n in reloc(119) if t==3 and f==0}
def route(u,addr,size,_):
 global where,deductions,visits
 ip=addr-c.CODE
 if ip in [0x360,0x54f]:
  where=ip;v.stopped=True;u.emu_stop();return
 if ip==0xff0:deductions+=1
 if ip==0x2df:
  v.set(0x789d,choices[visits]);visits+=1
 if (ip in calls and calls[ip][0]!=119):
  u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,route)
for fee,gold,frost,choices in itertools.product([100,170],[250,99999],[0,1],[[1],[0,1],[0,0,1]]):
 where=None;deductions=visits=0
 for addr,value in {0x7d59:gold&65535,0x7d5b:gold>>16,0x8b35:fee,0x8a73:frost,0x7cef:1}.items():v.set(addr,value)
 v.call(0x2b4)
 assert where==(0x54f if frost or choices[0] else 0x360)
 assert deductions==1 and visits==(len(choices) if frost else 1)
 assert v.get(0x7d59)+(v.get(0x7d5b)<<16)==gold-fee
 assert v.get(0x7cef)==1
print('24 original paid-route cases: cold mountain retries did not charge twice or advance the date.')
