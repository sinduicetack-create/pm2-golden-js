"""Run the original East passage dispatcher and tree-event branch in RAM."""
import importlib
import itertools
import json
import os
from pathlib import Path
from struct import unpack
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
study = root.parent / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study))
os.chdir(study)
n = importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP

passage = n.Oracle(46)
def passage_hook(vm, address, size, _):
    ip = address - n.CODE
    if size != 5 or vm.mem_read(address, 1)[0] != 0x9a:
        return
    if ip == 0x1525:
        calls.append(unpack('<H', vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP), 2))[0])
        passage.set(0x7c93, roll)
    vm.reg_write(UC_X86_REG_IP, ip+5)

passage.u.hook_add(UC_HOOK_CODE, passage_hook)
gates = []
for (entry,x,y), tree, prior, seen, roll in itertools.product(
    [(0x134b,164,25),(0x14f4,53,49)], [0,1,65535], [0,1], [0,1], [1,2,3]
):
    for offset,value in [(0x9f27,x),(0x9f29,y),(0x8ac7,tree),
                         (0x8ab9,prior),(0x8b4f,seen),(0x9f39,0),(0x9f33,0)]:
        passage.set(offset,value)
    calls = []
    passage.call(entry)
    assert passage.get(0x9f33) == 1
    gates.append([x,y,tree,prior,seen,roll,calls,passage.get(0x9f39)])

tree = n.Oracle(72)
terrain = []
def tree_hook(vm, address, size, _):
    ip = address - n.CODE
    if ip in (0x1151,0x140b,0x14be):
        observed.append({0x1151:'tree-only',0x140b:'rejects-iron',0x14be:'continues'}[ip])
        tree.stop(vm, address, size, None)
        return
    if size != 5 or vm.mem_read(address, 1)[0] != 0x9a:
        return
    if ip not in (0x13fc,0x199e,0x19b8):  # Execute both nested equipment checks.
        vm.reg_write(UC_X86_REG_IP, ip+5)
tree.u.hook_add(UC_HOOK_CODE, tree_hook)
for sensitivity,weapon,armour in itertools.product([0,199,200,201,999,32767,32768,65535],range(16),range(16)):
    tree.set(0x7d33,sensitivity)
    tree.set(0x7e1d,weapon)
    tree.set(0x7e51,armour)
    tree.set(0x8a25,0)
    tree.set(0x8ac7,0)
    observed=[]
    tree.call(0x1130)
    assert len(observed)==1, (sensitivity,weapon,armour,observed)
    assert tree.get(0x8ac7) == (1 if observed[0]!='tree-only' else 0)
    terrain.append([sensitivity,weapon,armour,observed[0]])

# Complete the low-sensitivity main wrapper instead of stopping at a branch.
whole = n.Oracle(72)
visits = []
def whole_hook(vm, address, size, _):
    ip = address - n.CODE
    if size != 5 or vm.mem_read(address, 1)[0] != 0x9a:
        return
    args = unpack('<6H', vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP), 12))
    target = calls72.get(ip)
    if target == (1,0x1f47):
        assert args[3] == n.CODE>>4
        lines.append(args[2])
    if target == (10,0x2604) and args[2] == n.CODE>>4:
        lines.append(args[1])
    if ip == 0x151c:
        menu.append(args[0])
        whole.set(0x789d, 0 if accept else 1)
    if target == (114,0x1d4):
        # The shared sync recalculates hidden modifiers, not the base points.
        # Compare before it here; verify synchronized cases separately.
        sync.append([whole.get(o) for o in raw])
    if ip not in (0xbc6,0x13fc,0x199e,0x19b8):
        vm.reg_write(UC_X86_REG_IP, ip+5)
calls72 = {pos-1:(module,val) for pos,kind,flag,module,val in n.reloc(72)
           if kind==3 and flag==0 and pos and n.b[n.seg[72][0]+pos-1]==0x9a}
