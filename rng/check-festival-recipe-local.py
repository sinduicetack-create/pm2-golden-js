"""Check original cooking recipe event thresholds and item 32 effect, without replaying scenes."""
from itertools import product
from pathlib import Path
from struct import pack, unpack
import importlib, json, os, subprocess, sys

root=Path(__file__).resolve().parents[1]
study=root.parent / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study))
os.chdir(study)
c = importlib.import_module('calendar-oracle')
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP

v = c.Oracle(65)
v.u.mem_write(c.CODE + 0xfe00, b'\x1e\xe9' + pack('<H', (0x1ef - 0xfe04) & 0xffff))
stages = {0x213: (3,0x218),0x22e: (2,0x233),0x249: (1,0x24e),0x263: (0,0x268)}
seen = []
def dispatch(u, addr, size, _):
    ip = addr - c.CODE
    if ip in stages:
        stage, end = stages[ip]
        seen.append(stage)
        u.reg_write(UC_X86_REG_IP, end)

v.u.hook_add(UC_HOOK_CODE, dispatch, begin=c.CODE + 0x1ef,end=c.CODE + 0x268)
thresholds = [15,30,60,120]
n = 0
for stage,xp,score,route in product(range(5),[14,15,29,30,59,60,119,120,121,32768],
                                     [99,100,199,200,299,300,399,400],[0,1,2]):
    fields = [0x894f,0x8959,0x8967]
    for pos,addr in enumerate(fields):
        v.set(addr, xp if route == pos else 0)
    v.set(0x8aa1,stage);v.set(0x7d3d,score)
    seen.clear();v.call(0xfe00)
    expected = stage < 4 and thresholds[stage] <= xp < 32768 and score >= 100*(stage+1)
    assert seen == ([stage] if expected else []),(stage,xp,score,seen)
    n += 1

final = c.Oracle(65)
external = {pos-1:(m,off) for pos,t,f,m,off in reloc(65) if t == 3 and f == 0 and m != 65}
insertions = []
def substitute(u, addr, size, _):
    ip = addr - c.CODE
    if ip not in external:return
    if external[ip] == (82,0x1423):
        sp = u.reg_read(UC_X86_REG_SP)
        insertions.append(unpack('<3H',u.mem_read(c.STACK+sp,6)))
    u.reg_write(UC_X86_REG_IP,ip+5)
final.u.hook_add(UC_HOOK_CODE,substitute,begin=c.CODE+0x3404,end=c.CODE+0x36da)
for occupied in [0,48,49,50]:
    final.set(0x7e85,occupied);final.set(0x7e87,50);final.set(0x8aa1,3)
    insertions.clear();final.call(0x3404)
    assert final.get(0x8aa1) == (4 if occupied<50 else 3)
    assert insertions == ([(32,10,4000)] if occupied<50 else [])
effect = c.Oracle(13)
for item in [31,32,33]:
    effect.set(0x8a89,0)
    effect.call(0x324,item)
    assert effect.get(0x8a89) == int(item==32)
print(f'{n} source stage cases, 4 capacity/admission cases and 3 item effects; scene/insertion calls stubbed.')

monthly=c.Oracle(7)
rows=[]
for stage,xp,score in product(range(5),[14,15,29,30,59,60,119,120,32768],[99,100,199,200,299,300,399,400]):
    for addr in (0x8941,0x8943,0x89cd,0x8945,0x8949,0x894b,0x8947,0x8959,0x8967,0x7d37,0x7d39,0x7d3b):
        monthly.set(addr,0)
    monthly.set(0x894f,xp);monthly.set(0x8aa1,stage);monthly.set(0x7d3d,score)
    rows.append([stage,xp,score,monthly.call(0x601)])
js='''const a=require('node:assert/strict'),C=require('./rng/cooking-festival.cjs');
for(const [recipeStage,houseworkExp,rating,eligible] of JSON.parse(require('fs').readFileSync(0,'utf8')))
 a.equal(Number(C.recipeGate({recipeStage,houseworkExp},rating)),eligible);
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
a=c.seg[65][0]+0x3367
assert c.b[a:].split(b'\0')[0].decode('cp950')=='幸福的麵包粉'
print(f'{len(rows)} original month-end household-only gate cases match JS and verified item name.')
