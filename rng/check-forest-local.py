"""Read-only original instructions. Stop at the next routine boundary; substitute only controlled draws and UI."""
import sys,os,importlib,json,subprocess
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_BP,UC_X86_REG_AX
m=n.Oracle(31)
e=n.Oracle(46)
helper=n.Oracle(13)
def raw(u,a,size,_):
 u.reg_write(UC_X86_REG_AX,roll)
 u.reg_write(UC_X86_REG_IP,0xdc4)
helper.u.hook_add(UC_HOOK_CODE,raw,begin=n.CODE+0xdbf,end=n.CODE+0xdbf)
def hook(u,a,size,v):
 ip=a-n.CODE
 if v==m:
  if ip in (0xcf0,0xd3a,0xde7,0xe16):
   if ip==0xe16:v.set(0x7861,0)
   return v.stop(u,a,size,None)
  if ip in (0xdae,0xdb2):u.reg_write(UC_X86_REG_IP,ip+3)
  if ip not in (0xd4f,0x398b):return
 else:
  if ip in (0xcfb,0xe54):
   if ip==0xcfb:v.set(0x7969,0)
   return v.stop(u,a,size,None)
  if ip not in (0xc7a,0x1b5e,0x1b74):return
 helper.call(0xdb2,1080)
 v.set(0x7861,helper.get(0x7861))
 u.reg_write(UC_X86_REG_IP,ip+5)
for v in (m,e):v.u.hook_add(UC_HOOK_CODE,hook,v)
cases=[]
for light,encounter in [(-1,-1),(-1,0),(-1,1),(0,-1),(1,-1),(0,0),(1,1),(-65536,-1),(65536,0)]:
 for count in (79,80,81):
  for sense in (0,49,50,149,150,249,250,399,400,999):
   for roll in (1,2,3,4,5,6,7,10,11,20,21,99,100):
    for off,x in [(0x4b2c,light),(0x4b0a,encounter)]:
     m.set(off,x&65535);m.set(off+2,(x>>16)&65535)
    m.set(0x4b78,count);m.set(0x7d33,sense)
    m.u.reg_write(UC_X86_REG_BP,0xee00)
    try:m.call(0xcae)
    except Exception:
     print(light,encounter,count,sense,roll,hex(m.u.reg_read(UC_X86_REG_IP)));raise
    code=m.get(0x7861)
    result=dict(code=code,steps=m.get(0x4b78))
    if light>=0 and encounter<0:result.update(timer=True,delay=m.get(0x4b0a))
    cases.append(['forestSignal',[light,encounter,count,sense],roll,result])
for roll in range(1,101):
 e.call(0xc72)
 cases.append(['forestPickup',[roll],roll,e.get(0x7969)])
for x,y in [(4,62),(40,16),(41,16),(53,49),(54,49),(41,57),(69,80),(70,80),(69,11),(85,28),(86,28),(99,53),(114,69),(115,70)]:
 for flag in (-1,0):
  for roll in range(1,8 if x>40 else 10):
   for off,val in [(0x9f27,x),(0x9f29,y),(0x9f2d,flag)]:e.set(off,val&65535)
   e.call(0x1a8c)
   cases.append(['forestOpponent',[x,y,flag],roll,e.get(0x9f35)])
# Run from the region return-code test until UI, battle, special event or light check.
b=n.Oracle(46)
def region(u,a,size,_):
 global branch
 ip=a-n.CODE
 if ip in (0x151,0x2bc,0x37d,0x4a3,0x3dc,0x529):
  branch={0x151:'terrain',0x2bc:'menu',0x37d:'pickup',0x4a3:'light',
          0x3dc:'enemy:'+str(b.get(0x9f35)),0x529:'event:'+str(b.get(0x9f37))}[ip]
  return b.stop(u,a,size,None)
 if ip in (0x3bd,0x1b5e,0x1b74,0x1bee):
  value=gate if ip==0x3bd else b.get(0x9f4f) if ip==0x1bee else 1
  draws.append(value)
  b.set(0x7861,value);b.set(0x7c93,value)
  u.reg_write(UC_X86_REG_IP,ip+5)
