"""Compare normal Journey inputs with the original combat loop and separate mode-2 settlements."""
from pathlib import Path
import importlib, os, json, subprocess, sys
from itertools import product

root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
m=importlib.import_module('martial-battle-oracle')
a=m.a
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP

def js(src):
    return json.loads(subprocess.check_output(['node','-e',src],cwd=root))

rows=js("""
const J=require('./rng/journey.cjs'),R=require('./rng/daily-routes.cjs'),D=require('./rng/daily-duel.cjs')
const {simulateMartialBattle}=require('./rng/martial-battle.cjs'),{next}=require('./rng/core.cjs')
const rows=[]
for(const s of [R.challenge(),R.rematch()]){
 const p={...J.gear(s),pMSkill:s.magicHidden,pMAtk:s.magicPowerHidden,pCritFlag:0,freePlayerMagic:0}
 const id=s.log.at(-1).dailyEvent.opponent
 const input=D.input(s,p,J.duelRatings(s),J.healthStatus(s).illness,id)
 for(const mode of [0,1]){
  let seed=s.seed
  const result=simulateMartialBattle(input,(_,q)=>mode&&q.mp>=10?1:0,()=>((seed=next(seed))>>>16)&32767)
  rows.push({id,input,seed:s.seed,choices:result.answers.map(x=>x.choice),out:result.output,last:seed})
 }
}
console.log(JSON.stringify(rows))
""")
for row in rows:
    v=a.Oracle(116)
    v.set(0x65ac,row['id'])
    v.call(0xa06)
    for k,addr in dict(eHp=0x9cdb,eMp=0x9cdd,eWill=0x9cd5,eSkill=0x9cc3,eAtk=0x9cc5,eDef=0x9cc7,
                       eMSkill=0x9ccf,eMAtk=0x9cd1,eMDef=0x9cd3,eCrit=0x9cd9).items():
        assert row['input'][k]==v.get(addr),k
    r=m.run(row['input'],row['seed'],row['choices'])
    for k in ('hp','mp','will','eHp','eMp','eWill','physicalTotal','magicTotal','winner','result','turnIndex'):
        assert row['out'][k]==r['output'][k],(k,row['out'][k],r['output'][k])
    assert r['draws'][-1]['toSeed']==row['last']
    print(row['id'],row['choices'],r['output']['winner'],r['output']['result'],len(r['draws']))

v=a.Oracle(120)
sites={i-1 for i,t,f,k,n in a.reloc(120) if (t,f)==(3,0) and k!=120}
def hook(u,addr,size,data):
    ip=addr-a.CODE
    if ip==0x77e:v.set(0x789d,1)
    if ip in sites or u.mem_read(addr,1)==bytes([0x9a]):u.reg_write(UC_X86_REG_IP,ip+5)
    elif ip==0xfa3:u.reg_write(UC_X86_REG_IP,0xfa7)
    elif ip in (0x1136,0x1152,0x30a4,0x342a):
        u.reg_write(UC_X86_REG_IP,0x39c9)
v.u.hook_add(UC_HOOK_CODE,hook)
cases=[]
for w,g,physical,magic,result in product([0,12,200],[0,12,200],[0,20],[0,20],[-1,0,1,2,3,4]):
    win=1 if result in (0,1,4) else 2
    for addr,x in {0x65aa:2,0x7d37:w,0x7d39:g,0x8b5b:physical,0x8b5d:magic,0x9c93:max(0,result),0x9f5e:win}.items():v.set(addr,x)
    v.call(0x66f if result<0 else 0xf9c)
    cases.append([w,g,physical,magic,0 if result<0 else win,v.get(0x7d37),v.get(0x7d39)])
src="""const d=require('./rng/daily-duel.cjs'),a=require('node:assert/strict')
for(const [w,g,physicalTotal,magicTotal,winner,x,y] of JSON.parse(require('fs').readFileSync(0))){
 const r=d.ratingChange([w,g],winner?{winner,physicalTotal,magicTotal}:null)
 a.deepEqual([w+(r.field==='warrior'?r.delta:0),g+(r.field==='magic'?r.delta:0)],[x,y])
}"""
subprocess.run(['node','-e',src],cwd=root,input=json.dumps(cases),text=True,check=True)
print(len(cases),'native mode-2 rating results, presentation stubbed')
