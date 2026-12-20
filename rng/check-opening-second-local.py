"""Inspect OP cue order and arguments. Skip platform, resource and timer calls."""
from pathlib import Path
from struct import unpack
import sys, os, importlib
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP
v=c.Oracle(11)
calls={p-1:(m,n) for p,t,f,m,n in c.reloc(11) if t==3 and f==0}
events=[]
def hook(u,addr,size,_):
 ip=addr-c.CODE
 if ip in (0x605,0x612):
  u.reg_write(UC_X86_REG_SP,u.reg_read(UC_X86_REG_SP)+2)
  u.reg_write(UC_X86_REG_IP,ip+5)
  return
 if ip not in calls:return
 target=calls[ip]
 sp=c.STACK+u.reg_read(UC_X86_REG_SP)
 args=unpack('<4H',u.mem_read(sp,8))
 if target==(10,0x2604):events.append(('talk',args[1]))
 if target==(1,0x1f47):events.append(('format',args[2]))
 if target==(10,0x8b):events.append(('image',args[0]))
 if target==(10,0xc89):events.append(('xy',*args[:2]))
 if target==(29,0x128c):events.append(('delay',args[0]))
 if target==(11,0x1ab7):events.append(('caption',args[0],args[2]))
 if target==(12,0x1cca):events.append(('track',args[0]))
 u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
assert v.get(0x2748)==2
v.call(0x38a)
assert events==[('image',0x38b),('xy',0,40),('delay',60),('caption',0x2d6,0x2f5),
 ('delay',180),('delay',30),('caption',0x2f6,0x311),('delay',240),('delay',30),
 ('caption',0x33e,0x363),('delay',240)],events
print('Original 11:038A placement, three captions, six timer inputs verified.')

events.clear()
v.call(0x5cb)
assert events==[('image',0x38c),('xy',0,40),('delay',60),
 ('format',0x438),('caption',0x95bb,0x465),('delay',240),('delay',30),
 ('format',0x48a),('caption',0x95bb,0x4c3),('delay',240),('delay',30),
 ('image',0x384),('delay',180),('talk',0x4d6),('delay',30),
 ('delay',180),('talk',0x4f1),('delay',30),('delay',240),('talk',0x51a),
 ('delay',60),('format',0x56b),('caption',0x95bb,0x588),('delay',240),
 ('delay',30),('caption',0x589,0x5a8),('delay',300)],events
print('Original 11:05CB image, face, dialogue and timing verified.')
