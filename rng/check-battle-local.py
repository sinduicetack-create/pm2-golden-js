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
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP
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
js="""const f=require('./rng/forest-attack-study.cjs'),a=require('node:assert/strict')
const cases=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [key,args,rolls,expected] of cases){
 const actual=f[key](...args,n=>{const [b,v]=rolls.shift();a.equal(n,b);return v})
 a.deepEqual(actual,expected,JSON.stringify([key,args,actual,expected]))
 a.equal(rolls.length,0)
}
console.log('Battle isolated matches:',cases.length)"""
subprocess.run(['node','-e',js],input=json.dumps(cases),text=True,cwd=root,check=True)
