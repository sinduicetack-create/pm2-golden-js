"""Verify three native noncombat venue/mask and viewport IDs and placement and first displayed sprite passes (not timing)."""
from pathlib import Path
import importlib,os,sys
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

u002=c.b.index(b'FESTIVAL'+bytes([92])+b'U002.DAT')-1
first_block=u002&~511
names={}
for start in range(0x140,0x191,16):
    base=first_block+(start-0x180)//16*512
    for i in range(start,start+16):
        size=c.b[base]
        names[i]=c.b[base+1:base+1+size].decode('ascii').split(chr(92))[-1]
        base+=1+size
for index,segment,entry,stageEntry,stage in [
    (2,26,0x1f2d,0x1f57,'G004.DAT'),
    (3,23,0x244c,0x2364,'C003B.DAT'),
    (4,25,0x1fdd,0x2009,'C001B1.DAT'),
]:
    v=c.Oracle(segment)
    far={i-1:(m,n) for i,t,f,m,n in c.reloc(segment) if t==3}
    calls=[]
    def hook(u,address,size,_):
        ip=address-c.CODE
        target=far.get(ip)
        if not target:return
        args=unpack('<4H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),8))
        if target==(10,0x8b):calls.append(names[args[0]])
        elif target in ((30,0xf24),(30,0x11ec)):calls.append(args)
        elif target in ((10,0x2d66),(30,0x1092)):
            if target==(10,0x2d66):calls.append(args[:2])
            v.stop(u,address,size,_)
            return
        u.reg_write(UC_X86_REG_IP,ip+5)
    v.u.hook_add(UC_HOOK_CODE,hook)
    v.call(entry)
    assert calls==[f'WSS{index}M.DAT',f'WSS{index}.DAT',(48,30)],calls
    calls.clear()
    v.call(stageEntry)
    assert calls==[(104,94,432,180)]*2+[stage],calls
print('Original venue masks and original 432x180 presentation backgrounds matched for all three contests.')


# The two static browser compositions use the original first on-stage draw.
# Record native source atlas IDs, blit slots, x octets, y pixels and source indices.
for seg,load,setup,draw,loads,blits in [
    (23,0x2364,[0x20fc,0x21e2],0x203a,['C003B.DAT','C003AM.DAT','C003A.DAT'],
     [(1,17,73,0),(1,5,77,2),(1,3,81,4),(1,28,79,6),(1,35,73,8),
      (1,49,82,10),(1,40,79,11),(1,9,89,12),(1,21,74,13)]),
    (25,0x2009,[0x1803],0x1d4d,['C001B1.DAT','C001B2M.DAT','C001B2.DAT','C001A1M.DAT','C001A1.DAT'],
     [(2,29,89,5),(2,40,89,11),(2,23,89,24),(2,14,89,19),(2,44,89,29),(2,1,89,15),(1,0,0,0)]),
]:
    v=c.Oracle(seg)
    far={i-1:(m,n) for i,t,f,m,n in c.reloc(seg) if (t,f)==(3,0) and m!=seg}
    found=[]
    slots=[]
    drawn=[]
    def observe(u,address,size,_):
        ip=address-c.CODE
        t=far.get(ip)
        if not t:return
        args=unpack('<6H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),12))
        if t==(10,0x8b):found.append(names[args[0]])
        if t==(30,0x11a4):slots.append((1,args[0]))
        if t==(30,0x1362):slots.append((args[5],args[0]))
        if t==(30,0x11cb):drawn.append((1,*args[:3]))
        if t==(30,0x14d4):drawn.append(args[:4])
        u.reg_write(UC_X86_REG_IP,ip+5)
    v.u.hook_add(UC_HOOK_CODE,observe)
    v.call(load)
    assert found==loads and slots==([(1,0)] if seg==23 else [(1,2),(2,1)]),(found,slots)
    for entry in setup:v.call(entry)
    v.call(draw)
    assert drawn==blits,drawn
print('Original art roster (9 poses) and cooking roster (6 poses and foreground) matched, without animation timing.')

# Verify art opening and judging: original first draw plus 20 advances.
v=c.Oracle(23)
native=[]
def blit_art(u,addr,size,_):
    if addr!=c.CODE+0x2271:return
    native.append(list(unpack('<3H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),6))))
    u.reg_write(UC_X86_REG_IP,0x2276)
v.u.hook_add(UC_HOOK_CODE,blit_art)
v.call(0x20fc)
v.call(0x21e2)
assert v.get(0x9af9)==12
for _ in range(21):
    for role in range(9):
        v.call(0x223f,role)
a,_,_=c.seg[23]
assert c.b[a+0x005a:a+0x0060]==bytes.fromhex('c70610470400')
assert c.b[a+0x08d1:a+0x08d8]==bytes.fromhex('6a14900ee88f17')
assert len(native)==189
frames=[native[i:i+9] for i in range(0,len(native),9)]
import json,subprocess
root=Path(__file__).resolve().parents[1]
js="""
const assert=require('node:assert/strict'),{artContestFrame}=require('./rng/iso-media.cjs')
const expected=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
for(const [tick,frame] of expected.entries())assert.deepEqual(artContestFrame(tick),frame)
"""
subprocess.run(['node','-e',js],input=json.dumps(frames),text=True,cwd=root,check=True)
print('Native art entry and 20 judging passes: all 189 blits, 9 positions, source frame wrap and timer operands.')
