"""Original West signs: coordinate and heading gates, text offsets and pushback."""
from itertools import product
from pathlib import Path
from struct import unpack
import importlib,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
v=c.Oracle(47)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(47) if (t,f)==(3,0) and m!=47}
lines,steps=[],[]
def stub(u,addr,size,_):
    ip=addr-c.CODE
    if ip not in far:return
    sp=u.reg_read(UC_X86_REG_SP)
    args=unpack('<5H',u.mem_read(c.STACK+sp,10))
    if far[ip]==(10,0x2604):lines.append(args[1])
    if far[ip]==(31,0x2a26):steps.append(args)
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,stub)
offsets=[0x1492,0x14c5,0x14e8,0x1511,0x1520,0x152f]
rows=[]
for x0,y0 in [(179,34),(136,20),(120,11),(27,48),(61,74),(105,82)]:
    for x,y,heading,(dx,dy) in product(range(x0-1,x0+4),range(y0-1,y0+2),range(4),[(0,-1),(0,1),(-1,0),(1,0),(0,0)]):
        for addr,value in [(0x9f27,x),(0x9f29,y),(0x9f2b,heading),(0x9f2f,dx),(0x9f31,dy)]:
            v.set(addr,value&0xffff)
        lines.clear();steps.clear()
        v.call(0x1552)
        assert bool(v.get(0x9f33))==bool(lines) and len(lines)<=1
        if lines:assert steps==[(0,0,0,1,1)]
        else:assert not steps
        rows.append([x,y,heading,dx,dy,offsets.index(lines[0])+1 if lines else 0])
js="""const a=require('node:assert/strict'),{westSign}=require('./rng/adventure-motion.cjs');
for(const [x,y,facing,dx,dy,id] of JSON.parse(require('node:fs').readFileSync(0,'utf8'))){
 const source={area:2,cameraX:x,cameraY:y-3,column:0,row:1,facing};
 const hit=westSign(source,dx,dy);a.equal(hit?.sign??0,id);
 if(id)a.deepEqual(hit.state,{...source,row:2,facing:0});
}"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
print(f'{len(rows)} native West sign cases against browser model; renderer inputs matched and text remained local.')
