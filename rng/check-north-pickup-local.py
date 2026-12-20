'''Original walking-trigger pickup tiers, item/full bag, and wallet limits.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import pack,unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
g=n.Oracle(49);w=n.Oracle(119)
start,length,_=n.seg[1]
w.u.mem_write(0x50000,n.b[start:start+length])
for pos,t,f,m,val in n.reloc(119):
    if (t,f,m)==(3,0,1) and val in (902,956):
        w.u.mem_write(n.CODE+pos,pack('<HH',val,0x5000))
def h(vm,a,size,_):
    ip=a-n.CODE
    if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
    if ip in (0xd38,0xe32):
        bound=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        draws.append([bound,roll if ip==0xd38 else amount])
        g.set(0x7861,draws[-1][1])
    if ip==0xe42:w.call(0xfb9,amount)
    if ip==0x236b:
        item,value,effect=unpack('<3H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),6))
        awarded.append([item,effect])
    vm.reg_write(UC_X86_REG_IP,ip+5)
g.u.hook_add(UC_HOOK_CODE,h)
rows=[]
for roll,amount,bag,gold in itertools.product(range(1,101),(1,50),(0,49,50),(400,99999)):
    draws=[];awarded=[]
    g.set(0x7e85,bag);g.set(0x7e87,50)
    g.set(0x7969,0);g.set(0x98f5,0)
    w.set(0x7d59,gold&65535);w.set(0x7d5b,gold>>16)
    g.call(0xd30)
    rows.append([gold,bag,draws,g.get(0x7969),g.get(0x98f5),awarded,
        w.get(0x7d59)+(w.get(0x7d5b)<<16)])
js='''
const a=require('node:assert/strict'),{southPickup:f}=require('./rng/south-encounters.cjs'),
 {forestPickupAward:apply}=require('./rng/forest-events.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [gold,bag,draws,id,effect,items,end] of rows){
 let i=0;
 const q=f(n=>{const d=draws[i++];a.equal(n,d[0]);return d[1];});
 a.equal(i,draws.length);a.equal(q.item,id);a.equal(q.effectWord,effect);
 const r=apply(gold,bag,q.item,q.gold);
 a.equal(r.gold,end);a.deepEqual(r.item?[[q.item,q.effectWord]]:[],items);
}
console.log(rows.length+' original North pickup and inventory boundary cases matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
