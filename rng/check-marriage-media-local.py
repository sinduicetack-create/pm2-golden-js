"""Verify all five original spouse narratives and the shared native scene."""
from pathlib import Path
import importlib,os,sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
from struct import unpack
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
textcodes=[[0xc71,0xce4,0xd43],[0xdb4,0xe1f,0xe98],[0xf09,0xf86,0xfdd],[0x1036,0x109d,0x1124],[0x11ab,0x11f8,0x124d]]
modes=[1,2,3,2,3,2,1,2,1,1]
counts={}
for planet in range(10):
 for primary in range(1,6):
  v=c.Oracle(85);v.set(0x7da5,planet);v.set(0x7caf,7);v.set(0x7cb5,primary)
  trace=[];far={i-1:(m,n) for i,t,f,m,n in c.reloc(85) if t==3}
  def hook(u,addr,size,_):
   ip=addr-c.CODE
   if ip==0x1e98:u.reg_write(UC_X86_REG_IP,0x2a68);return
   if ip not in far:return
   target=far[ip]
   sp=c.STACK+u.reg_read(UC_X86_REG_SP)
   args=unpack('<8H',u.mem_read(sp,16))
   if ip<0x0179 and target in [(10,0x8b),(10,0xc89)]:
    trace.append(('asset',args[0],args[1]) if target[1]==0x8b else ('draw',args[0],args[1]))
   if 0x2a68<ip<0x2da4:
    if target==(10,0x2c49):trace.append(('clear',args[0],args[1]))
    if target==(1,0x1f47):trace.append(('format',args[2],tuple(args[k] for k in [4,6] if args[k] in [0x7d5d,0x7d75])))
    if target==(10,0x2604):
     trace.append(('text',args[0],args[1]))
     v.stop(u,addr,size,_);return
   u.reg_write(UC_X86_REG_IP,ip+5)
  v.u.hook_add(UC_HOOK_CODE,hook);v.call(0)
  mode=modes[planet]-1;summary=(primary,mode+1)
  assert trace[:7]==[('asset',0x14e,0),('draw',0,0),('asset',0x3ad,0),('draw',480,160),('asset',0x379+planet,0),('draw',488,168),('clear',0x13,1)],trace
  expected=textcodes[primary-1][mode]
  fmt=primary==1 and mode>0 or primary==4
  if fmt:
   assert trace[-2][1]==expected,(summary,trace)
   assert trace[-2][2] == ((0x7d5d,0x7d75) if primary==4 and mode!=1 else (0x7d5d,)),(summary,trace)
   assert trace[-1]==('text',0x13,0x95bb),(summary,trace)
  else: assert trace[-1]==('text',0x13,expected),(summary,trace)
  counts[summary]=counts.get(summary,0)+1
print('50 cases verified; each uses identical backdrop/guardian frame/offsets per planet. Narration/format pointer matrix:',sorted(counts.items()))
