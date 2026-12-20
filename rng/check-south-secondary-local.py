'''Original South secondary selection, order, and single decision draw.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
o=n.Oracle(48)
def probe(vm,a,size,_):
    ip=a-n.CODE
    if ip==0x1904:
        bound=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        value=1 if side==0 else bound
        draws.append([bound,value]);o.set(0x7861,value);o.set(0x7c93,value)
        vm.reg_write(UC_X86_REG_IP,ip+5)
o.u.hook_add(UC_HOOK_CODE,probe)
points=set(itertools.product(range(-1,163,4),range(-1,163,4)))
for l,t,r,b in [(123,129,140,139),(2,41,15,51),(17,91,32,102),(100,87,118,98),(118,79,137,81),
                (16,135,43,137),(90,120,160,160),(92,60,95,80),(138,57,141,63),(146,65,148,79),
                (44,111,47,127),(72,104,75,126),(140,96,143,118),(12,96,16,98),(20,88,23,91),
                (33,96,37,97),(88,96,100,98),(120,94,131,96),(0,36,160,160)]:
    points.update(itertools.product((l-1,l,r,r+1),(t-1,t,b,b+1)))
rows=[]
for (x,y),area,side in itertools.product(sorted(points),[0,65535],[0,1]):
    o.set(0x9f27,x&65535);o.set(0x9f29,y&65535);o.set(0x9f2d,area)
    draws=[]
    o.call(0x18bc)
    pool=[o.get(0x9f3b+i*2) for i in range(o.get(0x9f4f))]
    rows.append([dict(x=x,y=y,areaFlag=area),pool,draws,o.get(0x9f37)])
js = '''
const a=require('node:assert/strict'),{southSecondaryPool:p,southSecondary:f}=require('./rng/south-secondary.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [args,pool,draws,chosen] of rows){
 a.deepEqual(p(args.x,args.y,args.areaFlag),pool,JSON.stringify(args));
 let i=0;
 const result=f(args,n=>{const d=draws[i++];a.ok(d,JSON.stringify(args));a.equal(d[0],n);return d[1];});
 a.equal(result,chosen,JSON.stringify(args));a.equal(i,draws.length);
}
console.log(rows.length+' original South secondary pools and decision draws matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
