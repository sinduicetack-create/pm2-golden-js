'''Check Golden North selection using original instructions, excluding presentation.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from random import Random
from struct import unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_AX
o=n.Oracle(49)
r=Random(492375)
rows=[]
def probe(vm,a,size,_):
    global chosen
    ip=a-n.CODE
    if ip in (0x111,0x372,0x433,0x543,0x559,0x8ce):
        if ip==0x8ce:chosen=dict(id=o.get(0x9f35),code=vm.reg_read(UC_X86_REG_AX))
        o.stop(vm,a,size,None)
        return
    if ip==0x2381:
        # Supply what 31:2ACE returns for current map.
        o.set(0x7861,area)
    if ip in (0x473,0x2492,0x24a8):
        bound=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        value=first if ip==0x473 else roll%bound+1
        draws.append([bound,value]);o.set(0x7861,value);o.set(0x7c93,value)
    if size==5 and vm.mem_read(a,1)[0]==0x9a:vm.reg_write(UC_X86_REG_IP,ip+5)
o.u.hook_add(UC_HOOK_CODE,probe)
points=[(r.randint(0,159),r.randint(0,103)) for _ in range(96)]
for l,t,rr,b in [(50,56,117,79),(20,36,67,55),(92,18,139,55),(4,0,71,35),(128,0,131,17),
                  (7,70,41,95),(81,55,155,95)]:
    points.extend(itertools.product((l-1,l,rr,rr+1),(t-1,t,b,b+1)))
for (x,y),area,phase,signal,blocked in itertools.product(points,[4,5,6],[1,2,3,4],[2,3,4,5,75],[0,1]):
    for offset,v in [(0x9f27,x&65535),(0x9f29,y&65535),(0x9f2d,0),(0x9c1f,phase),
                 (0x7861,signal),(0x7c97,blocked),(0x9f35,0)]:
        o.set(offset,v)
    first=1 if len(rows)%3 else 2
    roll=r.randrange(0,63)
    chosen=None;draws=[]
    o.call(0x368)
    rows.append([dict(area=area,x=x,y=y,phase=phase,signal=signal,blocked=bool(blocked)),draws,chosen])
js = '''
const a=require('node:assert/strict'),{northEncounter:f}=require('./rng/north-encounters.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [args,draws,chosen] of rows){
 let i=0;
 const result=f(args,n=>{const d=draws[i++];a.ok(d,JSON.stringify(args));a.equal(d[0],n);return d[1];});
 a.deepEqual(result,chosen,JSON.stringify(args));a.equal(i,draws.length);
}
console.log(rows.length+' original North ordinary encounter cases and decision draws matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
