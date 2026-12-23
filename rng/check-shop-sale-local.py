'''Original register/call order for sale, quote and removal; presentation stubbed.'''
from pathlib import Path
from itertools import product
from struct import unpack
import importlib,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
def words(u,n):return unpack('<'+'H'*n,u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),2*n))
v=c.Oracle(83);bank=c.Oracle(119);bag=c.Oracle(12);effect=c.Oracle(13)
fields={'sense':0x7d33,'stress':0x7d35,'temperament':0x7d29,'intelligence':0x7d27,'charm':0x7d2b,
'defenseHidden':0x7d43,'forestCrystalCount':0x8a83,'coastalCharmCount':0x8a85,'magicDefenseHidden':0x7d49,'stamina':0x7d23}
def bag_hook(u,a,size,_):
 ip=a-c.CODE
 if ip in (0xc60,0xc77):
  ident,=words(u,1)
  for x in fields.values():effect.set(x,bag.get(x))
  effect.call(0x5df if ip==0xc60 else 0x324,ident)
  for x in fields.values():bag.set(x,effect.get(x))
  u.reg_write(UC_X86_REG_IP,ip+5)
bag.u.hook_add(UC_HOOK_CODE,bag_hook)
def shop(u,a,size,_):
 ip=a-c.CODE
 if ip in (0xb6f,0xb53):
  v.stopped=True;u.emu_stop();return
 if size!=5 or u.mem_read(a,1)[0]!=0x9a:return
 if ip==0x0983:
  baseval,percent=words(u,2);assert percent==50
  v.set(0x7861,int(baseval*percent/100))
 if ip==0x0abb:v.set(0x789d,decline)
 if ip in (0x0b33,0x0b5a):
  quote=words(u,1)[0];assert quote==value//2
  bank.set(0x7d59,wallet&65535);bank.set(0x7d5b,wallet>>16)
  bank.call(0xfb9,quote)
  seen.append(bank.get(0x7d59)+(bank.get(0x7d5b)<<16))
 if ip in (0x0b42,0x0b69):
  slot=words(u,1)[0];assert slot==0
  bag.set(0x7e85,1);bag.set(0x7e89,item);bag.set(0x7f51,typ)
  for f in fields.values():bag.set(f,base)
  bag.call(0x0c2e,slot);assert bag.get(0x7e85)==0
  seen.append([bag.get(x) for x in fields.values()])
 u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,shop)
cases=[(1,15,1000),(4,250,1000),(4,250,2000),(11,98,2000),(44,70,3000),(18,120,4000),(19,500,4000),
 (20,120,4000),(21,400,4000),(25,1500,4000),(26,500,4000),(27,600,4000),(29,950,4000),
 (30,800,4000),(36,600,4000),(42,200,4000),(16,30,0),(17,100,0),(52,3000,3000),(43,0,3000)]
rows=[]
for (item,value,typ),decline,active,actor,base,wallet in product(cases,[0,1],[0,1],[1,2],[0,200],[100,99998]):
 seen=[]
 for addr,data in [(0x98ed,0),(0x79cd,value),(0x7e89,item),(0x9949,active),(0x9947,typ//1000),(0x98f3,actor),(0x789d,1)]:v.set(addr,data)
 v.call(0x0977)
 assert v.get(0x9921)==value//2
 should_sell=not decline and item!=43 and not active
 assert bool(seen)==should_sell,(item,active,decline,actor,seen)
 if should_sell:rows.append([item,typ,base,wallet,v.get(0x9921),*seen])
js="""
const {saleCatalog,sellItem}=require('./rng/shop-sale.cjs'),a=require('node:assert/strict')
const fields=['sense','stress','temperament','intelligence','charm','defenseHidden','forestCrystalCount','coastalCharmCount','magicDefenseHidden','stamina']
for(const [id,type,base,gold,quote,expected,attrs] of JSON.parse(require('fs').readFileSync(0,'utf8'))){
 const s={bag:[id],gold,...Object.fromEntries(fields.map(x=>[x,base]))}
 if(id===4&&type===2000)s.regionalAccessory4Count=1
 a.equal(saleCatalog(s)[0].value,quote)
 const q=sellItem(s,0)
 a.deepEqual([q.gold,q.bag],[expected,[]])
 a.deepEqual(fields.map(x=>q[x]&65535),attrs,id+'/'+base)
}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
print(f'{len(cases)*32} original sale branch / quotes; {len(rows)} original sale settlements')
