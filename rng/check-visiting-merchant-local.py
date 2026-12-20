import importlib,os,sys,json,subprocess,struct
from pathlib import Path
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from ne import b,seg
assert struct.unpack_from('<H',b,seg[5][0]+0xa2a+20)[0]==0x40d
assert b[seg[62][0]+0xca8:seg[62][0]+0xcac]==bytes.fromhex('ff 06 f3 89')
v=a.Oracle(62);v.call(0x13f2)
stock=[]
for i in range(v.get(0x7af9)):
 ix=v.get(0x78a1+4*i)
 name=b[seg[62][0]+ix:seg[62][0]+ix+30].split(bytes(1))[0].decode('cp950')
 stock.append([v.get(0x7969+2*i),v.get(0x79cd+2*i),name])
w=a.Oracle(119)
def gold(n):
 w.set(0x7d59,n&65535);w.set(0x7d5b,n>>16)
checks=[]
for i,g in enumerate([1000,2000,5000]):
 for n in [0,g-1,g,g+1,65535,65536,99999]:
  gold(n);w.call(0x1040,g)
  checks.append([i,n,w.get(0x7861)==3])
for _,cost,_ in stock:
 for n in [0,cost-1,cost,cost+1,65536,99999]:
  gold(n);w.call(0xff0,cost)
  assert w.get(0x7d59)+(w.get(0x7d5b)<<16)==max(0,n-cost)
js="const a=require('assert/strict'),m=require('./rng/visiting-merchant.cjs'),[stock,checks]=JSON.parse(process.argv[1]);a.deepEqual(m.merchantStock,stock);for(const [merchantVisits,gold,want] of checks)a.equal(m.merchantGate({merchantVisits,gold,months:1,age:10,date:{year:1210,month:2,day:28}}),want)"
subprocess.run(['node','-e',js,json.dumps([stock,checks])],cwd=root,check=True)
print(f'{len(checks)} original purse boundaries, {len(stock)} original stock entries and 36 fixed-price debits match.')
