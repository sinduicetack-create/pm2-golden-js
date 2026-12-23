'''Compare native segment 51 event 22 and 23 initialization, omitting audio and rendering.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
o=n.Oracle(51)
def probe(vm,a,size,_):
    ip=a-n.CODE
    if ip==0x6580:
        o.stop(vm,a,size,None);return
    if ip in (0x10dc,0x6154,0x618f,0x62c6,0x6301):
        span=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        which=pattern[len(draws)]
        result=(1,(1+span)//2,span)[which]
        draws.append([span,result]);o.set(0x7861,result);o.set(0x7c93,result)
        vm.reg_write(UC_X86_REG_IP,ip+5)
o.u.hook_add(UC_HOOK_CODE,probe)
rows=[]
for event,size in [(22,7),(23,5)]:
 for stamina,pattern in itertools.product([0,199,200,299,300,999,65535],itertools.product(range(3),repeat=size if event==23 else 3)):
    pattern=(pattern*3)[:size]
    draws=[]
    o.set(0x7d33,stamina);o.set(0x7d2f,stamina)
    o.set(0x9cf3,1);o.set(0x9ce9,0);o.set(0x9ceb,0);o.set(0x9ced,0);o.set(0x9cf7,0)
    o.call(0x3fed,event)
    get=o.get
    stats=[get(x) for x in [0x9cc1,0x9cc3,0x9cc7,0x9cc9,0x9ccf,0x9cd1,0x9cd5,0x9cd7,
        0x9cd9,0x9cdd,0x9ce5,0x9ce9,0x9ceb,0x9ced,0x9cf7]]
    combat=[get(x) for x in [0x9cc5,0x9cd3,0x9cdb,0x9cdf]]
    pointers=[get(x) for x in [0x9ccb,0x9cef,0x9cf3,0x9cf9,0x9cfd,0x9d01,0x9d05,0x9d09,0x9d0d]]
    rows.append([event,stamina,draws,dict(opponent=get(0x9cb3),name=get(0x9cb9),combat=combat,
        stats=stats,pointers=pointers,eligible=bool(get(0x9c91)))])
js = '''
const a=require('node:assert/strict'),{event22Opening:snek,event23Opening:fish}=require('./rng/secondary-opening.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [id,s,draws,expected] of rows){
 let i=0;
 const {menu,opening,...result}= (id===22?snek:fish)(s,n=>{const d=draws[i++];a.ok(d);a.equal(n,d[0]);return d[1];});
 a.deepEqual(result,expected);a.equal(i,draws.length);
}
console.log(rows.length+' original Snakewoman and Fishman openings, matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
