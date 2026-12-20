'''Check native month-event gate and the complete dragon bounty settlement in RAM.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import pack,unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX,UC_X86_REG_SP,UC_X86_REG_IP
gate=n.Oracle(7);native=n.Oracle(80);wallet=n.Oracle(119)
a,l,_=n.seg[1];wallet.u.mem_write(0x50000,n.b[a:a+l])
for pos,t,f,m,val in n.reloc(119):
    if (t,f,m)==(3,0,1) and val in (902,956):
        wallet.u.mem_write(n.CODE+pos,pack('<HH',val,0x5000))
def gate_hook(vm,address,size,_):
    global outcome
    ip=address-n.CODE
    if ip in (0x431,0x1bc):
        outcome=ip==0x431
        if outcome:assert vm.reg_read(UC_X86_REG_AX)==0x2a
        gate.stop(vm,address,size,None)
    if ip==0x1b3: # monthly input/presentation reset; test the exact gate only.
        vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
        vm.reg_write(UC_X86_REG_IP,ip+3)
def credit_hook(vm,address,size,_):
    ip=address-n.CODE
    if size!=5 or vm.mem_read(address,1)[0]!=0x9a:return
    if ip==0x5ed:
        value=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
        wallet.call(0xfb9,value)
    vm.reg_write(UC_X86_REG_IP,ip+5)
gate.u.hook_add(UC_HOOK_CODE,gate_hook)
native.u.hook_add(UC_HOOK_CODE,credit_hook)
def signed(v):return v if v<32768 else v-65536

f=(0x8ab9,0x8abb,0x8abd);gates=[];rows=[]
earlier=n.Oracle(71)
for entry,offset in [(0x1e78,0x8abf),(0x2042,0x8ac1),(0x2221,0x8ac3)]:
    earlier.call(entry)
    native.set(offset,earlier.get(offset))
for flags in itertools.product((0,1,2,65535),repeat=3):
    for offset,value in zip(f,flags):gate.set(offset,value)
    outcome=None
    gate.call(0x19c)
    assert outcome is not None
    gates.append([flags,outcome])
    if not outcome:continue
    for (warrior,magic),(martial,spells),previous,gold in itertools.product(
        ((700,535),(535,700),(400,400),(32767,5)),((0,0),(2,1),(1,2)),(0,1,2),(40,99999)
    ):
        for offset,value in zip(f,flags):native.set(offset,value)
        for offset,value in [(0x7d37,warrior),(0x7d39,magic),(0x8b5f,martial),(0x8b61,spells),(0x787b,previous),(0x8a4f,4)]:
            native.set(offset,value)
        wallet.set(0x7d59,gold&65535);wallet.set(0x7d5b,gold>>16)
        assert native.call(0)==6
        opts=dict(flags=flags,warrior=warrior,magic=magic,gold=gold,martialMarks=martial,magicMarks=spells,visits=4)
        expected=dict(flags=[signed(native.get(o)) for o in f],kind=signed(native.get(0x787b)),gold=wallet.get(0x7d59)+(wallet.get(0x7d5b)<<16),
           pay=native.get(0x9d33),warrior=signed(native.get(0x7d37)),magic=signed(native.get(0x7d39)),count=native.get(0x6338),
           visits=native.get(0x8a4f),martialMarks=native.get(0x8b5f),magicMarks=native.get(0x8b61))
        rows.append([opts,expected])
js='''
const a=require('node:assert/strict'),{dragonBountyGate:g,dragonBounty:b}=require('./rng/dragon-bounty.cjs');
const [gates,rows]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [flags,expected] of gates)a.equal(g(flags),expected);
for(const [opts,expected] of rows)a.deepEqual(b(opts),expected,JSON.stringify(opts));
console.log(gates.length+' original gates and '+rows.length+' complete bounty arithmetic/flag outcomes matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([gates,rows]),text=True,check=True)
