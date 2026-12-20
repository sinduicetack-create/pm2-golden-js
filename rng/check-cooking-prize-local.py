"""Original cooking prize branches; presentation stubbed, record which inventory index is removed."""
from pathlib import Path
import itertools, importlib, os, sys
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_AX
v=c.Oracle(66)
imports={p-1:(m,n) for p,t,f,m,n in reloc(66) if t==3 and f==0 and m!=66}
ordered=[]
def hook(u,addr,size,_):
 ip=addr-c.CODE
 if ip not in imports:return
 if imports[ip]==(82,0x140c):
  arg=unpack('<H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),2))[0]
  ordered.append(arg)
 u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
v2=c.Oracle(7)
callers={p-1:(m,n) for p,t,f,m,n in reloc(7) if t==3 and f==0 and m!=7}
def gate(u,addr,size,_):
 ip=addr-c.CODE
 if ip==0x12f or ip==0x431:
  v2.stopped=True;u.emu_stop();return
 if ip in {0xfe,0x125}:
  u.reg_write(UC_X86_REG_IP,{0xfe:0x102,0x125:0x129}[ip]);return
 if ip in callers and callers[ip]==(82,0x1451):
  v2.set(0x7861,int(34 in bag))
  u.reg_write(UC_X86_REG_IP,ip+5)
v2.u.hook_add(UC_HOOK_CODE,gate)
for bag,stamina,sense,reject in itertools.product([[34],[16,34,35],[34,34]],[20,998],[30,999],[0,1]):
 for k,value in {0x7e85:len(bag),0x7d23:stamina,0x7d33:sense,0x789d:reject,0x8aa3:0}.items():v.set(k,value)
 for i,item in enumerate(bag):v.set(0x7e89+2*i,item)
 ordered.clear();v.call(0x27a)
 assert ordered==([] if reject else [bag.index(34)])
 assert (v.get(0x7d23),v.get(0x7d33),v.get(0x8aa3))==(stamina+(0 if reject else 50),sense,reject)
 if reject:
  ordered.clear();v.call(0x8f7)
  assert (v.get(0x7d23),v.get(0x7d33),ordered)==(stamina,sense+100,[bag.index(34)])
print('24 original cooking-prize choice flows; 12 delayed hatching flows.')

for pending,hatch,bag in itertools.product([0,1],[0,1],[[],[34]]):
 v2.set(0x8a8b,pending);v2.set(0x8aa3,hatch)
 v2.u.reg_write(UC_X86_REG_AX,0)
 got=v2.call(0xf6)
 assert got==(0x11 if pending else 0x12 if hatch and 34 in bag else 0)
 assert v2.get(0x8aa3)==(hatch if pending else 0)
print('8 original month-end priority combinations, including missing egg.')
