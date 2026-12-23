"""Original mountain/coast daily math at 119:0437 and 0616 and fee at 8:3F77."""
from pathlib import Path
import importlib,inspect,itertools,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study';sys.path.insert(0,str(study));os.chdir(study)
m=importlib.import_module('job-prefix-oracle')
scope=vars(m).copy()
scope['tracked']=list(set(m.tracked+[0x7d91,0x8b35,0x8a65,0x7dab,0x9acf,0x7861]))
source=inspect.getsource(m.run).replace("113:0x50000, 1:0x60000}","113:0x50000, 1:0x60000}; active[k]=BASE")
source=source.replace("and (m,v)!=(1,0x1f47)","and (m,v) not in [(1,0x1f47),(114,0x1a),(114,0xd)]")
source=source.replace("(29,0x16c0)","(29,0x16c0),(29,0x128c),(29,0x131c),(114,0x1a),(114,0xd),(82,0x0396),(82,0x0b50)")
exec(source,scope)
run=scope['run']
# 119:1040 distinguishes below, exactly equal, and above; the caller blocks only below.
fee_source=source.replace('if addr==BASE+hi:', 'if addr-BASE in hi:').replace('BASE+hi+1','BASE+max(hi)+1')
fee_scope=scope.copy()
exec(fee_source,fee_scope)
fare_probe=fee_scope['run']
for fee in range(100,171,10):
 for gold in [fee-1,fee,fee+1,99999]:
  r=fare_probe(119,0x20e,(0x222,0x2b4),[],{0x8b35:fee,0x7d59:gold&0xffff,0x7d5b:gold>>16})['after']
  assert (r['7861']==2)==(gold<fee),(fee,gold,r)
  assert ((r['7D5B']<<16)|(r['7D59']&0xffff))==gold
print('32 original fare branch probes: exact fare is accepted.')
fares=[]
for age in range(9,20):
 r=run(8,0x3f7d,0x3ff1,[],{0x7d91:age})
 fares.append([age,r['after']['8B35']])
daily=[]
for coast,season,days,stress,sense,weight,family in itertools.product([0,1],range(1,5),[1,10,13],[0,1,75],[0,200],[995,1005,3000],[0,99]):
 lo,hi=((0x616,0x6f3) if coast else (0x437,0x4ce))
 args=[coast,season,days,stress,sense,weight,family]
 out=run(119,lo,hi,[],{0x7cf5:season,0x9acf:days,0x7d35:stress,0x7d33:sense,0x7dab:weight,0x8a65:family,0x9c13:1000},skip_ui=True)['after']
 daily.append([args,[out[k] for k in ('7D35','7D33','7DAB','8A65')]])
js="""const a=require('node:assert/strict'),V=require('./rng/vacation.cjs'),[fares,rows]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [age,expected] of fares)a.equal(V.vacationFee(age),expected)
for(const [[coast,season,days,stress,sense,weight,familyRelation],expected] of rows){
 const s={age:10,gold:100,stress,sense,familyRelation}
 const v=V.vacationStart(s,coast?'vacation-coast':'vacation-mountain',season,weight)
 for(let i=0;i<days;i++)V.vacationDay(s,v)
 V.vacationClose(s,v)
 a.deepEqual([s.stress,s.sense,weight+v.weightChange,s.familyRelation],expected,JSON.stringify(v))
}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([fares,daily]),text=True,check=True)
print(f'{len(fares)} original fares and {len(daily)} four-season travel outcomes matched.')
