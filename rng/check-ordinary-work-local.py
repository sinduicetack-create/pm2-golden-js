"""Native ordinary days: stop just after outcome, before presentation/side events."""
import importlib,inspect,itertools,json,os,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study';sys.path.insert(0,str(study));os.chdir(study)
m=importlib.import_module('job-prefix-oracle')
scope=vars(m).copy()
scope['tracked']=list(set(m.tracked+[0x93a9,0x7d4f,0x7d3f,0x7d49,0x7d51,0x7d53,0x7d55,0x7cdb,0x9399,0x93a3,0x93a7,0x93ab,0x93ad,0x93af,0x9ad7]))
source=inspect.getsource(m.run).replace("setval(0x7861 if off==0xDB2 else 0x7C93,value)","setval(0x7861,value); setval(0x7c93,value)")
exec(source,scope)
run=scope['run']
segments=[
 ('nursery',33,0x5c6,0x6c9),('farm',35,0x5ba,0x6ae),('church',36,0x5a6,0x69b),('job43',43,0x581,0x6b4),
 ('housework',32,0x14f5,0x1633),('job34',34,0x5f8,0x70b),('job37',37,0x65c,0x76f),
 ('job38',38,0x5e6,0x6d8),('hairdresser',38,0x15a1,0x1691),('job39',39,0x5ec,0x6f8),
 ('job40',40,0x5a4,0x6eb),('job41',41,0x6f4,0x817),('job42',42,0x52e,0x631),
 ('job44',44,0x598,0x6d7),('nightclub',45,0x63a,0x781)]
fields={'stamina':0x7d23,'strength':0x7d25,'intelligence':0x7d27,'temperament':0x7d29,
 'charm':0x7d2b,'moral':0x7d2d,'faith':0x7d2f,'sin':0x7d31,'sense':0x7d33,'stress':0x7d35,
 'conversationHidden':0x7ce1,'fightHidden':0x7cd1,'magicDefenseHidden':0x7cdb,'cookingHidden':0x7ce3,'cleaningHidden':0x7ce5,'serviceHidden':0x7ce7,
 'familyRelation':0x8a65,'hidden':0x8a69,'art':0x7d4d}
mapped={0x7ce1:(0x7d4f,0x93a9),0x7cd1:(0x7d3f,0x9399),0x7cdb:(0x7d49,0x93a3),0x7ce3:(0x7d51,0x93ab),0x7ce5:(0x7d53,0x93ad),0x7ce7:(0x7d55,0x93af),0x7d4d:(0x7cdf,0x93a7)}
cases=[]
condition_mode="--conditions" in sys.argv
for key,k,lo,hi in segments:
 grid=itertools.product([0,9,10,29,30,60,80,120,150],[0,29,30,50,99,100],[0,10,45],[(0,0),(1,0),(0,99),(1,99)])
 variants=itertools.product([0,1],[0,9,10,29,30,100],[19,20],[39,40,79,80]) if condition_mode else (None,)
 for condition,strength,skill,stress,pattern in ((c,*params) for c in variants for params in ([(150,100,0,(0,0))] if condition_mode else grid)):
  init={name:(skill if name.endswith('Hidden') or name in ('familyRelation','hidden','art') else strength) for name in fields}
  init.update(stress=stress,work=2,wins=1,wage=10,rate=20)
  data={fields[name]:v for name,v in init.items() if name in fields}
  for off,words in mapped.items():
   for dest in words:data[dest]=data[off]
  counters=[0x6198,0x619a,0x6196,0x6194,0x61a0] if k==45 else [0x9ad1,0x9ad3,0x9ae1,0x9adf,0x9ad9]
  data.update(dict(zip(counters,[2,1,10,20,0])))
  raw=[]
  # The draw domains are read back from the original calls, not inferred from outcomes.
  raw=[pattern[0]]*({'housework':4,'job34':2,'job37':2,'job40':2,'job41':1,'job42':1,'job44':1,'nightclub':1,'nursery':1,'job43':2}.get(key,0))+[pattern[1]]*3
  if condition:
   scandal,trouble,a,b=condition
   data.update({0x7dd9:scandal,0x7dbf:trouble})
   dual=key in ('job39','job40','job41','job43','nightclub')
   raw=raw[:-(1 if dual else 2)]+([a] if scandal else [])+([b] if trouble>=10 else [])
  r=run(k,lo,hi,raw,data,skip_ui=True)
  out=r['after']; scores=[0x619c,0x619e] if k==45 else [0x9ad5,0x9ad7] if key in ('job39','job40','job41','job43') else [0x9ad5]
  native={name:out[f'{off:04X}'] for name,off in fields.items()}
  native.update(dict(zip(('work','wins','wage','rate','ok'),(out[f'{off:04X}'] for off in counters))))
  cases.append([key,init,r['draws'],native,[out[f'{off:04X}'] for off in scores],None if condition is None else dict(scandal=bool(scandal),trouble=trouble)])
js="""const a=require('assert/strict'),m=require('./rng/ordinary-work-day.cjs'),rows=JSON.parse(require('fs').readFileSync(0,'utf8'));for(const [key,init,calls,native,scores,conditions] of rows){let i=0;const s={...init};const result=m.ordinaryWorkDay(s,key,(lo,hi)=>{const [kind,bound,value]=calls[i++];a.deepEqual([lo,hi],[kind===0xdb2?1:0,bound],[key,init]);return value;},conditions);a.equal(i,calls.length);for(const field of Object.keys(native))a.equal(s[field],native[field],JSON.stringify([key,field,init,calls,result,scores]));a.deepEqual(result,scores,JSON.stringify([key,init,calls]))}"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(cases),text=True,check=True)
print(f'{len(cases)} original job-day outcomes, fatigue, draws and payouts matched.')
