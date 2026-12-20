# Compare preparedness and the health-notice selector against the original instructions.
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study';sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
def until(vm,ip):
 def stop(u,addr,size,_):
  vm.stopped=True;u.emu_stop()
 vm.u.hook_add(UC_HOOK_CODE,stop,begin=a.CODE+ip,end=a.CODE+ip)
v=a.Oracle(12);until(v,0x7e9)
rows=[]
for x,stamina,moral,faith in itertools.product([0,9,10,89,90,100,110,32767,32768,65535],[0,4,20,100],[0,9,70],[0,10,90]):
 for k,value in [(0x7d35,x),(0x7d23,stamina),(0x7d2d,moral),(0x7d2f,faith),(0x7d91,10)]:v.set(k,value)
 v.call(0x701)
 rows.append([[x,stamina,moral,faith],[v.get(k) for k in [0x7dbd,0x7dbf,0x7dd5,0x7dd7,0x7de3,0x8b97,0x7ddf]]])
v=a.Oracle(6);until(v,0x5e1)
notice=[]
for prevType,prevSick,prevBad,nowType,nowSick,nowBad in itertools.product([1,2,3,4,5],[0,1],[0,1],[1,2,3,4,5],[0,1],[0,1]):
 for k,value in [(0x9953,prevType),(0x9955,prevSick),(0x9957,prevBad),(0x7ddf,nowType),(0x7de3,nowSick),(0x8b97,nowBad)]:v.set(k,value)
 v.call(0x4e9)
 notice.append([[prevType,prevSick,prevBad,nowType,nowSick,nowBad],v.get(0x9963)])
js="""const a=require('assert/strict'),m=require('./rng/health.cjs'),[rows,notice]=JSON.parse(require('fs').readFileSync(0,'utf8'));for(const [[stress,stamina,moral,faith],r] of rows){const h=m.healthStatus({stress,stamina,moral,faith});a.deepEqual(Object.values(h).map(Number),r)}for(const [[type,severeSick,severeBad,t,s,b],r] of notice)a.equal(m.healthNotice({type,severeSick,severeBad},{type:t,severeSick:s,severeBad:b}),r)"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([rows,notice]),text=True,check=True)
print(f'{len(rows)} health states and {len(notice)} notice choices match the original instructions.')