b.u.hook_add(UC_HOOK_CODE,region)
for x,y in [(4,62),(49,35),(62,46),(106,11),(119,56),(184,86),(166,39),(181,66),(145,8),(52,58),(97,45),(69,28)]:
 for flag in (-1,0):
  for code in (1,2,3,4,5,99,1080):
   for phase,gate,block,second in [(1,1,0,0),(2,2,0,0),(3,1,0,0),(4,2,0,0),(1,1,1,0),(1,2,0,1)]:
    for off,val in [(0x7861,code),(0x9f27,x),(0x9f29,y),(0x9f2d,flag),(0x9c1f,phase),(0x7c97,block),(0x7c99,second)]:b.set(off,val&65535)
    draws=[];branch=None
    b.call(0x147)
    state=dict(x=x,y=y,areaFlag=flag,phase=phase,blocked=block,secondaryBlocked=second)
    cases.append(['forestBranch',[code,state],draws,branch])
    if code==99 and not second and phase==2:
     cases.append(['forestPool',[x,y,flag],1,[b.get(0x9f3b+2*i) for i in range(b.get(0x9f4f))]])
w=n.Oracle(119)
for wallet in (0,65535,99949,99950,99999):
 for gold in (1,25,50):
  w.set(0x7d59,wallet&65535);w.set(0x7d5b,wallet>>16)
  w.call(0xfb9,gold)
  cases.append(['forestGold',[wallet,gold],0,w.get(0x7d59)+65536*w.get(0x7d5b)])
t=n.Oracle(46)
def terrain(u,a,size,_):
 global handler
 ip=a-n.CODE
 if ip in (0x17b,0x20b,0x122c,0x12c8,0x134b,0x13dc,0x1479,0x14f4,0x1547,0x1571,0x1639):
  handler=format(ip,'04X')
  return t.stop(u,a,size,None)
t.u.hook_add(UC_HOOK_CODE,terrain)
for x,y in [(5,36),(1,60),(106,83),(119,80),(164,24),(100,55),(75,25),(53,49),(112,34),(114,12)]:
 for dx in range(-1,5):
  for dy in range(-1,6):
   handler=None
   t.set(0x9f27,x+dx);t.set(0x9f29,y+dy)
   t.call(0x151)
   cases.append(['forestTerrain',[x+dx,y+dy],0,handler])
# 46:172C. Skip audiovisual calls, stop at the wallet call or item handler.
c=n.Oracle(46)
def chest(u,a,size,_):
 global award
 ip=a-n.CODE
 if ip in (0x1845,0x1a26,0x17e3):
  if ip==0x1845:award=2
  if ip==0x1a26:
   award=c.get(0x7875)
   assert c.get(0x7d05+2*award)==1
   cases.append(['chestAmount',[award],0,c.get(0x9d33)])
  return c.stop(u,a,size,None)
 if ip in (0x1752,0x175a,0x19a5,0x19ad,0x19b3,0x19de,0x19e8,0x19f6,0x1a0a,0x1a1a):
  u.reg_write(UC_X86_REG_IP,ip+5)
c.u.hook_add(UC_HOOK_CODE,chest)
for x,y in [(x,y) for x in range(68,76) for y in (20,21,22)]+[(x,y) for x in range(108,113) for y in (54,55,56)]:
 for heading,dx,dy in [(0,0,0),(1,0,-1),(2,-1,0),(3,1,-1)]:
  for opened in ([],[2],[1],[3],[1,3]):
   for off,val in [(0x9f27,x),(0x9f29,y),(0x9f2b,heading),(0x9f2f,dx),(0x9f31,dy),(0x7d09,int(2 in opened)),(0x7d07,int(1 in opened)),(0x7d0b,int(3 in opened))]:c.set(off,val&65535)
   award=0
   c.call(0x172c)
   cases.append(['forestChest',[x,y,heading,dx,dy,opened],0,award])
from unicorn.x86_const import UC_X86_REG_SP
import struct
anim=n.Oracle(31)
def animate(u,a,size,_):
 ip=a-n.CODE
 if ip==0x2266:
  # Skip initialization of intermediate display frames, consume two far pointers.
  u.reg_write(UC_X86_REG_SP,u.reg_read(UC_X86_REG_SP)+8)
  u.reg_write(UC_X86_REG_IP,0x226b)
 elif size==3 and u.mem_read(a,1)[0]==0xe8:
  target=ip+3+struct.unpack('<h',u.mem_read(a+1,2))[0]
  if target in (0x11b,0xb28):
   u.reg_write(UC_X86_REG_SP,u.reg_read(UC_X86_REG_SP)+2)
   u.reg_write(UC_X86_REG_IP,ip+3)
anim.u.hook_add(UC_HOOK_CODE,animate)
# Branch on native capacity, stop at the item transfer call or failed-open redraw.
item=n.Oracle(46)
def inventory(u,a,size,_):
 global received
 ip=a-n.CODE
 if ip in (0x1a82,0x18f7):
  if ip==0x1a82:
   received=struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),2))[0]
  assert item.get(0x7d09)==int(bool(received))
  return item.stop(u,a,size,None)
 if u.mem_read(a,1)[0]==0x9a:u.reg_write(UC_X86_REG_IP,ip+5)
