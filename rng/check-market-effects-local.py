"""Validate standard general-store stock and the original on-insert effect routine."""
from itertools import product
from pathlib import Path
import importlib,os,sys,subprocess,json
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
v=c.Oracle(83)
v.call(0x31eb)
a,_,_=c.seg[83]
assert c.b[a+0xb7a:a+0xb84]==bytes.fromhex('90 0e e8 6c 26 90 0e e8 b8 1e')
assert (0x2d30,3,0,82,0x1423) in c.reloc(83)
# Event 52's general-store branch uses the same original insertion routine.
assert (0x3de8,3,0,82,0x1423) in c.reloc(83)
assert (0x1443,3,0,12,0xd20) in c.reloc(82)
assert (0xdb7,3,0,13,0x324) in c.reloc(12)
fields=[0x7d33,0x7d29,0x7d27,0x7d35]
item=c.Oracle(13)
rows=[]
for i,stress in product(range(6),[0,18,39,40,41,95]):
    id=v.get(0x7969+i*2);cost=v.get(0x79cd+i*2)
    for field,value in zip(fields,[20,30,40,stress]):item.set(field,value)
    if id in (18,19,20,21):item.call(0x324,id)
    rows.append([id,cost,stress,[item.get(field) for field in fields]])
js="""
const a=require('node:assert/strict'),{purchaseMarket}=require('./rng/town.cjs')
const {finishAllowanceOuting}=require('./rng/allowance-outing.cjs')
for(const [i,[id,cost,stress,expected]] of JSON.parse(require('node:fs').readFileSync(0,'utf8')).entries()){
 const base={gold:cost,sense:20,temperament:30,intelligence:40,stress}
 const s=purchaseMarket(base,id)
 a.deepEqual([s.sense,s.temperament,s.intelligence,s.stress],expected)
 a.deepEqual([s.gold,s.bag],[0,[id]])
 a.throws(()=>purchaseMarket({...base,gold:cost-1},id))
 a.throws(()=>purchaseMarket({...base,bag:Array(50).fill(16)},id))
 const event={...base,gold:200,allowanceMarketRules:true},draws=[1,Math.floor(i/6)+1]
 const r=finishAllowanceOuting(event,(lo,hi)=>{const v=draws.shift();a.ok(lo<=v&&v<=hi);return v})
 a.deepEqual([r.id,r.paid,event.bag,draws],[id,Math.min(200,cost),[id],[]])
 a.deepEqual([event.sense,event.temperament,event.intelligence,event.stress],expected)
}
"""
root=Path(__file__).resolve().parents[1]
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
print('36 original stock/effect cases matched for normal checkout and event 52, including fatigue floor.')
