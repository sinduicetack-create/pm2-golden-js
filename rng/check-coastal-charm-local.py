"""Run the Golden coast gate, rewards and deletion with side-effect-free UI stubs."""
from pathlib import Path
import importlib, inspect, itertools, os, sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
m=importlib.import_module('job-prefix-oracle')
scope=vars(m).copy()
scope['tracked']=[0x7d2b,0x7d33,0x8a2f,0x8a85,0x9c09,0x9c15,0x7e85,0x7e89,0x7e8b,0x7e8d,0x7861,0x7867,0x7eed,0x7eef,0x7ef1]
src=inspect.getsource(m.run)
src=src.replace('if range_draw is not None:active[13]=0x70000','active.update({82:0x80000,13:0x70000});active[k]=BASE')
src=src.replace('(m,v)!=(1,0x1f47)','(m,v) not in [(1,0x1f47),(1,0x1654),(12,0x1dbd),(12,0x1232),(13,0x5df)]')
src=src.replace('(29,0x16c0)]','(29,0x16c0),(12,0x1dbd),(12,0x1232),(1,0x1654),(13,0x5df)]')
src=src.replace('if addr==BASE+hi:', 'if addr-BASE in ((hi,) if isinstance(hi,int) else hi):')
src=src.replace('BASE+hi+1','BASE+(max(hi) if isinstance(hi,tuple) else hi)+1')
exec(src,scope)
run=scope['run']
counted=0
for coast,count,bag in itertools.product([0,1],[0,1,3],[[],[16],[29],[29,16,29]]):
 data={0x9c09:coast,0x8a85:count,0x9c15:0,0x8a2f:0,0x7e85:len(bag),0x7d2b:20,0x7d33:10}
 for i,item in enumerate(bag):data[0x7e89+2*i]=item
 g=run(119,0x946,(0x974,0x9d6),[],data,True)['after']
 expected=int(bool(coast and count and 29 in bag))
 assert (g['9C15'],g['8A2F'])==(expected,expected),(coast,count,bag,g)
 if expected:
  reward=run(119,0xe54,0xe5e,[],data,True)['after']
  removal=run(119,0xea0,0xebd,[],data,True)['after']
  reset=run(119,0x9cb,0x9d6,[],data,True)['after']
  kept=[removal[f'{0x7e89+2*i:04X}'] for i in range(removal['7E85'])]
  assert (reward['7D2B'],reward['7D33'],reset['8A85'],kept)==(70,30,0,[i for i in bag if i!=29]),(bag,reward,removal)
 counted+=1
print(f'{counted} Golden coastal gate/reward/inventory cases passed.')