item.u.hook_add(UC_HOOK_CODE,inventory)
for limit in (1,10,50):
 for count in (0,limit-1,limit,limit+1):
  received=0
  item.set(0x7e85,count);item.set(0x7e87,limit);item.set(0x7d09,0)
  item.call(0x1845)
  cases.append(['chestItem',[count,limit],0,received])
portal=n.Oracle(46)
def passage(u,a,size,_):
 global dest
 ip=a-n.CODE
 if ip in (0x12a8,0x132b,0x13af,0x1459,0x14dc,0x150c,0x155f,0x1589):
  dest=list(struct.unpack('<4H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),8)))
  for off,val in zip((0x4b16,0x4b18,0x4b1a,0x4b1c),dest):anim.set(off,val)
 if ip in (0x12b2,0x1335,0x13b9,0x1463):
  anim.call(0x29d9,struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),2))[0])
 if ip in (0x12ba,0x133d,0x13c1,0x146b,0x14e6,0x1516,0x1569,0x1593):
  anim.call(0x224b,struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),2))[0])
  return portal.stop(u,a,size,None)
 if u.mem_read(a,1)[0]==0x9a:u.reg_write(UC_X86_REG_IP,ip+5)
portal.u.hook_add(UC_HOOK_CODE,passage)
for x,y in [(107,84),(121,80),(164,25),(101,56),(76,26),(54,49),(112,34),(114,13)]:
 dest=None
 portal.set(0x9f27,x);portal.set(0x9f29,y)
 for facing in range(4):
  anim.set(0x4b1e,facing)
  portal.call(0x10f4)
  landing=dict(zip(('cameraX','cameraY','column','row','facing'),[anim.get(i) for i in range(0x4b16,0x4b20,2)]))
  cases.append(['forestLanding',[x,y,facing],0,landing])
 assert dest
 cases.append(['forestPassage',[x,y],0,dest])
# Observe actual region return and follow the main switch to the next far call.
from unicorn.x86_const import UC_X86_REG_SI
from rel import reloc
from ne import b as binary,seg
routes=n.Oracle(46)
main=n.Oracle(5)
targets={i-1:(m,k) for i,t,f,m,k in reloc(5) if i and binary[seg[5][0]+i-1]==0x9a}
def capture_code(u,a,size,_):
 global code
 code=u.reg_read(UC_X86_REG_AX)
 routes.stop(u,a,size,None)
def capture_call(u,a,size,_):
 global observed
 ip=a-n.CODE
 if ip not in targets:return
 dest,offset=targets[ip]
 arg=struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),2))[0] if dest in (50,51) else None
 observed=[code,dest,offset,arg]
 main.stop(u,a,size,None)
routes.u.hook_add(UC_HOOK_CODE,capture_code,begin=n.CODE+0x810,end=n.CODE+0x810)
main.u.hook_add(UC_HOOK_CODE,capture_call)
for kind,entry,field,ids in [('enemy',0x412,0x9f35,range(1,10)),('event',0x55f,0x9f37,range(1,26)),('story',0x6e0,0x9f39,[29,31])]:
 for ident in ids:
  code=observed=None
  routes.set(field,ident)
  routes.call(entry)
  assert code
  main.u.reg_write(UC_X86_REG_SI,code)
  main.call(0x2a3)
  assert observed
  cases.append(['forestRoute',[kind,ident],0,observed])
# Run setup, original dialogue selection and return. Stop before attack effects.
person=n.Oracle(50)
def dialogue(u,a,size,_):
 ip=a-n.CODE
 if ip in (0x9b6,0x4f3):
  result['exit']=u.reg_read(UC_X86_REG_AX) if ip==0x9b6 else None
  return person.stop(u,a,size,None)
 if ip==0x349:person.set(0x789d,action)
 if ip==0x328:
  result['name']=person.get(0x9cb9)
  result['base']=person.get(0x62a2)
 if ip in (0x328,0x3d5,0x4ac):
  ptr=struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP)+8,2))[0]
  start=seg[50][0]+result['base']
  assert result['base']<=ptr<0x32d7
  result['intro' if ip==0x328 else 'reply']=binary[start:seg[50][0]+ptr].count(bytes([0]))
 if size==5 and u.mem_read(a,1)[0]==0x9a:
  if 0x32f4<=ip<0x4078:person.set(0x7861,roll)
  if ip==0xe5d:person.set(0x7c93,1)
  u.reg_write(UC_X86_REG_IP,ip+5)
