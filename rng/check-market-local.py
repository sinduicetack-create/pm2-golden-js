"""Execute original Golden edition shelf and purchase logic with isolated menu I/O."""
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

shop=n.Oracle(83)
wallet=n.Oracle(119)
# Run the two original 32-bit arithmetic helpers in their real segment.
a,length,_=n.seg[1]
wallet.u.mem_write(0x50000,n.b[a:a+length])
for pos,typ,flags,mod,target in n.reloc(119):
 if (typ,flags,mod)==(3,0,1) and target in (902,956):
  wallet.u.mem_write(n.CODE+pos,struct.pack('<HH',target,0x5000))
shop.call(0x31eb)
count=shop.get(0x7af9)
shelf=[(shop.get(0x7969+2*i),shop.get(0x79cd+2*i)) for i in range(count)]
assert count==6
cases=[]
def stack(u,off=0):
 return struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP)+off,2))[0]
def hook(u,address,size,_):
 ip=address-n.CODE
 if size!=5 or u.mem_read(address,1)[0]!=0x9a:return
 if ip==0x2a4a:
  shop.set(0x789f,slot)
 elif ip==0x2af0:shop.set(0x789d,choice)
 elif ip in (0x2a82,0x2c1d,0x2d5a):
  entry={0x2a82:0xf06,0x2c1d:0x1040,0x2d5a:0xff0}[ip]
  arg=[stack(u),stack(u,2)] if ip==0x2a82 else [stack(u)]
  wallet.call(entry,*arg)
  shop.set(0x7861,wallet.get(0x7861))
 elif ip==0x2d2f:items.append(stack(u))
 u.reg_write(UC_X86_REG_IP,ip+5)
def turn(u,address,size,_):
 if actions:
  shop.stop(u,address,size,None)
 else:actions.append(1)
shop.u.hook_add(UC_HOOK_CODE,hook)
# Keep the original purchase step but terminate the shop menu before a second purchase.
shop.u.hook_add(UC_HOOK_CODE,turn,begin=n.CODE+0x2a42,end=n.CODE+0x2a42)
for slot,(ident,base) in enumerate(shelf):
 for discount in (0,99,100,599,999,1000):
  shop.set(0x7dc1,discount)
  shop.call(0x1172)
  wallet.call(0xf06,base,shop.get(0x991d))
  price=base-wallet.get(0x7861)
  for gold,bags,choice in [(price-1,49,0),(price,49,0),(6000,50,0),(6000,49,1),(6000,49,2)]:
   shop.set(0x7e85,bags);shop.set(0x7e87,50)
   wallet.set(0x7d59,gold);wallet.set(0x7d5b,0)
   actions=[];items=[]
   shop.call(0x2a3c)
   cases.append([ident,discount,price,gold,bags,choice,items,wallet.get(0x7d59)])
js="""const t=require('./rng/town.cjs'),a=require('node:assert/strict')
const [shelf,cases]=JSON.parse(require('fs').readFileSync(0,'utf8'))
a.deepEqual(t.marketStock.map(([id,cost])=>[id,cost]),shelf)
for(const [id,d,p,g,n,choice,items,endingGold] of cases){
 a.equal(t.price(id,d,t.marketStock),p)
 let s={gold:g,bag:Array(n).fill(1),discountWord:d}
 if(!choice)try{s=t.purchase(s,id,t.marketStock)}catch(e){a.ok(g<p||n>=50)}
 a.deepEqual(s.bag.slice(n),items,JSON.stringify([id,d,p,g,n,choice,items,endingGold]))
 a.equal(s.gold,endingGold)
}
console.log('General store isolated matches:',cases.length)"""
subprocess.run(['node','-e',js],input=json.dumps([shelf,cases]),text=True,cwd=root,check=True)
