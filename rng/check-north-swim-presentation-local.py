"""Golden native rendering-call trace; no source media is copied."""
from pathlib import Path
from struct import pack,unpack
import hashlib,importlib,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.dont_write_bytecode=True
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_AX

def complete(v,entry,*args):
 try:return v.call(entry,*args)
 except AssertionError:
  v.u.emu_start(c.CODE+v.u.reg_read(UC_X86_REG_IP),c.CODE+c.RET+1,count=10000)
  assert v.stopped
  return v.u.reg_read(UC_X86_REG_AX)
def setup(k):
 return c.Oracle(k),{i-1:(m,n) for i,t,f,m,n in c.reloc(k) if t==3}
def words(u,n):
 sp=u.reg_read(UC_X86_REG_SP)
 return sp,unpack('<'+'H'*n,u.mem_read(c.STACK+sp,2*n))
def blob(k):
 a,n,_=c.seg[k];return a,n,hashlib.sha256(c.b[a:a+n]).hexdigest()
def script(k,entry):
 v,refs=setup(k);move,mrefs=setup(31); rows=[]; waits=[]; captions=[]; sprites=[]; music=[]; switches=[]
 def move_hook(u,addr,z,d):
  ip=addr-c.CODE
  if ip in (0x2a53,0x28d0) and u.mem_read(addr,1)[0]==0x0e:
   u.reg_write(UC_X86_REG_IP,ip+4)
  elif ip in mrefs:u.reg_write(UC_X86_REG_IP,ip+5)
 move.u.hook_add(UC_HOOK_CODE,move_hook)
 def observe(u,addr,size,_):
  ip=addr-c.CODE
  if size!=5 or u.mem_read(addr,1)[0]!=0x9a:return
  sp,args=words(u,7);ref=refs.get(ip)
  if ref in ((81,0x1a5d),(82,0x1329)):rows.append(args[:5])
  if ref==(29,0x128c):waits.append(args[0])
  if ref==(10,0x2604):captions.append((args[1],args[0]))
  if ref==(10,0x8b):sprites.append(args[0])
  if ref==(12,0x1cca):music.append(args[0])
  if ref==(31,0x2ba3):switches.append(args[0])
  if ref==(31,0x28a4):
   # Native coordinate setter; stub its redraw only by inspecting its arguments.
   assert args[:5]==(3,54,13,12,0)
  if ref==(31,0x2a26):
   for a,b in zip((0x4b16,0x4b18,0x4b1a,0x4b1c),(3,70,13,22)):move.set(a,b)
   complete(move,0x2a26,*args[:5])
   assert [move.get(i) for i in (0x4b16,0x4b18,0x4b1a,0x4b1c)]==[3,71,13,22]
  if k==81 and ip in (0x1887,0x1899):
   u.reg_write(UC_X86_REG_SP,sp+(12 if ip==0x1887 else 8))
  u.reg_write(UC_X86_REG_IP,ip+5)
 v.u.hook_add(UC_HOOK_CODE,observe)
 v.set(0x8a55,1 if k==49 else 0)
 out=complete(v,entry)
 if k==49:assert v.get(0x8ad3)==v.get(0x9f33)==1
 else:assert out==0x59 and v.get(0x8a55)==1
 return dict(rows=rows,waits=waits,caption=captions,assets=sprites,music=music,patch=switches)

first=script(81,0x16fb)
last=script(49,0x1983)
assert first['assets']==[0x270,0x26f,0x365,0x26e]
assert first['music']==[14] and not last['music']

# Trace actual original rectangle-setting calls after skipping unrelated map cell
# rendering and final GDI blit. OffsetRect input order is stack dy, dx, RECT*.
v,refs=setup(31)
def geometry(area,wet,col,row,facing,step,frame):
 these={}
 def observe(u,addr,size,_):
  ip=addr-c.CODE
  if ip in (0x168,0x5b0,0x6cf,0x75a):
   u.reg_write(UC_X86_REG_IP,{0x168:0x442,0x5b0:0x641,0x6cf:0x75a,0x75a:0xaf7}[ip]);return
  if ip not in refs:return
  sp,args=words(u,8)
  if ip in (0x566,0x5ab,0x68a,0x6ca):these[ip]=[args[1],args[0]]
  if refs[ip]==(5,0x48):u.reg_write(UC_X86_REG_SP,sp+12)
  elif refs[ip]==(5,0x4d):u.reg_write(UC_X86_REG_SP,sp+8)
  u.reg_write(UC_X86_REG_IP,ip+5)
 hook=v.u.hook_add(UC_HOOK_CODE,observe)
 for a,n in {0x4b10:area,0x4b3c:0xffff if wet else 0,0x4b1a:col,0x4b1c:row,
  0x4b78:step,0x4b3e:frame,0x4b7c:0}.items():v.set(a,n)
 complete(v,0x29d9,facing)
 complete(v,0x11b)
 assert v.get(0x4b3e)==(frame+1)%4
 v.u.hook_del(hook)
 base=[{'source':these[0x566]+[32,48],'position':[these[0x5ab][0]-64,these[0x5ab][1]-48]}]
 if wet:base.append({'source':these[0x68a]+[32,16],'position':[these[0x6ca][0]-64,these[0x6ca][1]-48]})
 return base
checks=[]
for wet in [False,True]:
 for facing in range(4):
  for step in range(2):
   for frame in range(4):
    args=[3,wet,7,11,facing,step,frame]
    checks.append([args,geometry(*args)])
js="""const assert=require('node:assert/strict'), m=require('./rng/north-swim-presentation.cjs');
const data=JSON.parse(require('fs').readFileSync(0,'utf8'));
assert.deepEqual(data.digest,m.northernSceneText);
for(const [got,s] of [[data.first,m.northStairsScene],[data.last,m.northBridgeScene]]){
 const {paint}=s;
 let lines=[];
 for(let i=0;i<2*paint.frames;i++){const y=paint.firstY+i;lines.push([paint.x0,y,paint.x1,y,0])}
 assert.deepEqual(got.rows,lines);assert.deepEqual(got.waits,[...(s.beforePaintWait??[]),...Array(paint.frames).fill(paint.ticks)]);
 assert.deepEqual(got.caption,s.captions.map(({text,slot})=>[text,slot]));
 assert.deepEqual(got.patch,[s.terrainPatch]);
 assert.deepEqual(m.northPaintRows(s,paint.frames),{x:paint.x0-64,y:0,width:paint.x1-paint.x0,height:2*paint.frames});
}
for(const [args,expected] of data.swim)assert.deepEqual(m.southSwimLayers(...args),expected);
console.log('Northern original timing, flags and dialogue; '+data.swim.length+' south swimming rectangle traces passed.');
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(dict(first=first,last=last,swim=checks,digest={k:blob(k) for k in [49,81]})),text=True,check=True)