person.u.hook_add(UC_HOOK_CODE,dialogue)
for ident in range(1,10):
 for phase in range(1,5):
  for action in range(3):
   for roll in range(1,4):
    result=dict(reply=None)
    person.set(0x7863,0);person.set(0x787b,phase)
    person.call(0x13e,ident)
    cases.append(['encounterChoice',[ident,phase,action,roll],0,result])
    east=result.copy()
    result=dict(reply=None)
    person.set(0x7863,2);person.set(0x787b,phase)
    person.call(0x13e,ident)
    assert result==dict(east,exit=0x58 if east.get('exit')==0x56 else east.get('exit'))

# Separate attack probe. Do not enter combat or award loot.
# Execute the pickup from the first roll through wallet/slot effects.
pickup=n.Oracle(46)
def pickup_hook(u,a,size,_):
 ip=a-n.CODE
 if size!=5 or u.mem_read(a,1)[0]!=0x9a:return
 if ip in (0xc7a,0xd74):
  pickup.set(0x7861,roll if ip==0xc7a else amount)
 if ip==0xd84:w.call(0xfb9,amount)
 u.reg_write(UC_X86_REG_IP,ip+5)
def add_slot(u,a,size,_):
 appended.append(pickup.get(0x7969))
pickup.u.hook_add(UC_HOOK_CODE,pickup_hook)
pickup.u.hook_add(UC_HOOK_CODE,add_slot,begin=n.CODE+0x1a60,end=n.CODE+0x1a60)
for roll,item in [(1,26),(4,26),(5,42),(9,42),(10,17),(19,17),(20,16),(39,16),(40,0),(100,0)]:
 for gold in (400,99999):
  for used in (0,49,50):
   for amount in ([0] if item else [1,50]):
    pickup.set(0x7e85,used);pickup.set(0x7e87,50)
    w.set(0x7d59,gold&65535);w.set(0x7d5b,gold>>16)
    appended=[]
    pickup.call(0xc72)
    assert len(appended)<=1
    after=w.get(0x7d59)+65536*w.get(0x7d5b)
    cases.append(['forestPickupAward',[gold,used,item,amount],0,dict(gold=after,item=appended[0] if appended else 0)])

attack=n.Oracle(50)
def gate50(u,a,size,_):
 global outcome
 ip=a-n.CODE
 if ip in (0x646,0x769):
  outcome=dict(branch='fight' if ip==0x646 else 'flee',morality=attack.get(0x7d2d),
               faith=attack.get(0x7d2f),sin=attack.get(0x7d31),count=attack.get(0x8ab1))
  return attack.stop(u,a,size,None)
 if size==5 and u.mem_read(a,1)[0]==0x9a:
  if ip==0x349:attack.set(0x789d,2)
  if ip==0xe5d:attack.set(0x7c93,threshold if struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP)+8,2))[0] in (0x3782,0x3c1b,0x3f22) else 0)
  if 0x32f4<=ip<0x4078:attack.set(0x7861,1)
  if ip==0x60a:attack.set(0x7c93,r)
  u.reg_write(UC_X86_REG_IP,ip+5)
attack.u.hook_add(UC_HOOK_CODE,gate50)
for ident,threshold in [(i,0) for i in range(1,10)]+[(4,1),(4,51),(7,101),(9,61)]:
 for r in (1,39,40,41,49,50,51,54,55,56,99,100):
  for moral,faith,sin,count in [(0,0,0,0),(15,10,20,1),(30,60,80,2)]:
   for off,val in [(0x7d2d,moral),(0x7d2f,faith),(0x7d31,sin),(0x8ab1,count)]:attack.set(off,val)
   outcome=None
   attack.call(0x13e,ident)
   cases.append(['attackGate',[ident,r,moral,faith,sin,count,threshold],0,outcome])
js="""const f=require('./rng/forest-events.cjs'),a=require('node:assert/strict')
f.attackGate=require("./rng/forest-attack-study.cjs").attackGate
const cases=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [key,args,r,result] of cases){
 let i=0
 const actual=f[key](...args,n=>Array.isArray(r)?r[i++]:r)
 a.deepEqual(actual,result,JSON.stringify([key,args,r,result]))
 if(Array.isArray(r))a.equal(i,r.length)
}
console.log('Native isolated matches:',cases.length)"""
subprocess.run(['node','-e',js],input=json.dumps(cases),text=True,cwd=root,check=True)
