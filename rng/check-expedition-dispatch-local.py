"""Isolated original map dispatch precedence; control selectors only, not gameplay."""
from pathlib import Path
import importlib,itertools,os,sys
p=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(p));os.chdir(p)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP
maps=[
 (46,0x376,0x37d,0x38b,0x38f,0x396,0x3bd,0x3ce,0x3d2,0x3dc,0x495,0x4a3),
 (47,0x378,0x37f,0x38d,0x391,0x398,0x3bf,0x3d0,0x3d4,0x3de,0x497,0x4a5),
 (48,0x376,0x37d,0x38b,0x38f,0x396,0x3bd,0x3ce,0x3d2,0x3dc,0x495,0x4a3),
 (49,0x42c,0x433,0x441,0x445,0x44c,0x473,0x484,0x488,0x492,0x54b,0x559),
]
cases=0
for seg,start,pick,pre,pre_next,fixed,roll_at,op,op_next,enemy,secondary,clock in maps:
 v=c.Oracle(seg)
 result=None; draws=0
 def hook(u,addr,size,_):
  global result,draws
  ip=addr-c.CODE
  routes={pick:'pickup',fixed:'fixed',enemy:'enemy',secondary:'secondary',clock:'clock'}
  if ip in routes:
   result=routes[ip];v.stopped=True;u.emu_stop()
  if ip==pre:
   v.set(0x9f39,override);u.reg_write(UC_X86_REG_IP,pre_next)
  if ip==roll_at:
   assert int.from_bytes(u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),2),'little')==2
   draws+=1;v.set(0x7c93,roll);u.reg_write(UC_X86_REG_IP,ip+5)
  if ip==op:
   v.set(0x9f35,have_enemy);u.reg_write(UC_X86_REG_IP,op_next)
 v.u.hook_add(UC_HOOK_CODE,hook)
 for signal,phase,override,block,block2,roll,have_enemy in itertools.product([2,4,5],[1,3,4],[0,1],[0,1],[0,1],[1,2],[0,1]):
  result=None;draws=0
  for addr,value in [(0x7861,signal),(0x9c1f,phase),(0x7c97,block),(0x7c99,block2)]:v.set(addr,value)
  v.call(start)
  eligible=signal!=4 and not override and signal!=2 and phase not in [3,4]
  expect='pickup' if signal==4 else 'fixed' if override else 'clock' if not eligible else 'enemy' if block==0 and roll==1 and have_enemy else 'clock' if block2 else 'secondary'
  assert (result,draws)==(expect,int(eligible and not block)),(seg,signal,phase,override,block,block2,roll,have_enemy,result,draws)
  cases+=1
print(f'{cases} original dispatch route cases matched (callbacks stubbed).')

# Check the three actual permanent prepasses without faking a fixed event.
for seg,entry in [(46,0x1ec1),(47,0x1f5d),(49,0x292c)]:
    probe=c.Oracle(seg)
    for wet,x,y,old in itertools.product((0,65535),(0,64,123,140),(0,19,129,139),(0,29)):
        for offset,value in [(0x9f2d,wet),(0x9f27,x),(0x9f29,y),(0x9f39,old)]:
            probe.set(offset,value)
        probe.call(entry)
        assert probe.get(0x9f39)==0
print('192 East/West/North timer prepasses clear the code. This does not exclude terrain events.')
