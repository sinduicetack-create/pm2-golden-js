"""Original 14:0CB1 medicine and all four pickup dispatchers."""
from pathlib import Path
import importlib,itertools,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]; study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
from struct import unpack
o=n.Oracle(14)
def potion(u,a,z,_):
 ip=a-n.CODE
 if ip==0xcb9:
  assert unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),2))[0]==50
  o.set(0x7c93,roll);u.reg_write(UC_X86_REG_IP,ip+5)
o.u.hook_add(UC_HOOK_CODE,potion)
heals=[]
for maxHp,hp,roll in itertools.product([1,10,30,100],[0,1,30,100],[1,24,50]):
 if hp>maxHp:continue
 o.set(0x7db3,maxHp);o.set(0x7db7,hp);o.call(0xcb1)
 heals.append([[maxHp,hp,roll],[o.get(0x7db7),o.get(0x328e)]])
picks=[]
for seg,start,entries in [
 (46,0xc72,[0xcfb,0xfe8,0x1024,0x1063,0x10a3]),(47,0xc74,[0xcfd,0xfea,0x1026,0x1065,0x10a5]),
 (48,0xc72,[0xcfb,0xfe8,0x1024,0x1063,0x10a3]),(49,0xd30,[0xdb9,0x10a6,0x10e2,0x1121,0x1161])]:
 q=n.Oracle(seg)
 def pick(u,a,z,_):
  ip=a-n.CODE
  if ip==start+8:q.set(0x7861,roll);u.reg_write(UC_X86_REG_IP,ip+5)
  elif ip in entries:
   seen.append([0,16,17,42,26][entries.index(ip)])
   q.stop(u,a,z,None)
 q.u.hook_add(UC_HOOK_CODE,pick)
 for roll in range(1,101):
  seen=[];q.call(start);assert len(seen)==1
  picks.append([seg,roll,seen[0]])
js="""const a=require('node:assert/strict'),F=require('./rng/forest-events.cjs'),M=require('./rng/forest-attack-study.cjs'),[heal,pick]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [[maxHp,hp,n],expected] of heal){const r=M.expeditionMedicine({hp,maxHp},m=>{a.equal(m,50);return n});a.deepEqual([r.hp,r.gained],expected)}
for(const [seg,n,item] of pick){const r=F.forestPickupResult(m=>m===100?n:50);a.deepEqual(r,{item,gold:item?0:50},seg+'/'+n)}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([heals,picks]),text=True,check=True)
print(f'{len(heals)} original field healing and {len(picks)} native pickup branch comparisons matched.')
