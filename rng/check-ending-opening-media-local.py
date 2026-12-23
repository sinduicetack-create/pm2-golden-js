"""Trace the original evaluator wrappers and Opening 11:193B without executing multimedia."""
from itertools import product
from pathlib import Path
from struct import unpack
import importlib,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.dont_write_bytecode=True
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
def bind(seg,observe):
 v=c.Oracle(seg)
 refs={p-1:(t,f,m,n) for p,t,f,m,n in c.reloc(seg) if t==3}
 def hook(u,addr,z,d):
  ip=addr-c.CODE
  if ip not in refs:return
  t,f,m,n=refs[ip]
  if f==0 and m==seg:return
  sp=u.reg_read(UC_X86_REG_SP);args=unpack('<12H',u.mem_read(c.STACK+sp,24))
  pop=observe(ip,m,n,args)
  if pop:u.reg_write(UC_X86_REG_SP,sp+pop)
  u.reg_write(UC_X86_REG_IP,ip+5)
 v.u.hook_add(UC_HOOK_CODE,hook)
 return v
captured=[]
variants=[(87,0x5e0,0x7d0,5),(86,0x1a70,0x1c60,6),(87,0x1d8,0x3c8,151)]
for seg,entry,format_at,sin in variants:
 voice=[]
 def trace(ip,m,n,args):
  if ip==format_at:voice.append(args[4])
 v=bind(seg,trace)
 for illness,a,b,group,enabled in product([0,9,10,49,50],[(1,2),(5,2),(8,3),(11,2),(1,4)],[(2,2),(4,2),(8,3),(14,2),(2,4)],range(1,8),[0,1]):
  voice.clear()
  for key,value in {0x49a:enabled,0x7dbd:illness,0x9c41:a[0],0x9c45:a[1],0x9c47:b[0],0x9c4b:b[1],0x9c33:group}.items():v.set(key,value)
  v.call(entry)
  captured.append([dict(sin=sin,illness=illness,studyIndex=a[0],studyTier=a[1],workIndex=b[0],workTier=b[1],careerGroup=group),enabled,voice[:]])
steps=[]
def trace_finale(ip,m,n,args):
 if (m,n)==(10,0x8b):steps.append(['resource',args[0]])
 if (m,n)==(29,0x128c):steps.append(['wait',args[0]])
 if (m,n)==(10,0x4fc):steps.append(['brush',args[0]])
 if ip==0x1a26:steps.append(['credit',args[0],args[1]])
 # Pascal geometry and text imports release their own operands.
 pops={0x198f:12,0x19db:4,0x19e6:4,0x19f4:6,0x1a02:6,0x1a0d:4,0x1a13:2,0x1a26:12,0x1a31:4,0x1a37:2,0x1a51:12}
 return pops.get(ip)
b=bind(11,trace_finale)
b.call(0x193b)
assert steps==[['wait',60],['resource',0x391],['wait',120],['resource',0x393],['resource',0x392],['brush',1],['wait',60],['credit',24,0x1912],['wait',180]],steps
# Keep actual 20 brush endpoints and ten-tick pacing grounded in the style-1 loop.
base,_,_=c.seg[10];body=c.b[base:base+c.seg[10][1]]
assert body[0x5a3:0x5a8]==bytes.fromhex('c7 46 e8 02 00')
assert body[0x751:0x754]==bytes.fromhex('83 c1 0a')
assert body[0x767:0x76b]==bytes.fromhex('83 7e ea 15')
check="""const A=require('node:assert/strict'),m=require('./rng/ending-opening-media.cjs');
const rows=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
for(const [q,enabled,ids] of rows)A.deepEqual(enabled?m.assessRaw(q):[],ids,q);
A.deepEqual([0,60,179,180,189,190,379,380,439,440,620].map(t=>m.openingFinaleStage(t,20).index),[0,1,1,2,2,3,21,22,22,23,23]);
console.log(rows.length+' original ending narrator routes, and original O008 order / hold points match.');
"""
subprocess.run(['node','-e',check],cwd=root,input=json.dumps(captured),text=True,check=True)
