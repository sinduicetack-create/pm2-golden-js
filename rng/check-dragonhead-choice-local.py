'''Native event 13 first-choice branches; stop before combat or next menu.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import pack,unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_AX
o=n.Oracle(51);math=n.Oracle(119)
start,length,_=n.seg[1]
math.u.mem_write(0x50000,n.b[start:start+length])
for pos,t,f,m,val in n.reloc(119):
    if (t,f,m)==(3,0,1) and val in (0x386,0x3bc):
        math.u.mem_write(n.CODE+pos,pack('<HH',val,0x5000))
def probe(vm,a,size,_):
    global path,hint
    ip=a-n.CODE
    paths={0x779:'fight',0x9bc:'leave',0x976:'retry'}
    hints={0x66b:None,0x672:0xad,0x687:0xb4,0x75d:None,0x7d2:0x107,0x85b:0x158,
        0x75f:0xdd if action==1 else 0x158,0x8dd:0x17a,0x92e:0x1be}
    if ip in hints and hints[ip] is not None:hint=hints[ip]
    if ip in paths:
        path=paths[ip];o.stop(vm,a,size,None);return
    if size==5 and vm.mem_read(a,1)[0]==0x9a:
        if ip in (0x665,0x7c3,0x8bc):
            span=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
            draws.append([span,roll]);o.set(0x7c93,roll);o.set(0x7861,roll)
        if ip==0x8ac:
            x,y=unpack('<HH',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),4))
            math.call(0xf56,x,y);o.set(0x7861,math.get(0x7861))
        vm.reg_write(UC_X86_REG_IP,ip+5)
o.u.hook_add(UC_HOOK_CODE,probe)
rows=[]
for action,s,sense,roll in itertools.product(range(5),[0,1,29,59,89,90,149,150,200,999],[13,599,600,601],[1,49,50,51,69,70,71,79,80,81,100]):
    path=None;hint=None;draws=[]
    for addr,value in [(0x789d,action),(0x7d27,s),(0x9c91,int(sense>=600)),(0x9cb3,13),(0x9cd7,100),(0x9cc1,30),(0x9c93,0)]:
        o.set(addr,value)
    o.call(0x551)
    rows.append([action,s,sense,draws,dict(path=path,hint=hint)])
js = '''
const a=require('node:assert/strict'),{event13Opening:o,secondaryChoice:f}=require('./rng/secondary-opening.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [action,s,sense,draws,expected] of rows){
 let i=0;
 const result=f(o(sense,n=>1),action,s,n=>{const d=draws[i++];a.ok(d);a.equal(n,d[0]);return d[1];});
 a.deepEqual(result,expected,JSON.stringify({action,s,draws}));a.equal(i,draws.length);
}
console.log(rows.length+' original Dragonhead first-choice decision branches matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
