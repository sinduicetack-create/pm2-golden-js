from pathlib import Path
from struct import pack,unpack
import importlib,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]; study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX,UC_X86_REG_CS,UC_X86_REG_DS,UC_X86_REG_SS,UC_X86_REG_SP,UC_X86_REG_IP
class Oracle(c.Oracle):
 def call(self,offset,*args):
  self.stopped=False
  for r,v in [(UC_X86_REG_CS,c.CODE>>4),(UC_X86_REG_DS,c.DATA>>4),(UC_X86_REG_SS,c.STACK>>4),(UC_X86_REG_SP,0xF000)]: self.u.reg_write(r,v)
  stack=[c.RET,c.CODE>>4,*args];self.u.mem_write(c.STACK+0xF000,pack('<'+'H'*len(stack),*stack))
  self.u.emu_start(c.CODE+offset,c.CODE+c.RET+1,count=20000)
  assert self.stopped,hex(offset)
v=Oracle(26)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(26) if t==3}
events=[];draw=[]
def hook(u,addr,size,_):
 ip=addr-c.CODE
 if ip not in far:return
 op=far[ip];sp=u.reg_read(UC_X86_REG_SP)
 if op==(30,0x11cb): draw.append(list(unpack('<3H',u.mem_read(c.STACK+sp,6))))
 if op==(30,0x1190):events.append([draw[:],0]);draw.clear()
 if op==(29,0x128c):
  assert events
  events[-1][1]=unpack('<H',u.mem_read(c.STACK+sp,2))[0]
 u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
rows={}
for entry in range(1,12):
 v.set(0x9d31,entry);v.set(0x9af9,5)
 for x in range(0x64fe,0x6594,2):v.set(x,0)
 events.clear();draw.clear()
 v.call(0x238e)
 if entry==1:v.call(0x282a)
 v.call(0x284a)
 rows[entry]=events[:]

js = """const a=require('node:assert/strict'),C=require(process.argv[1]),rows=JSON.parse(require('fs').readFileSync(0,'utf8')); for(const [entry,frames] of Object.entries(rows)) a.deepEqual(C.danceMotion(Number(entry)).map(p=>[[[p.column,p.y,p.pose]],p.ticks]),frames,entry);"""
module="./"+(sys.argv[1] if len(sys.argv)>1 else "rng/royal-dance-motion.cjs")
subprocess.run(['node','-e',js,module],cwd=root,input=json.dumps(rows),text=True,check=True)
print(f'{sum(len(x) for x in rows.values())} exact native poses, coordinates and delays across {len(rows)} entrants.')
