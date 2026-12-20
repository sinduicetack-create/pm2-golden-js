'''Native Dragonhead settlement with controlled battle result, plus native turn limits.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import pack,unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_CS,UC_X86_REG_DS,UC_X86_REG_SS
o=n.Oracle(51);w=n.Oracle(119)
start,length,_=n.seg[1]
w.u.mem_write(0x50000,n.b[start:start+length])
for pos,t,f,m,val in n.reloc(119):
    if (t,f,m)==(3,0,1) and val in (902,956):
        w.u.mem_write(n.CODE+pos,pack('<HH',val,0x5000))
def probe(vm,a,size,_):
    global item,end
    ip=a-n.CODE
    if not checking_rounds and ip==0x14bc:
        o.stop(vm,a,size,None);return
    if checking_rounds and ip in (0x16a6,0x16aa,0x16cc,0x16d0):
        # Suppress attacks and end checks; original loop tests its own cap.
        vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
        vm.reg_write(UC_X86_REG_IP,ip+3)
        return
    if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
    if ip==0x156f:
        bound=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        draws.append([bound,roll]);o.set(0x7c93,roll);o.set(0x7861,roll)
    if ip==0x1558:
        amount=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        w.call(0xfb9,amount)
    if ip==0x166c:
        item,value,effect=unpack('<3H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),6))
        assert (item,value,effect)==(29,950,4000)
    vm.reg_write(UC_X86_REG_IP,ip+5)
o.u.hook_add(UC_HOOK_CODE,probe)
checking_rounds=False
rows=[]
for event,status,reward,roll,gold,bag,butler in itertools.product([22,23],[1,2,3,4],[10,50],[1,20,21,100],[500,99999],[0,49,50],[0,98,99,100]):
    item=0;draws=[]
    for addr,value in [(0x9c93,status),(0x9cb3,event),(0x9cdf,reward),(0x9ce9,29 if event==23 else 0),(0x9ceb,950),(0x9ced,4000),
        (0x9cf7,20),(0x7d31,32),(0x8a6b,7),(0x8a67,butler),(0x7e85,bag),(0x7e87,50)]:
        o.set(addr,value)
    w.set(0x7d59,gold&65535);w.set(0x7d5b,gold>>16)
    o.call(0x1206)
    rows.append([dict(event=event,status=status,reward=reward,gold=gold,bag=bag,butler=butler,sin=32,wins=7),draws,
     dict(gold=w.get(0x7d59)+(w.get(0x7d5b)<<16),sin=o.get(0x7d31),wins=o.get(0x8a6b),butler=o.get(0x8a67),item=item)])
checking_rounds=True
limits=[]
for id in [1,2,7,13,22,23,24,25]:
    o.set(0x9cb3,id);o.set(0x9ca7,0);o.set(0x9c93,0)
    o.stopped=False
    for reg,v in [(UC_X86_REG_CS,n.CODE>>4),(UC_X86_REG_DS,n.DATA>>4),
                  (UC_X86_REG_SS,n.STACK>>4),(UC_X86_REG_SP,0xf000)]:
        o.u.reg_write(reg,v)
    o.u.mem_write(n.STACK+0xf000,pack('<HH',n.RET,n.CODE>>4))
    o.u.emu_start(n.CODE+0x169e,n.CODE+n.RET+1,count=5000)
    assert o.stopped, id
    limits.append([id,dict(rounds=o.get(0x9ca7),status=o.get(0x9c93))])
js = '''
const a=require('node:assert/strict'),{event1Settlement:f,secondaryRoundLimit:l}=require('./rng/secondary-settlement.cjs');
const [rows,limits]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [args,draws,chosen] of rows){
 let i=0;
 const {returnHome,...r}=f(args,n=>{const d=draws[i++];a.ok(d);a.equal(n,d[0]);return d[1];});
 a.deepEqual(r,chosen,JSON.stringify(args));a.equal(i,draws.length);
}
for(const [id,expected] of limits)a.deepEqual(l(id),expected);
console.log(rows.length+' original Snakewoman and Fishman settlements; '+limits.length+' original loop limits matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([rows,limits]),text=True,check=True)
