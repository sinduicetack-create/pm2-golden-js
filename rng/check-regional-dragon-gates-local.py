'''Original southern scheduler and northern event tile, including priority.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_AX
south=n.Oracle(48)
north=n.Oracle(49)
rows=[]
def control(vm,address,size,_):
    ip=address-n.CODE
    if ip in ((0x151,0x2bc,0x37d,0x399,0x810) if area==3 else (0x136b,0x13b2,0x15db)):
        result[0]=guest.get(0x9f39) if ip in (0x810,0x15db) else 0
        if ip==0x810:
            assert vm.reg_read(UC_X86_REG_AX)==0x1a
        guest.stop(vm,address,size,None)
        return
    if size!=5 or vm.mem_read(address,1)[0]!=0x9a:return
    if area==4 and ip==0x12c0:guest.set(0x7861,4)
    if ip in (0x1cc8,0x134b):
        draws.append(unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0])
        guest.set(0x7c93,roll)
    vm.reg_write(UC_X86_REG_IP,ip+5)
south.u.hook_add(UC_HOOK_CODE,control)
north.u.hook_add(UC_HOOK_CODE,control)
for area,guest,entry,xs,ys,signals in [
    (3,south,0x147,[122,123,130,140,141],[128,129,135,139,140],[1,2,3,4,75]),
    (4,north,0x12ba,[63,64,65,66,67],[18,19,20],[1]),
]:
    for x,y,signal,area_flag,first,second,third,seen,roll in itertools.product(
        xs,ys,signals,(0,65535),(0,1),(0,1),(0,1),(0,1),(1,2,3)
    ):
        values=[(0x9f27,x),(0x9f29,y),(0x7861,signal),(0x9f2d,area_flag),(0x8ab9,first),
                (0x8abb,second),(0x8abd,third),(0x8b4f,seen),(0x9f39,0)]
        for offset,value in values:guest.set(offset,value)
        result=[None];draws=[]
        guest.call(entry)
        assert result[0] is not None
        rows.append([dict(area=area,x=x,y=y,signal=signal,areaFlag=area_flag,first=first,second=second,third=third,seen=seen),roll,draws,result[0]])

js='''
const a=require('node:assert/strict'),{regionalDragonOpportunity:f}=require('./rng/east-dragons-study.cjs');
const counts={3:0,4:0};
for(const [args,roll,draws,result] of JSON.parse(require('fs').readFileSync(0,'utf8'))){
 const found=[];
 a.equal(f(args,n=>{found.push(n);return roll;}),result,JSON.stringify(args));
 a.deepEqual(found,draws,JSON.stringify(args));counts[args.area]++;
}
console.log('Original dragon gate/decision draws matched:',counts);
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
