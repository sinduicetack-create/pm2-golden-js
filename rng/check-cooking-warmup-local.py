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

import inspect
scope=vars(c).copy()
src=inspect.getsource(c.Oracle.call).replace('count=1500','count=200000')
exec(src.strip(),scope)
v=c.Oracle(25)
v.call=scope['call'].__get__(v)
far={i-1:(m,n) for i,t,f,m,n in c.reloc(25) if (t,f)==(3,0) and m!=25}
trace=[]
tick=deadline=0
def observe(u,address,size,_):
 global tick,deadline
 ip=address-c.CODE
 t=far.get(ip)
 if not t:return
 args=unpack('<6H',u.mem_read(c.STACK+u.reg_read(UC_X86_REG_SP),12))
 if t==(13,0xdb2):trace.append(('shuffle',args[0]));v.set(0x7c93,1)
 if t==(10,0x8b):trace.append(names.get(args[0],args[0]))
 if t==(10,0x2604) and args[1] in (0x1495,0x14a0,0x14ab):trace.append(('judge',args[1],tick))
 if t==(30,0x10b0):trace.append('frame')
 if t==(30,0x1190):trace.append('paint')
 if t==(29,0x12c1):deadline=tick+args[0]
 if t==(29,0x128c):trace.append(('hold',args[0]));tick+=args[0]
 if t==(30,0x11cb):trace.append((1,*args[:3]))
 if t==(30,0x14d4):trace.append(args[:4])
 if t==(29,0x1379):v.set(0x7867,max(0,deadline-tick))
 u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,observe)
a,_,_=c.seg[25]
assert c.b[a+0x36:a+0x42]==bytes.fromhex('c7068048a401c70682483c00')
v.set(0x4880,420);v.set(0x4882,60)
for entry in (0x2009,0x2094,0x1803,0x1d4d):
 trace.clear();v.call(entry)
 if entry==0x2094:assert trace==['C001A2M.DAT','C001A2.DAT']
intro=trace[1:7]
trace.clear();v.call(0x1d88)
frames=[]
for cmd in trace:
 if cmd=='frame':frames.append([])
 elif isinstance(cmd,tuple) and cmd[0] in (2,3):frames[-1].append(cmd)
assert len(frames)==40 and all(len(frame)==8 for frame in frames)
assert trace.count(('hold',12))==40
trace.clear();v.call(0x1e1a)
assert trace==['frame',*intro,'C001B3M.DAT','C001B3.DAT',(1,0,0,0),'paint']
trace.clear();v.call(0x20c0)
assert trace==['C002AM.DAT','C002A.DAT','C001B4M.DAT','C001B4.DAT']
v.set(0x4884,120);v.set(0x4886,60);v.call(0x1991)
trace.clear();tick=0;v.call(0x1e7a)
assert trace.count(('shuffle',6))==40
serving=[]
for cmd in trace:
 if cmd=='frame':serving.append([])
 elif isinstance(cmd,tuple) and cmd[0]==2:serving[-1].append(cmd)
assert len(serving)==45 and all(len(frame)==6 for frame in serving)
assert trace.count((1,0,0,0))==trace.count((4,0,0,0))==45
assert trace.count(('hold',12))==45
judges=[(pos,time) for at,pos,time in (t for t in trace if isinstance(t,tuple) and t[0]=='judge')]
assert judges==[(0x1495,120),(0x14a0,300),(0x14ab,480)]
import json,subprocess
root=Path(__file__).resolve().parents[1]
js='''
const a=require('node:assert/strict'),{cookingWarmupFrame,cookingServingIntroFrame,cookingJudgeCue}=require('./rng/iso-media.cjs')
const [warmup,serving,judges]=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
for(const [i,blits] of warmup.entries())a.deepEqual(cookingWarmupFrame(i),blits)
for(const [i,blits] of serving.entries())a.deepEqual(cookingServingIntroFrame(i),blits)
for(let i=0;i<45;i++)a.equal(cookingJudgeCue(i+41),judges.find(([,time])=>i*12>=time&&i*12<time+60)?.[0]??null)
'''
subprocess.run(['node','-e',js],input=json.dumps([frames,serving,judges]),text=True,cwd=root,check=True)
print('40 original cooking warmup passes, 320 masked sprite draws, two timed windows, the counter transition, and 45 formal cooking passes (270 draws) and the timing of three original judge labels.')
