from pathlib import Path
from itertools import product
from struct import pack,unpack
import os,sys,importlib,json
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
a,_n,_f=c.seg[1]
def wallet_vm():
 w=c.Oracle(119)
 w.u.mem_write(0x50000,c.b[a:a+_n])
 for pos,t,f,m,val in c.reloc(119):
  if (t,f,m)==(3,0,1) and val in (902,956):
   w.u.mem_write(c.CODE+pos,pack('<HH',val,0x5000))
 return w
w=wallet_vm()
def balance():
 return (w.get(0x7d59)+(w.get(0x7d5b)<<16))
def trace(seg,begin,init,yes,bal):
 v=c.Oracle(seg)
 for at,x in init.items():v.set(at,x)
 w.set(0x7d59,bal&65535);w.set(0x7d5b,(bal>>16)&65535)
 far={i-1:(m,n) for i,t,f,m,n in c.reloc(seg) if (t,f)==(3,0) and m!=seg}
 notes=[]; media=[]; payments=[]; bags=[]; argsCalls=[]; choices=[]; jumps=[]
 def hook(u,addr,size,_):
  ip=addr-c.CODE
  if ip in (0x6ba,0xff0,0x1947,0x16f9,0x1712,0x1cdd,0x0fb7,0x11de):jumps.append(ip)
  t=far.get(ip)
  if not t:return
  sp=u.reg_read(UC_X86_REG_SP)
  args=unpack('<8H',u.mem_read(c.STACK+sp,16))
  if t in [(13,0xdb2),(13,0xdcc),(13,0xdf2)]:raise AssertionError((seg,ip,t))
  if t==(22,0x1e):
   choices.append(args[0]);v.set(0x789d,0 if yes else 1)
  if t==(1,0x1f47):
   notes.append(args[2]);argsCalls.append([ip,list(args[2:7])])
  if t==(10,0x2604) and args[1]!=0x95bb:notes.append(args[1])
  if t==(10,0x008b):media.append([ip,*t,args[0]]) # resource ID
  if t[0] in (5,29,30,32):media.append([ip,*t,*args[:4]])
  if t==(119,0x0fb9):
   payments.append(args[0]);w.call(0xfb9,args[0])
  if t==(82,0x1423):bags.append(list(args[:7]));v.set(0x7861,0)
  u.reg_write(UC_X86_REG_IP,ip+5)
 v.u.hook_add(UC_HOOK_CODE,hook)
 v.call(begin)
 out={f'{k:04x}':v.get(k) for k in (0x8a27,0x8b53,0x8b33,0x8b9d,0x8a0f,0x8b3f,0x7d2d,0x7d29,0x8a65,0x98e9)}
 return dict(end=out,notes=notes,textParams=argsCalls,choices=choices,wallet=balance(),payments=payments,media=media,bags=bags,jumps=jumps)
out={'elder':[],'proposal':[],'carry':[]}
for age,visits,charm,gift,bust,bagRoom,yes in product((14,15,18),(0,1),(99,100,999),(0,1),range(4),(0,1),(False,True)):
 init={0x7d91:age,0x8a27:visits,0x7d2b:charm,0x8b9d:gift,0x8a5f:bust,0x8b53:0,0x8b33:0,
       0x7e85:10-bagRoom,0x7e87:10,0x98e9:0,0x8b99:0}
 r=trace(73,0x37b,init,yes,99050)
 state=r['end']
 repeat=age>=15 and visits>0
 offered=repeat and charm>=100 and gift==0 and bagRoom>0
 granted=offered and yes
 assert state['8a27']==visits+1 and state['8b53']==1 and state['8b33']==(age>=15)
 assert state['8b9d']==(gift or granted)
 assert r['choices']==([0x9ef] if offered else [])
 cash=repeat and not (charm>=100 and gift and bust==0)
 assert r['payments']==([charm] if cash else []) and r['wallet']==min(99999,99050+(charm if cash else 0)),(age,visits,charm,gift,bust,bagRoom,yes,r["payments"],r["wallet"])
 assert bool(r['bags'])==bool(granted)
 if granted:assert r['bags']==[[53,1200,3000,0x1c79,c.CODE>>4,0x1c84,c.CODE>>4]]
 out['elder'].append(dict(age=age,visits=visits,charm=charm,gift=gift,bust=bust,room=bagRoom,yes=yes,trace=r))
# Actual add helper, avoid copying/display of strings but execute writes and available-space gate.
for count,cap in (((0,1),(9,10),(10,10),(11,10))):
 v=c.Oracle(12);v.set(0x7e85,count);v.set(0x7e87,cap)
 def inventory(u,addr,size,_):
  if addr-c.CODE in (0x0d73,0x0d8e,0x0d9f):
   u.reg_write(UC_X86_REG_IP,addr-c.CODE+5)
 v.u.hook_add(UC_HOOK_CODE,inventory)
 rc=v.call(0xd20,53,1200,3000,0,0,0,0)
 assert rc==(count>=cap)
 if not rc:
  assert [v.get(x+2*count) for x in (0x7e89,0x7eed,0x7f51)]==[53,1200,3000]
 assert v.get(0x7e85)==count+(count<cap)
 out['carry'].append([count,cap,rc])
# Isolate proposal scene script by segment, with original conditional result and mature story gate.
for yes,moral,relation,gold in product((False,True),(0,29,30,200),(0,19,20,99,100),(0,98000)):
 r=trace(67,0x0000,{0x8a0f:0,0x8b3f:0,0x7d2d:moral,0x8a65:relation,0x7d29:85,0x8b99:0},yes,gold)
 assert r['choices']==[0x623] and r['end']['8a0f']==1
 assert r['end']['8b3f']==yes
 assert r['wallet']==(min(99999,gold+10000) if yes else gold)
 assert r['end']['7d2d']==(max(0,moral-30) if yes else moral)
 assert r['end']['8a65']==(max(0,relation-20) if yes else min(100,relation+10))
 assert r['end']['7d29']==(85 if yes else 90)
 out['proposal'].append(dict(yes=yes,moral=moral,relation=relation,gold=gold,trace=r))
registry=json.loads((root/'rng'/'western-fixed-scenes.json').read_text(encoding='utf-8'))
def take(gift,bust,yes):
 return next(row['trace']['notes'] for row in out['elder'] if [row[k] for k in ['age','visits','charm','gift','bust','room','yes']]==[15,1,100,gift,bust,1,yes])
assert registry['elder']=={'intro':take(0,0,False)[:6],'decline':take(0,0,False)[6:],
 'accept':[take(0,b,True)[6:] for b in range(4)],'later':[take(1,b,False) for b in range(4)]}
assert registry['proposal']=={'intro':next(a['trace']['notes'][:31] for a in out['proposal'] if a['yes']),
 **{label:next(a['trace']['notes'][31:] for a in out['proposal'] if a['yes']==yes) for label,yes in [('accept',True),('decline',False)]}}
print({k:len(v) for k,v in out.items()})
