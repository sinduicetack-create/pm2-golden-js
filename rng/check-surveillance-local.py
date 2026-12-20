"""Original surveillance rest days and period-close rules."""
import importlib,inspect,itertools,json,os,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study';sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
m=importlib.import_module('job-prefix-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX
scope=vars(m).copy()
scope['tracked']=list(set(m.tracked+[0x7dbd,0x7dc1,0x8a67,0x991d,0x991f,0x9923,0x9acf,0x89d7,0x8ad9,0x7dbf]))
source=inspect.getsource(m.run)
source=source.replace('and (m,v)!=(1,0x1f47)', 'and (m,v) not in [(1,0x1f47),(114,0x1a),(114,0xd)]')
source=source.replace('(82,0x7e4),(29,0x16c0)', '(82,0x7e4),(82,0x0396),(29,0x16c0),(29,0x1488),(29,0x128c),(29,0x131c),(29,0x17fa),(9,0x1b35),(32,0x2c),(114,0x1a),(114,0xd),(30,0x1bde),(82,0),(82,0x65),(82,0x08)')
source=source.replace('if addr==BASE+hi:', 'if (addr-BASE) in ((hi,) if isinstance(hi,int) else hi):')
source=source.replace('BASE+hi+1','BASE+(max(hi) if isinstance(hi,tuple) else hi)+1')
source=source.replace("setval(0x7861 if off==0xDB2 else 0x7C93,value)","setval(0x7861,value); setval(0x7c93,value)")
exec(source,scope)
run=scope['run']

daily,close=[],[]
for days,stress,family in itertools.product([1,3,10,13],[0,1,30,100],[0,1,30,100]):
 data={0x9acf:days,0x7d35:stress,0x8a65:family,0x7d99:1,0x7ceb:2}
 r=run(118,0x932,0x991,[],data,skip_ui=True)
 daily.append([[days,stress,family],[r['after']['7D35'],r['after']['8A65']]])
for bad,illness,allowance,gold,butler,roll in itertools.product([0,1,10,30,100],[0,89,90],[0,1],[199,200,201],[0,97],[1,30,100]):
 data={0x7dbf:bad,0x7dbd:illness,0x8ad9:allowance,0x7d59:gold,0x7d5b:0,0x8a67:butler}
 r=run(118,0x120f,0x1273,[roll-1],data,skip_ui=True)
 close.append([[bad,illness,allowance,gold,butler,roll],[r['after']['8AD9'],r['after']['7D59'],r['after']['8A67'],len(r['draws'])]])
js="""const a=require('assert/strict'),C=require('./rng/care.cjs'),[daily,close]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [[days,stress,familyRelation],expected] of daily){const s={stress,familyRelation}; for(let i=0;i<days;i++)C.surveillanceDay(s);a.deepEqual([s.stress,s.familyRelation],expected)}
for(const [args,expected] of close){ const [trouble,illness,allowance,gold,butler,roll]=args;
const s={parentalAllowanceRebel:!!allowance,gold,butler};let calls=0;C.surveillanceClose(s,{trouble,illness},(lo,hi)=>{a.deepEqual([lo,hi],[1,100]);calls++;return roll});
a.deepEqual([Number(!!s.parentalAllowanceRebel),s.gold,s.butler,calls],expected,args.join(','))}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([daily,close]),text=True,check=True)
print(f'{len(daily)} surveillance rest blocks and {len(close)} original period-close branches matched.')