whole.u.hook_add(UC_HOOK_CODE, whole_hook)
raw=(0x7d3f,0x7d45,0x7d47,0x7d49)
for region,sense,weapon,armour,count,technique,accept in itertools.product(
    range(4),[199,200],[0,4],[0,13],[0,1,9],[4,5,32767],[True,False]
):
    magic=(12,32767,7)
    for offset,value in zip(raw,[technique,*magic]):
        whole.set(offset,value)
    for offset,value in [(0x7863,region),(0x7d33,sense),(0x7e1d,weapon),(0x7e51,armour),
                         (0x8a25,count),(0x8ac7,0)]:
        whole.set(offset,value)
    lines,menu,sync=[],[],[]
    assert whole.call(0xb34) == 0x56+region
    observed=dict(visits=whole.get(0x8a25),lock=bool(whole.get(0x8ac7)),
                  offers=bool(menu),menu=menu[0] if menu else None,lines=lines)
    for key,o in zip(('technique','magicSkill','magicAttack','magicDefence'),raw):
        word=whole.get(o)
        observed[key]=word if word<32768 else word-65536
    if sync:
        assert len(sync)==2 and sync[-1]==[whole.get(o) for o in raw]
    args=dict(sensitivity=sense,weapon=weapon,armour=armour,visits=count,technique=technique,
              magicSkill=magic[0],magicAttack=magic[1],magicDefence=magic[2])
    visits.append([args,accept,observed])

# 114:01D4 is a thin relay to 12:0354. Re-run the actual second
# routine with witnessed raw exchange values and synchronized modifiers.
adjust = n.Oracle(12)
synchronizations = []
for base,old,new in itertools.product([0,5,99,100],[0,5,100],[0,5,100,105]):
    args=dict(sensitivity=200,technique=base+old+5,
              magicSkill=base+old,magicAttack=base+old,magicDefence=base+old)
    before=(args['technique']-5,*(args[k]+5 for k in ('magicSkill','magicAttack','magicDefence')))
    hidden=(0x7cd1,0x7cd7,0x7cd9,0x7cdb)
    previous=(0x9399,0x939f,0x93a1,0x93a3)
    # Stack arguments at 12:0366 are effective, live (7CDx), previous (939x).
    for off,b,current in zip(raw,hidden,before):
        adjust.set(off,current)
        adjust.set(b,new)
    for off in previous:
        adjust.set(off,old)
    adjust.call(0x354)
    assert [adjust.get(o) for o in raw]==[v+min(100,new)-old for v in before]
    assert [adjust.get(o) for o in hidden]==[min(100,new)]*4
    assert [adjust.get(o) for o in previous]==[min(100,new)]*4
    for effective,ro,ho,po in zip(before,raw,hidden,previous):
        synchronizations.append([[effective,new,old],
            dict(effective=adjust.get(ro),current=adjust.get(ho),previous=adjust.get(po))])

departure = n.Oracle(15)
def departure_hook(vm,address,size,_):
    ip = address-n.CODE
    if ip == 0x1f4:
        departure.stop(vm,address,size,None)
    elif size == 5 and vm.mem_read(address,1)[0] == 0x9a:
        vm.reg_write(UC_X86_REG_IP,ip+5)
departure.u.hook_add(UC_HOOK_CODE,departure_hook)
for count in (0,1,9):
    departure.set(0x8a25,count)
    departure.set(0x8ac7,1)
    departure.call(0x1d0)
    assert departure.get(0x8ac7)==0 and departure.get(0x8a25)==count

js = """
const a=require('node:assert/strict');
const {forestStoryTrigger:f,forestTreeBranch:b,forestTreeVisit:v,syncTreeEffective:z}=require('./rng/forest-story-study.cjs');
const [gates,tree,visits,sync]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [x,y,treeEncounter,priorChain,dragonEncounter,roll,calls,expected] of gates){
 const found=[];
 a.equal(f(x,y,{treeEncounter,priorChain,dragonEncounter},n=>{found.push(n);return roll;}),expected);
 a.deepEqual(found,calls);
}
for(const [s,w,d,expected] of tree) a.equal(b(s,w,d),expected, JSON.stringify([s,w,d,expected]));
for(const [args,accept,expected] of visits) a.deepEqual(v(args,accept),expected,JSON.stringify([args,accept,expected]));
for(const [args,expected] of sync) a.deepEqual(z(...args),expected);
console.log(sync.length+' modifier words matched after 48 original synchronizations.');
console.log(visits.length+' full original scenes, including entry flags, ordered text pointers, choice and raw exchange.');
console.log(gates.length+' native passage gates; '+tree.length+' native tree branches matched.');
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([gates,terrain,visits,synchronizations]),text=True,check=True)
