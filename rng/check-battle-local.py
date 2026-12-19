"""Run isolated decision points using the private original. No files written."""
import sys, os, importlib, json, subprocess, struct
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX, UC_X86_REG_IP, UC_X86_REG_SP
m=n.Oracle(50)
w=n.Oracle(119)
cases=[]
def stack(u,offset=0):
 return struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP)+offset,2))[0]
def observe(u,a,size,_):
 ip=a-n.CODE
 if ip==0x943:return m.stop(u,a,size,None)
 if size!=5 or u.mem_read(a,1)[0]!=0x9a:return
 if ip==0xe5d:
  # 0E3E returns through these nine sites only for the amount.
  m.set(0x7c93,amount if stack(u,8) in (0x3387,0x34fb,0x363a,0x37b7,0x392a,0x3ac7,0x3c51,0x3dce,0x3f58) else 0)
 elif 0x32f4<=ip<0x4078:m.set(0x7861,1)
 elif ip in (0x84b,0x134a):
  paid.append(stack(u))
  w.call(0xfb9,stack(u))
 elif ip in (0x8b5,0x1460):items.append(stack(u))
 elif ip in (0x871,0x1361,0x1af5,0x1d8b,0x1dbe):
  bounds.append(stack(u))
  m.set(0x7c93,rolls[len(bounds)-1])
 u.reg_write(UC_X86_REG_IP,ip+5)
m.u.hook_add(UC_HOOK_CODE,observe)
for ident,maximum in enumerate((51,101,31,81,1001,51,51,51,51),1):
 for amount in (0,1,maximum):
  m.set(0x9ce9,0);m.set(0x9cf7,0)
  m.call(0x32d7,ident)
  for route in ('win','retreat'):
   for gold in (100,99998):
    for bags in (49,50):
     for roll in (1,25,26,100):
      paid=[];items=[];bounds=[];rolls=[roll]
      w.set(0x7d59,gold&65535);w.set(0x7d5b,gold>>16)
      m.set(0x7e85,bags);m.set(0x7e87,50)
      m.call(0x12fd if route=='win' else 0x769)
      assert len(paid)==1 and len(items)<=1 and bounds in ([],[100])
      cases.append(['spoils',[ident,route,gold,bags,amount,roll],[],dict(amount=paid[0],gold=w.get(0x7d59)+65536*w.get(0x7d5b),draws=len(bounds),item=items[0] if items else 0)])
for side,entry,hp,res,dmg in [('player',0x1d4f,0x7db7,0x7dbb,0x9c95),('opponent',0x1abb,0x9cab,0x9cd5,0x9c97)]:
 for h,r in [(40,5),(40,0),(10,30)]:
  for damage in (0,4,5,10,40,41):
   for first in (1,10,11,30):
    for second in (49,50,51):
     for off,v in [(hp,h),(res,r),(dmg,damage),(0x9cd7,50),(0x9c93,0)]:m.set(off,v)
     rolls=[first,second];bounds=[]
     m.call(entry)
     cases.append(['hitResult',[side,h,r,damage,50],list(zip(bounds,rolls)),dict(hp=m.get(hp),resolve=m.get(res),status=m.get(0x9c93),draws=len(bounds))])
# Compare randomized opponent profiles and the player's physical/magic actions.
fighter=n.Oracle(50)
variance=n.Oracle(13)
def sample(maximum):
 v=[1,1+maximum//2,maximum][band]
 stream.append([maximum,v])
 return v
def variance_hook(u,a,size,_):
 u.reg_write(UC_X86_REG_AX,sample(stack(u)+1)-1)
 u.reg_write(UC_X86_REG_IP,0xe30)
variance.u.hook_add(UC_HOOK_CODE,variance_hook,begin=n.CODE+0xe2b,end=n.CODE+0xe2b)
def fight_hook(u,a,size,_):
 ip=a-n.CODE
 if size!=5 or u.mem_read(a,1)[0]!=0x9a:return
 if ip==0xe5d:fighter.set(0x7c93,sample(stack(u)+1)-1)
 if ip==0x150c:fighter.set(0x789d,spell)
 if ip in (0x2161,0x2183,0x21b1):
  variance.call(0xe0c,stack(u),stack(u,2))
  fighter.set(0x7861,variance.get(0x7861))
 if ip==0x18c6:fighter.set(0x7c93,sample(100))
 if 0x32f4<=ip<0x4078:fighter.set(0x7861,1)
 u.reg_write(UC_X86_REG_IP,ip+5)
fighter.u.hook_add(UC_HOOK_CODE,fight_hook)
for band in range(3):
 for ident in range(1,10):
  stream=[]
  fighter.call(0x32d7,ident)
  fields=['skill','attack','defence','magic','ward','resolve','escape','critical','hp','amount']
  foe=dict(zip(fields,[fighter.get(x) for x in (0x9cc3,0x9cc5,0x9cc7,0x9ccf,0x9cd3,0x9cd5,0x9cd7,0x9cd9,0x9cdb,0x9cdf)]))
  assert fighter.get(0x9cdd)==0
  cases.append(['opponent',[ident],stream,foe])
  for spell in (0,1):
   for skill,power in [(0,10),(40,10),(90,40),(100,100),(460,610)]:
    stream=[]
    for off,v in [(0x7d3f,skill),(0x7d41,power),(0x7d45,skill),(0x7d47,power),(0x7db9,20),(0x9ca1,3),(0x9cab,3000),(0x9cd5,3000),(0x9c97,0)]:fighter.set(off,v)
    fighter.call(0x1502)
    hit=fighter.get(0x9c9f)==1
    hero=dict(skill=skill,magic=skill,attack=power,power=power,critical=3)
    cases.append(['strike',[hero,foe,bool(spell)],stream,dict(hit=hit,critical=hit and fighter.get(0x9ca3)==1,damage=3000-fighter.get(0x9cab))])
js="""const f=require('./rng/forest-attack-study.cjs'),a=require('node:assert/strict')
const cases=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [key,args,rolls,expected] of cases){
 const actual=f[key](...args,n=>{const [b,v]=rolls.shift();a.equal(n,b);return v})
 a.deepEqual(actual,expected,JSON.stringify([key,args,actual,expected]))
 a.equal(rolls.length,0,JSON.stringify([key,args,rolls]))
}
console.log('Battle isolated matches:',cases.length)"""
subprocess.run(['node','-e',js],input=json.dumps(cases),text=True,cwd=root,check=True)
