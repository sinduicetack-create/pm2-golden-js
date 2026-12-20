'''Execute native South ordinary encounter selection after story priority.'''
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
south=n.Oracle(48);main=n.Oracle(5)
r=Random(4825)
rows=[]
def probe(vm,a,size,_):
    global chosen
    ip=a-n.CODE
    if ip in (0x151,0x2bc,0x37d,0x48d,0x4a3,0x810):
        if ip==0x810:chosen=dict(id=south.get(0x9f35),code=vm.reg_read(UC_X86_REG_AX))
        south.stop(vm,a,size,None)
        return
    if ip in (0x3bd,0x1874,0x188a):
        bound=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        value=first if ip==0x3bd else roll%bound+1
        draws.append([bound,value]);south.set(0x7861,value);south.set(0x7c93,value)
    if size==5 and vm.mem_read(a,1)[0]==0x9a:vm.reg_write(UC_X86_REG_IP,ip+5)
south.u.hook_add(UC_HOOK_CODE,probe)
points=[(r.randint(0,159),r.randint(0,159)) for _ in range(240)]
for l,t,rr,b in [(0,0,160,36),(60,37,63,47),(96,37,99,43),(100,42,133,43),(134,42,141,57),
                  (27,46,59,59),(60,48,77,59),(92,50,119,59)]:
    points.extend(itertools.product((l-1,l,rr,rr+1),(t-1,t,b,b+1)))
for (x,y),area_flag,phase,signal,blocked in itertools.product(points,[0,65535],[1,2,3,4],[1,2,3,4,75],[0,1]):
    for o,v in [(0x9f27,x&65535),(0x9f29,y&65535),(0x9f2d,area_flag),(0x9c1f,phase),(0x7861,signal),
                (0x7c97,blocked),(0x9f35,0),(0x8ab9,0)]:
        south.set(o,v)
    first=1 if len(rows)%3 else 2
    roll=r.randrange(0,63)
    chosen=None;draws=[]
    south.call(0x147)
    args=dict(x=x,y=y,areaFlag=area_flag,phase=phase,signal=signal,blocked=bool(blocked))
    rows.append([args,draws,chosen])
js='''
const a=require('node:assert/strict'),{southEncounter:f}=require('./rng/south-encounters.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [args,draws,chosen] of rows){
 let i=0;
 const result=f(args,n=>{const d=draws[i++];a.ok(d,JSON.stringify(args));a.equal(d[0],n);return d[1];});
 a.deepEqual(result,chosen,JSON.stringify(args));a.equal(i,draws.length);
}
console.log(rows.length+' original South ordinary encounter cases and decision draws matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
