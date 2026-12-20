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

# The January 2 preview is planet 6, style 1. Rendering/Windows calls are
# captured at their boundaries; no glyph-rendering delays are simulated here.
guardian=False
def guardian_hook(u,address,size,_):
    ip=address-c.CODE
    if not guardian or ip not in far:return
    target=far[ip]
    sp=c.STACK+u.reg_read(UC_X86_REG_SP)
    args=unpack('<10H',u.mem_read(sp,20))
    if target==(11,0x1a78):events.append(('style',v.get(0x785f)))
    if target==(10,0x8b):events.append(('load',args[0]))
    if target==(10,0xc89):events.append(('draw',*args[:2]))
    if target==(10,0x2502):events.append(('face',args[0]))
    if target==(10,0x2604):events.append(('dialogue',args[0],args[1]))
    if target==(10,0x2c49):events.append(('clear',args[0]))
    if target==(1,0x1f47):events.append(('format',args[2],args[4],args[6],args[8]))
    if target==(11,0x1ab7):events.append(('narration',args[0],args[2]))
    if target==(29,0x17fa):events.append(('hide',args[0]))
    if target==(29,0x128c):events.append(('wait',args[0]))
    if target==(12,0x1cca):events.append(('track',args[0]))
    if target==(12,0x1dbd):events.append(('stop',))
    if target in ((2,0x44),(2,0x45)):u.reg_write(UC_X86_REG_SP,sp-c.STACK+2)
    u.reg_write(UC_X86_REG_IP,ip+5)

v=c.Oracle(11)
v.set(0x7da5,6)
v.call(0x1a78)
assert v.get(0x785f)==1 and v.get(0x294)==0x37f
name=v.u.mem_read(c.DATA+0x2632,24).split(bytes([0]),1)[0]
assert name.decode('cp950')=='\u571f\u661f\u795e\u6492\u5766'
v.u.hook_add(UC_HOOK_CODE,guardian_hook)
guardian=True
events.clear();v.call(0x1168)
assert events==[('style',1),('wait',30),('load',0x37f),('face',11),
    ('wait',240),('format',0xfc0,0x7d75,0x7d5d,0x2632),
    ('dialogue',11,0x95bb),('wait',30),('clear',11),('wait',300),
    ('dialogue',11,0xfe3)],events
events.clear();v.call(0x15bf)
assert events==[('wait',30),('wait',60),('hide',11),('load',0x390),('draw',0,40),
    ('load',0x37f),('face',11),('wait',240),('dialogue',11,0x1316),
    ('wait',30),('clear',11),('wait',240),('dialogue',11,0x1339),
    ('wait',30),('clear',11),('wait',240),('dialogue',11,0x1376),
    ('wait',30),('clear',11),('wait',300),('dialogue',11,0x1399),
    ('dialogue',11,0x13b0),('hide',11),('wait',120),('wait',60),
    ('narration',0x1593,0x15be),('wait',240)],events
print('Original style-1 guardian, O006 rendering calls, and uninterrupted G03 verified.')

# 11:193B final title: capture the original data requests and GDI
# arguments, leaving the variable-duration renderer behind the stub.
v=c.Oracle(11)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(11) if t==3}
events=[]
def finale_hook(u,address,size,_):
    ip=address-c.CODE
    if ip not in far:return
    target=far[ip]
    sp=u.reg_read(UC_X86_REG_SP)
    args=unpack('<8H',u.mem_read(c.STACK+sp,16))
    if target==(29,0x128c):events.append(('wait',args[0]))
    if target==(10,0x8b):events.append(('art',args[0]))
    if target==(10,0xc89):events.append(('draw',*args[:2]))
    if target==(10,0x2d66):events.append(('mask-draw',*args[:2]))
    if target==(10,0x4fc):events.append(('effect',args[0]))
    if target==(5,0x48):
        events.append(('rect',*args[:4]))
        u.reg_write(UC_X86_REG_SP,sp+12)
    if target[0]==2:
        per={0x15a:2,0x2:2,0x14:3,0x9:3,0x57:1,0x2d:2,0x21:6}[target[1]]
        if target[1]==0x14:events.append(('cursor',args[1],args[0]))
        if target[1]==0x21:events.append(('credit',args[1],args[0]))
        u.reg_write(UC_X86_REG_SP,sp+per*2)
    assert target not in ((12,0x1cca),(12,0x1dbd))
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,finale_hook)
v.call(0x193b)
assert events==[('wait',60),('art',0x391),('draw',0,40),('wait',120),
    ('rect',218,448,0,0),('art',0x393),('art',0x392),('mask-draw',0,0),('effect',1),
    ('wait',60),('cursor',64,300),('credit',0x1912,24),('rect',320,320,280,60),('wait',180)],events
print('Original O007/O008/M title, mask viewport, copyright and uninterrupted G03 verified.')


# The ten date mappings share three native dialogue scripts. Validate the
# actual style selector separately, since the rendering hook stubs it.
v=c.Oracle(11)
style_calls={
 1:[0xfc0,0xfe3,0x1316,0x1339,0x1376,0x1399,0x13b0],
 2:[0x104c,0x1073,0x13df,0x1402,0x1449,0x1478,0x148f],
 3:[0x10de,0x1101,0x14be,0x14e1,0x1528,0x1557,0x156e],
}
profiles=[]
birthdays=[(7,23),(6,22),(3,21),(5,21),(11,23),(4,20),(1,2),(1,20),(2,19),(10,24)]
for planet,(month,day) in enumerate(birthdays):
    v.set(0x7da5,planet)
    v.call(0x1a78)
    style=v.get(0x785f)
    name=0x25a2+24*planet
    assert v.u.mem_read(c.DATA+name,24).split(b'\0',1)[0].decode('cp950')
    assert v.get(0x288+2*planet)==0x379+planet
    profiles.append(dict(month=month,day=day,planet=planet,style=style,face=187+planet,name=name,lines=style_calls[style]+[0x1593]))
v.u.hook_add(UC_HOOK_CODE,guardian_hook)
for profile in profiles:
    v.set(0x7da5,profile['planet']);v.set(0x785f,profile['style'])
    events.clear()
    v.call(0x1168);v.call(0x15bf)
    actual=[e[1] for e in events if e[0]=='format']+[e[2] for e in events if e[0]=='dialogue' and e[2]!=0x95bb]
    assert actual==profile['lines'][:-1],(profile,actual)
    assert [e[1] for e in events if e[0]=='wait']==[30,240,30,300,30,60,240,30,240,30,240,30,300,120,60,240]
    assert [e[1] for e in events if e[0]=='load']==[0x379+profile['planet'],0x390,0x379+profile['planet']]
import json,subprocess
root=Path(__file__).resolve().parents[1]
js="""
const a=require('node:assert/strict'),{openingProfile:p}=require('./rng/opening-profile.cjs')
for(const f of JSON.parse(require('node:fs').readFileSync(0,'utf8')))a.deepEqual(p(f.month,f.day),f)
"""
subprocess.run(['node','-e',js],input=json.dumps(profiles),text=True,cwd=root,check=True)
print('Ten original guardian portraits, name slots, three dialogue styles and common cue timings.')
