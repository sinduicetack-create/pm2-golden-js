'''Verify the native destination menu and scheduler, not all month events.'''
import importlib,itertools,os,sys
from pathlib import Path
from struct import unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
ui=n.Oracle(8)
def control(vm,address,size,_):
    ip=address-n.CODE
    if ip in (0x1fc7,0x213a) and loop:
        ui.stop(vm,address,size,None);return
    if ip==0x1fc7:loop.append(True)
    if ip in (0x20a1,0x20b5,0x20dd):raise AssertionError('Wrong scheduler path')
    if ip in (0x3068,0x21e5):
        if ip==0x3068:
            assert ui.get(0x7af9)==4
            assert [ui.get(0x7969+i*2) for i in range(4)]==[0x4e,0x62,0x63,0x64]
            ui.set(0x789f,selection)
        vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
        vm.reg_write(UC_X86_REG_IP,ip+3)
        return
    if size!=5 or vm.mem_read(address,1)[0]!=0x9a:return
    if ip in (0x2025,0x219c):ui.set(0x789d,2 if ip==0x2025 else confirmation)
    if ip==0x2035:ui.set(0x7861,wallet_state)
    vm.reg_write(UC_X86_REG_IP,ip+5)
ui.u.hook_add(UC_HOOK_CODE,control)
count=0
for age,warrior,magic,stamina,selection,confirmation,wallet_state in itertools.product(
    (10,14,17),(0,300),(0,400),(0,19,999),range(4),(0,1),(0,2)
):
    for offset,value in [(0x7d91,age),(0x7d37,warrior),(0x7d39,magic),(0x7d23,stamina),
                         (0x9979,0),(0x7c8d,3),(0x7c6d,0xffff),(0x7c75,0xffff)]:
        ui.set(offset,value)
    loop=[]
    ui.call(0x1fc7)
    assert ui.get(0x9979)==int(confirmation==0)
    assert (ui.get(0x7c6d),ui.get(0x7c75))==((2,selection) if confirmation==0 else (65535,65535))
    count+=1
print(count,'original destination and confirmation cases matched; no lab/rating or age gate in the journey menu.')


# Enter the original East exit checker; record the UI branch before
# any subsequent temporal or expedition settlement logic.
gate=n.Oracle(46)
exits=[]
def gate_hook(vm,address,size,_):
    ip=address-n.CODE
    if ip in (0x296,0x4a3,0x788):
        gate.stop(vm,address,size,None)
        return
    if ip in (0x197,0x227):
        found.append((1 if ip==0x197 else 2))
        gate.set(0x789d,cancel)
    if ip in (0x25e,0x1d4,0x283):
        args=unpack('<5h',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),10))
        dx.append(args[2]*args[4])
    if size==5 and vm.mem_read(address,1)[0]==0x9a:
        vm.reg_write(UC_X86_REG_IP,ip+5)
gate.u.hook_add(UC_HOOK_CODE,gate_hook)
for x,y,cancel in itertools.product(range(0,8),[35,36,37,40,41,59,60,61,64,65],(0,1)):
    found,dx=[],[]
    gate.set(0x9f27,x);gate.set(0x9f29,y)
    gate.call(0x163)
    assert len(found)<=1
    exits.append([x,y,found[0] if found else 0])
    if found:assert dx==([2] if cancel else [-4 if found[0]==1 else -1])
import json,subprocess
js="const a=require('node:assert/strict'),f=require('./rng/adventure-motion.cjs').eastExit; for(const [x,y,o] of JSON.parse(require('fs').readFileSync(0,'utf8')))a.equal(f(x,y),o)"
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(exits),text=True,check=True)
print(len(exits),'original East exit cases and cancel offsets matched.')
