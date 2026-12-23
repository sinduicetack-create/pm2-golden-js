from pathlib import Path
import os,sys,importlib,json,hashlib
from struct import unpack
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
res={}
for k,lo,hi,entry in [(92,39,46,0x2954),(93,47,54,0x2d61),(94,55,62,0x2185),(95,63,63,0x454)]:
 if not entry:continue
 sc=c.Oracle(k); base,length,_=c.seg[k]
 external={i-1:(m,n) for i,t,f,m,n in c.reloc(k) if (t,f)==(3,0) and m!=k}
 rows={}; marks=[]
 def observe(u,addr,size,_):
  ip=addr-c.CODE
  if ip not in external:return
  sp=u.reg_read(UC_X86_REG_SP);args=unpack('<7H',u.mem_read(c.STACK+sp,14))
  ref=external[ip]
  if ref==(10,0x2502):marks.append(['portrait',args[1],ip])
  if ref==(1,0x1f47):marks.append(['format',args[2],list(args[4:6])])
  if ref==(10,0x2604) and args[1]!=0x95bb:marks.append(['line',args[1]])
  if ref==(113,0x1940):marks.append(['scene'])
  if ref==(113,0x198b):marks.append(['special',args[0]])
  if ref==(29,0x1488):marks.append(['audio',*args[:4]])
  u.reg_write(UC_X86_REG_IP,ip+5)
 sc.u.hook_add(UC_HOOK_CODE,observe)
 for n in range(lo,hi+1):
  rows[n]=[]
  for var in range(1,4):
   marks.clear(); sc.set(0x9c35,n); sc.set(0x9c37,var);sc.call(entry)
   rows[n].append(marks[:])
 res[k]={'segment':[base,length,hashlib.sha256(c.b[base:base+length]).hexdigest()],'routes':rows}
known=json.loads((root/'rng'/'dominant-career-scenes.json').read_text(encoding='utf-8'))
base=c.seg[62][0]
for segment,v in res.items():
 for code,routes in v['routes'].items():
  actual_segment,title,variants=known[str(code)]
  assert actual_segment==segment and title==c.w(base+c.w(base+0xc02+2*(code-1))+8)
  for variation,(route,(portrait,lines)) in enumerate(zip(routes,variants),1):
   native=next(m[1] for m in route if m[0]=='portrait')
   special={(40,1):199,(58,1):199,(61,2):202}
   assert native==0x3000 if (code,variation) in special else portrait==20+(native-0x6aae)//30
   if (code,variation) in special:assert portrait==special[code,variation]
   assert lines==[[m[1],int(m[0]=='format' and m[2][0]==0x7d75)] for m in route if m[0] in ['line','format']]
   assert not any(m[0]=='special' for m in route)
print('75 original dominant-career narrative, denomination and portrait routes matched.')
