# Compare original guard dialogue logic, without drawing or audio.
import importlib,os,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from ne import b,seg
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP
segment=16
base,size,_=seg[segment]
extern={i-1 for i,t,f,m,n in reloc(segment) if b[base+i-1]==0x9a and not(f==0 and m==segment)}
count=0
for manners in (0,9,10,20,100):
 for temperament in (0,4,5,15,76,999):
  for relation in (0,10,27,29,30,31):
   v=a.Oracle(segment)
   v.set(0x7d4b,manners);v.set(0x7d29,temperament);v.set(0x7dc3,relation)
   v.set(0x32ae,0);v.set(0x32b0,0);v.set(0x8917,0)
   def side_effect(u,addr,size,_):
    ip=addr-a.CODE
    if ip in extern:u.reg_write(UC_X86_REG_IP,ip+5)
   v.u.hook_add(UC_HOOK_CODE,side_effect)
   v.call(0x6a1)
   expected=0 if manners<10 or relation>=30 else min(temperament//5,15,30-relation)
   assert v.get(0x7dc3)==relation+expected,(manners,temperament,relation,v.get(0x7dc3),expected)
   assert v.get(0x8917)==int(manners>=10)
   count+=1
assert (0x2dd,3,0,12,0x1cca) in reloc(segment)
assert b[base+0x2da:base+0x2dd]==bytes.fromhex('6a 09 9a')
print(count,'original guard branches checked; castle entry requests G09')

# The same isolated setup covers the regular path in six additional audiences.
visitors=[
 ('general',0xa5a,30,0x7d29,8,25,50,0x7dc5),
 ('minister',0xd87,50,0x7d2b,5,50,100,0x7dc7),
 ('bishop',0x10e2,70,0x7d27,10,60,120,0x7dc9),
 ('favorite',0x1422,80,0x7d2f,10,60,120,0x7dcb),
 ('queen',0x1811,85,0x7d4f,10,60,120,0x7dcd),
 ('king',0x1bc9,90,0x7d55,10,80,160,0x7dcf)
]
for name,entry,gate,word,divisor,per_visit,cap,relation in visitors:
 for manners in (gate-1,gate,100):
  for stat in (0,divisor-1,divisor,divisor*6,999):
   for prior in (0,cap-1,cap,cap+1):
    v=a.Oracle(segment)
    for k,value in [(word,stat),(0x7d4b,manners),(relation,prior),(0x32ae,0),(0x32b0,0),(0x8b99,0)]:
     v.set(k,value)
    v.u.hook_add(UC_HOOK_CODE,side_effect);v.call(entry)
    expected=0 if manners<gate or prior>=cap else min(stat//divisor,per_visit,cap-prior)
    assert v.get(relation)==prior+expected,(name,manners,stat,prior,v.get(relation),expected)
 print(name,'60 original ordinary audience branches verified')
