"""Cross-check the original East ordered candidates and four-map dispatch priority."""
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP
from itertools import product

maps=[
 ('east',46,0x376,0x37d,0x38b,0x38f,0x396,0x3bd,0x3ce,0x3d2,0x3dc,0x495,0x4a3),
 ('west',47,0x378,0x37f,0x38d,0x391,0x398,0x3bf,0x3d0,0x3d4,0x3de,0x497,0x4a5),
 ('south',48,0x376,0x37d,0x38b,0x38f,0x396,0x3bd,0x3ce,0x3d2,0x3dc,0x495,0x4a3),
 ('north',49,0x42c,0x433,0x441,0x445,0x44c,0x473,0x484,0x488,0x492,0x54b,0x559),
]
dispatch=[]
for region,seg,start,pick,pre,pre_next,fixed,roll_at,op,op_next,enemy,secondary,clock in maps:
    v=c.Oracle(seg)
    routes={pick:'pickup',fixed:'fixed',enemy:'enemy',secondary:'secondary',clock:'clock'}
    def hook(u,addr,size,_):
        ip=addr-c.CODE
        if ip in routes:
            visited.append(routes[ip]);v.stopped=True;u.emu_stop()
        if ip==pre:
            order.append('fixed')
            v.set(0x9f39,override);u.reg_write(UC_X86_REG_IP,pre_next)
        if ip==roll_at:
            bound=unpack('<H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),2))[0]
            order.append(bound);v.set(0x7c93,roll);u.reg_write(UC_X86_REG_IP,ip+5)
        if ip==op:
            order.append('ordinary')
            v.set(0x9f35,have_enemy);u.reg_write(UC_X86_REG_IP,op_next)
    v.u.hook_add(UC_HOOK_CODE,hook)
    for signal,phase,override,block,block2,roll,have_enemy in product([2,4,5,1080],[1,2,3,4],[0,29],[0,1],[0,1],[1,2],[0,7]):
        order=[];visited=[]
        for addr,value in [(0x7861,signal),(0x9c1f,phase),(0x7c97,block),(0x7c99,block2)]:v.set(addr,value)
        v.call(start)
        if visited==['secondary']:order.append('pool')
        dispatch.append([region,dict(signal=signal,phase=phase,blocked=bool(block),secondaryBlocked=bool(block2)),override,roll,have_enemy,order,visited[0]])

v=c.Oracle(46)
def hook_pool(u,addr,size,_):
    if addr!=c.CODE+0x1bee:return
    bound=unpack('<H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),2))[0]
    value=1+slot%bound
    draws.append([bound,value])
    v.set(0x7861,value);v.set(0x7c93,value);u.reg_write(UC_X86_REG_IP,0x1bf3)
v.u.hook_add(UC_HOOK_CODE,hook_pool)
points=set(product(range(-1,202,4),range(-1,102,4)))
for l,t,r,b in [(42,0,42,100),(50,0,50,100),(118,0,118,100),(48,0,107,35),(48,35,79,47),
 (144,6,155,13),(156,0,200,61),(179,61,186,67),(52,48,56,58),(57,46,73,62),(105,9,146,21),
 (97,31,126,45),(99,53,130,68),(162,85,200,100),(61,41,76,48),(163,38,186,56)]:
    points.update(product((l-1,l,r,r+1),(t-1,t,b,b+1)))
east=[]
seen=set()
for (x,y),flag,slot in product(sorted(points),(0,0x7fff,0x8000,0xffff),(0,3,6)):
    v.set(0x9f27,x&65535);v.set(0x9f29,y&65535);v.set(0x9f2d,flag)
    draws=[];v.call(0x1ba6)
    pool=[v.get(0x9f3b+2*i) for i in range(v.get(0x9f4f))]
    selected=v.get(0x9f37)
    if selected:seen.add(selected)
    east.append([dict(x=x,y=y,areaFlag=flag),pool,draws,selected])
assert seen=={2,8,9,10,11,12,13}
south=[]
v=c.Oracle(48)
def hook_south(u,addr,size,_):
    ip=addr-c.CODE
    if ip in (0x37d,0x396,0x495,0x4a3):
        endpoint.append({0x37d:'pickup',0x396:'fixed',0x495:'pool',0x4a3:'clock'}[ip])
        v.stopped=True;u.emu_stop()
    if ip in (0x1cc8,0x03bd):
        bound=unpack('<H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),2))[0]
        draws.append(bound);v.set(0x7c93,dragon_roll if bound==3 else 2)
        u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook_south)
for x,signal,phase,flag,first,second,seen,dragon_roll in product((122,123,140,141),(2,4,75),(1,2,3,4),(0,65535),(0,1),(0,1),(0,1),(1,2,3)):
    ctx=dict(area=3,x=x,y=129,signal=signal,phase=phase,areaFlag=flag,first=first,second=second,seen=seen)
    for offset,value in ((0x9f27,x),(0x9f29,129),(0x7861,signal),(0x9c1f,phase),(0x9f2d,flag),
                         (0x8ab9,first),(0x8abb,second),(0x8b4f,seen),(0x7c97,0),(0x7c99,0),(0x9f39,0)):
        v.set(offset,value)
    endpoint=[];draws=[];v.call(0x376)
    assert len(endpoint)==1
    south.append([ctx,dragon_roll,draws,endpoint[0]])
js='''
const assert=require('node:assert/strict')
const {regionalEncounterPriority:f,regionalSecondaryPool:p,regionalSecondary:s}=require('./rng/regional-secondary-pools.cjs')
const {supportsSecondary}=require('./rng/secondary-registry.cjs')
const [dispatch,east,south]=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [region,ctx,forced,roll,enemy,order,want] of dispatch){
 const seen=[]
 const draw=max=>{seen.push(max);return roll}
 const got=f(region,ctx,draw,{fixed:()=>{seen.push('fixed');return forced},ordinary:()=>{seen.push('ordinary');return enemy},pool:()=>{seen.push('pool');return []}})
 // At the original secondary ENTRY, an empty modeled pool is represented by the clock fallback.
 assert.deepEqual(got,{kind:want==='secondary'?'clock':want,id:want==='fixed'?forced:want==='enemy'?enemy:0})
 assert.deepEqual(seen,order)
}
for(const [ctx,pool,draws,selected] of east){
 assert.deepEqual(p('east',ctx),pool,JSON.stringify(ctx))
 let i=0;const draw=max=>{const d=draws[i++];assert.ok(d);assert.equal(max,d[0]);return d[1]}
 assert.equal(s('east',ctx,draw),selected,JSON.stringify(ctx))
 assert.equal(i,draws.length)
 for(const id of pool)assert(supportsSecondary('east',id))
}
const {regionalDragonOpportunity:fixed}=require('./rng/east-dragons-study.cjs')
for(const [ctx,roll,draws,endpoint] of south){
 const seen=[]
 const draw=max=>{seen.push(max);return max===3?roll:2}
 let pooled=false
 const got=f('south',ctx,draw,{fixed,pool:()=>{pooled=true;return []}})
 assert.deepEqual(got,{kind:endpoint==='pool'?'clock':endpoint,id:endpoint==='fixed'?29:0},JSON.stringify(ctx))
 assert.equal(pooled,endpoint==='pool')
 assert.deepEqual(seen,draws,JSON.stringify(ctx))
}
console.log(south.length+' original South rare-dragon handoff cases, including guard and clock/pickup precedence, matched.')
console.log(dispatch.length+' original four-region precedence cases and '+east.length+' original East ordered pool/selection cases matched.')
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([dispatch,east,south]),text=True,check=True)
