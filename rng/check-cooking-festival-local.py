"""Run original six contestants, signed score arithmetic, and top-three selection in RAM."""
from pathlib import Path
import importlib,itertools,json,os,subprocess,sys
from struct import unpack
root=Path(__file__).resolve().parents[1]; study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
cal=importlib.import_module('calendar-oracle')
from rel import reloc,b,seg
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX,UC_X86_REG_IP,UC_X86_REG_SP
v=cal.Oracle(25); var=cal.Oracle(13)
sig=lambda x: x if x<32768 else x-65536
var_calls={i-1 for i,t,f,m,n in reloc(13) if (t,f,m,n)==(3,0,12,0x2d)}
calls={i-1:(m,n) for i,t,f,m,n in reloc(25) if (t,f,m,n) in [(3,0,119,0xf06),(3,0,13,0xe0c),(3,0,13,0xdb2)]}
tape=[]; mode=0; servings=[]
def variation_hook(u,at,z,_):
 ip=at-cal.CODE
 if ip not in var_calls:return
 n=sig(unpack('<H',u.mem_read(cal.STACK+u.reg_read(UC_X86_REG_SP),2))[0])
 out=[0,int(n/2),n][mode]
 tape.append([0,n,out]);u.reg_write(UC_X86_REG_AX,out&65535);u.reg_write(UC_X86_REG_IP,ip+5)
var.u.hook_add(UC_HOOK_CODE,variation_hook)
def hook(u,at,z,_):
 ip=at-cal.CODE
 if ip not in calls:return
 m,n=calls[ip]; one,two=unpack('<2H',u.mem_read(cal.STACK+u.reg_read(UC_X86_REG_SP),4))
 if m==119:v.set(0x7861,int(sig(one)*sig(two)/100)&65535)
 elif n==0xe0c:var.call(0xe0c,one,two);v.set(0x7861,var.get(0x7861))
 else:
  out=servings.pop(0) if one==6 else (1 if mode==0 else one)
  tape.append([1,one,out]);v.set(0x7c93,out)
 u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
fixtures=[]
for sense,cooking,rival_sense,rival_cooking,recipe,mode in itertools.product([0,90,250,547,999],[0,50,100],[40,200],[10,85],[0,1],range(3)):
 tape.clear()
 for k,n in [(0x7d33,sense),(0x7d51,cooking),(0x8b27,rival_sense),(0x8b25,rival_cooking),(0x8a89,recipe),(0x7d91,14)]:v.set(k,n)
 common=[1,2,3,4,5,6]
 for i,n in enumerate(common):v.set(0x774+i*2,n)
 servings=[(sense+i*i+mode*i+i+rival_sense)%6+1 for i in range(40)]
 v.call(0x1503)
 order=[v.get(0x774+i*2) for i in range(3)]
 assert not servings and len(tape)==40 and len(set(order))==3
 v.call(0xdd0)
 scores=[sig(v.get(0x9d4d+i*2)) for i in range(1,7)]
 rankings=[[v.get(0x9d35+k*2),sig(v.get(0x9d3b+k*2))] for k in range(3)]
 fixtures.append([[sense,cooking,rival_sense,rival_cooking,recipe],tape[:],scores,rankings,order])
base=seg[25][0]
for at,code in [(0xa35,'c7 06 33 9d f4 01'),(0xad9,'c7 06 33 9d e8 03'),(0xb7d,'c7 06 33 9d b8 0b'),(0xa86,'83 06 3d 7d 0f'),(0xb2a,'83 06 3d 7d 19'),(0xc1f,'83 06 3d 7d 28')]:
 expected=bytes.fromhex(code);assert b[base+at:base+at+len(expected)]==expected,hex(at)
js="""const a=require('node:assert/strict'),C=require('./rng/cooking-festival.cjs'),data=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [args,tape,scores,ranks,order] of data){
 const [sense,cookingHidden,rs,rc,secretRecipe]=args;
 let i=0;
 const draw=(lo,hi)=>{
  const [min,max,value]=tape[i++];a.deepEqual([lo,hi],[min,max]);return value
 };
 a.deepEqual(C.cookingServingOrder(draw),order);a.equal(i,40);
 const r=C.cookingContest({sense,cookingHidden,rivals:{'8B27':rs,'8B25':rc},secretRecipe,bag:[]},draw);
 a.equal(i,tape.length);
 a.deepEqual(r.scores,scores,JSON.stringify(args));
 a.deepEqual(r.rankings.map(({entry,score})=>[entry,score]),ranks,JSON.stringify(args));
}"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(fixtures),text=True,check=True)
print(f'{len(fixtures)} original serving orders, six-entrant scores and podiums matched; six settlement literals checked.')
