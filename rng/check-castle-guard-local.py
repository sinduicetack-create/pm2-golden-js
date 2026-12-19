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

for talk in (0,39,40,41,100):
 for social in (0,1,14,15,16,999):
  v=a.Oracle(segment)
  for k,value in [(0x7d4f,talk),(0x7d3b,social),(0x7d33,20),(0x8b99,0)]:
   v.set(k,value)
  v.u.hook_add(UC_HOOK_CODE,side_effect);v.call(0x235b)
  assert v.get(0x7d33)==20+(15 if talk>=40 else 0)
  assert v.get(0x7d3b)==social-(min(15,social) if talk>=40 else 0)
print('30 original near-guard interactions verified')
for manners in (94,95,100):
 for score in (0,10,500,999):
  for prior in (0,299,300):
   v=a.Oracle(segment)
   for k,value in [(0x7d4b,manners),(0x7d37,score),(0x7dd1,prior),(0x32ae,0),(0x32b0,0),(0x8b99,0)]:
    v.set(k,value)
   v.u.hook_add(UC_HOOK_CODE,side_effect);v.call(0x1f74)
   expected=0 if manners<95 else min(score//10,150,300-prior)
   assert v.get(0x7dd1)==prior+expected
print('36 original jester interactions verified')

# Run the original cast menu selector only. Stub the GUI picker and stop
# at the common branch target with its selected menu/resource pointer.
picker_calls={}
for i,t,f,m,n in reloc(segment):
 if (t,f,m,n)==(3,0,22,30):picker_calls[i-1]=True
for month,day,visits,label in [(1,30,2,0x188),(1,30,3,0x1b9),(1,31,2,0x1e5),(1,31,3,0x21f),(2,1,2,0x188)]:
 v=a.Oracle(segment);seen=[]
 for k,value in [(0x7ceb,month),(0x7cef,day),(0x89f7,visits),(0x789d,8)]:v.set(k,value)
 def menu(u,addr,size,_):
  ip=addr-a.CODE
  if ip==0x4f6:v.stopped=True;u.emu_stop();return
  if ip in picker_calls:
   from unicorn.x86_const import UC_X86_REG_SP
   sp=u.reg_read(UC_X86_REG_SP)
   from struct import unpack
   seen.append(unpack('<H',u.mem_read(a.STACK+sp,2))[0])
  if ip in extern:u.reg_write(UC_X86_REG_IP,ip+5)
 v.u.hook_add(UC_HOOK_CODE,menu)
 v.call(0x488)
 assert seen==[label],(month,day,visits,seen)
 assert v.get(0x789d)==(9 if label==0x21f else 8)
print('Original castle roster confirmed at Jan 30 / Jan 31 / Feb 1 and visits 2 / 3')

# Officer accepts/rejects reunion; jester home counter belongs to segment 63.
b77,n77,_=seg[77]
assert b[b77+6:b77+10]==bytes.fromhex('ff 06 3f 8a')
assert b[seg[63][0]+6:seg[63][0]+10]==bytes.fromhex('ff 06 f7 89')
offs={i-1:(t,f,m,n) for i,t,f,m,n in reloc(77) if b[b77+i-1]==0x9a and not(f==0 and m==77)}
for prior in (0,1,2,7):
 for choice in (0,1):
  v=a.Oracle(77)
  for k,value in [(0x8a3f,prior),(0x89f7,2),(0x8a63,80),(0x7ceb,1),(0x7cef,31)]:
   v.set(k,value)
  def officer(u,addr,size,_):
   ip=addr-a.CODE;dst=offs.get(ip)
   if dst:
    if dst==(3,0,22,30):v.set(0x789d,choice)
    u.reg_write(UC_X86_REG_IP,ip+5)
  v.u.hook_add(UC_HOOK_CODE,officer);v.call(0)
  assert v.get(0x8a3f)==prior+1 and v.get(0x89f7)==2
  assert v.get(0x8a63)==80+(12 if choice==0 else 0)
  assert (v.get(0x7ceb),v.get(0x7cef))==(1,31)
print('Officer count independent of jester count; agree +12, decline +0')

# Probe only the lower-priority portion of the original month dispatcher.
for knight in (0,6,7,8,13,14,15,20,21,22,40):
 for visits in (0,1,2,3,4):
  v=a.Oracle(7);out=[]
  v.set(0x8927,knight);v.set(0x89f7,visits)
  def jester_gate(u,addr,size,_):
   ip=addr-a.CODE
   if ip in (0x322,0x32d):
    out.append(ip==0x322);v.stopped=True;u.emu_stop()
  v.u.hook_add(UC_HOOK_CODE,jester_gate);v.call(0x2f2)
  assert out==[visits<3 and knight>=7*(visits+1)],(knight,visits,out)
v=a.Oracle(63)
b63,n63,_=seg[63]
links63={i-1 for i,t,f,m,n in reloc(63) if b[b63+i-1]==0x9a and not(f==0 and m==63)}
def gift(u,addr,size,_):
 ip=addr-a.CODE
 if ip in links63:u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,gift);v.call(0xc3c)
assert v.get(0x7969)==38
print('55 original lower-priority jester gates and royal harp item 38 verified')
