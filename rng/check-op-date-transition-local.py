from pathlib import Path
import importlib,os,sys
from struct import pack,unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
v=c.Oracle(11)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(11) if t==3}
events=[]
tail=False
def hook(u,address,size,_):
    ip=address-c.CODE
    if ip==0xf07 and not tail:
        v.stop(u,address,size,_)
        return
    # Same-segment platform setup not part of the cue audit.
    if ip==0xe1b:
        u.reg_write(UC_X86_REG_IP,ip+4)
        return
    if ip not in far:return
    target=far[ip]
    sp=c.STACK+u.reg_read(UC_X86_REG_SP)
    args=unpack('<6H',u.mem_read(sp,12))
    if target==(11,0xbcc):events.append(('date',*args[:3]))
    if target==(10,0x8b):events.append(('asset',args[0]))
    if target==(10,0xc89):events.append(('xy',*args[:2]))
    if tail and target in ((2,0x44),(2,0x45)):
        u.reg_write(UC_X86_REG_SP,sp-c.STACK+2)
    if tail and target in ((11,0x1ec7),(11,0x1e78)):
        events.append(('fade',target[1]))
    if target==(5,0x1a4):events.append(('format',args[2],args[4]))
    if target==(11,0x1ab7):events.append(('caption',args[0],args[2]))
    if target==(29,0x128c):events.append(('wait',args[0]))
    if target==(12,0x1cca):events.append(('track',args[0]))
    if target==(12,0x1dbd):events.append(('stop',))
    if target==(5,0x48):
        events.append(('surface',*args[:4]))
        u.reg_write(UC_X86_REG_SP,sp-c.STACK+12)
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
for month,day in [(1,2),(5,21),(12,31)]:
    v.set(0x7d99,month);v.set(0x7d95,day)
    events.clear()
    v.call(0xb10)
    assert events==[('wait',60),('surface',50,640,0,0),('asset',0x395),
    ('date',368,210,month),('date',476,210,day),('stop',),('wait',120)],events
events.clear();v.call(0xde9)
assert events==[('asset',0x38e),('xy',0,40),('track',3),('wait',60),
    ('caption',0x95bb,0xd04),('wait',240),('wait',60),
    ('caption',0x95bb,0xd1a),('wait',240),('wait',60),
    ('caption',0x95bb,0xd40),('wait',240),('wait',60),
    ('caption',0xd41,0xd80),('wait',240)],events
print('Original O010 date insert and O004 first G03 request verified.')

# O004's tail stays in the same routine; enter via its saved-DS frame.
v.u.mem_write(c.CODE+0xfe00,b'\x1e\xe9'+pack('<H',(0xf07-0xfe04)&0xffff))
tail=True
events.clear();v.call(0xfe00)
assert events==[('fade',0x1ec7),('wait',10),('format',0xd81,0x7d75),('caption',0x95bb,0xdb8),('wait',240),
    ('wait',60),('asset',0x38f),('xy',0,40),('fade',0x1e78),('wait',120),('caption',0xdb9,0xde8),('wait',240)],events
print('Original O005 transition, both caption requests and uninterrupted track verified.')
