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

rows=[]
for region,seg,start,roll_ip,refresh in [('west',47,0x1b40,0x1b8d,[]),
 ('north',49,0x24da,0x251d,[0x253c,0x25e0,0x26cb,0x276d,0x2831,0x288c])]:
 o=n.Oracle(seg)
 def probe(vm,a,size,_):
    ip=a-n.CODE
    if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
    if region=='north' and ip in refresh:o.set(0x7861,area)
    if ip==roll_ip:
        bound=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        value=1 if side==0 else bound
        draws.append([bound,value]);o.set(0x7861,value);o.set(0x7c93,value)
    vm.reg_write(UC_X86_REG_IP,ip+5)
 o.u.hook_add(UC_HOOK_CODE,probe)
 points=set(itertools.product(range(-1,202,4),range(-1,202,4)))
 for l,t,r,b in [(76,28,79,46),(80,42,115,46),(100,0,111,9),(112,5,119,41),(120,0,155,43),
  (95,48,159,100),(0,0,71,200),(68,63,71,76),(0,28,57,100),(58,73,94,200),(25,36,37,50),
  (0,0,28,20),(53,64,91,75),(53,75,69,81),(84,20,99,23),(84,24,87,38),(88,35,94,38),(72,77,94,82),
  (4,16,27,100),(28,6,71,100),(92,0,139,74),(8,0,56,43),(40,44,67,63),(33,7,137,36),(95,32,129,50),
  (82,51,103,58),(121,14,155,37),(4,6,71,40),(92,0,139,21),(128,67,131,95),(14,0,15,15),
  (14,0,33,28),(7,44,75,95),(81,38,159,88),(95,32,118,37),(79,27,90,31),(14,0,15,16),(32,0,33,6),
  (128,0,131,17)]:
  points.update(itertools.product((l-1,l,r,r+1),(t-1,t,b,b+1)))
 for (x,y),area,side in itertools.product(sorted(points),([2] if region=='west' else [4,5,6]),[0,1]):
    o.set(0x9f27,x&65535);o.set(0x9f29,y&65535);o.set(0x9f2d,0)
    draws=[]
    o.call(start)
    pool=[o.get(0x9f3b+i*2) for i in range(o.get(0x9f4f))]
    rows.append([region,dict(x=x,y=y,area=area),pool,draws,o.get(0x9f37)])
js = '''
const a=require('node:assert/strict'),{regionalSecondaryPool:p,regionalSecondary:f}=require('./rng/regional-secondary-pools.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [region,args,pool,draws,chosen] of rows){
 a.deepEqual(p(region,args),pool,JSON.stringify({region,args}));
 let i=0;
 const result=f(region,args,n=>{const d=draws[i++];a.ok(d);a.equal(d[0],n);return d[1];});
 a.equal(result,chosen,JSON.stringify({region,args}));a.equal(i,draws.length);
}
console.log(rows.length+' original West/North regional pools and selection draws matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
