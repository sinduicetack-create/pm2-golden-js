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
lines = []
def whole_hook(vm, address, size, _):
    ip = address - n.CODE
    if ip in (0x1165,0x11ba):
        args = unpack('<6H', vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP), 12))
        lines.append(args[2] if ip == 0x1165 else args[1])
    if ip != 0xbc6 and size == 5 and vm.mem_read(address, 1)[0] == 0x9a:
        vm.reg_write(UC_X86_REG_IP, ip+5)
whole.u.hook_add(UC_HOOK_CODE, whole_hook)
for region in range(4):
    whole.set(0x7863,region)
    whole.set(0x7d33,199)
    whole.set(0x8ac7,0)
    whole.set(0x8a25,0)
    lines.clear()
    assert whole.call(0xb34) == 0x56+region
    assert lines == [0xc40,0xc6d],lines
    assert whole.get(0x8a25) == whole.get(0x8ac7) == 0

js = """
const a=require('node:assert/strict');
const {forestStoryTrigger:f,forestTreeBranch:b}=require('./rng/forest-story-study.cjs');
const [gates,tree]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [x,y,treeEncounter,priorChain,dragonEncounter,roll,calls,expected] of gates){
 const found=[];
 a.equal(f(x,y,{treeEncounter,priorChain,dragonEncounter},n=>{found.push(n);return roll;}),expected);
 a.deepEqual(found,calls);
}
for(const [s,w,d,expected] of tree) a.equal(b(s,w,d),expected, JSON.stringify([s,w,d,expected]));
console.log(gates.length+' native passage gates; '+tree.length+' native tree branches matched.');
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([gates,terrain]),text=True,check=True)
