"""Compare numeric ISO metadata with isolated Golden ending routines."""
from pathlib import Path
import os,sys,importlib,json,hashlib
from struct import unpack
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
res={}
for k,lo,hi,entry in [(89,1,8,0x2378),(90,9,23,0x2c80),(96,64,67,0x15cf),(97,68,73,0x234c),(99,74,74,0x271)]:
 if not entry:continue
 sc=c.Oracle(k); base,length,_=c.seg[k]
 external={i-1:(m,n) for i,t,f,m,n in c.reloc(k) if (t,f)==(3,0)}
 rows={}; marks=[]
 def observe(u,addr,size,_):
  ip=addr-c.CODE
  if ip not in external or external[ip][0]==k:return
  sp=u.reg_read(UC_X86_REG_SP);args=unpack('<12H',u.mem_read(c.STACK+sp,24))
  ref=external[ip]
  if ref==(10,0x2502):marks.append(['portrait',args[1],ip])
  if ref==(1,0x1f47):
   # 8 fixed bytes, then 4 per Win16 far string pointer (ADD SP, imm8).
   assert c.b[base+ip+5:base+ip+7]==bytes([0x83,0xc4])
   arg_count=(c.b[base+ip+7]-8)//4
   marks.append(['format',args[2],list(args[4:4+arg_count*2:2])])
  if ref==(10,0x2604) and args[1]!=0x95bb:marks.append(['line',args[1]])
  if ref==(10,0x8b):marks.append(['resource',args[0],ip])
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
metadata={}
segments={}
portraits={0x34f:144,0x350:146,0x351:147,0x388:202}
for seg,data in res.items():
 segments[seg]=data['segment']
 for code,variants in data['routes'].items():
  rows=[]
  for marks in variants:
   face=None; resource=None; frames=[]; cues=[]
   for m in marks:
    if m[0]=='resource':resource=m[1]
    if m[0]=='portrait':
     ptr=m[1]
     assert ptr==0x3000 or (ptr-0x6aae)%30==0, (code,hex(ptr))
     face=portraits[resource] if ptr==0x3000 else 20+(ptr-0x6aae)//30
     frames.append([len(cues),face])
    if m[0]=='line':cues.append([m[1],[]])
    if m[0]=='format':
     assert set(m[2])<={0x7d5d,0x7d75},m
     cues.append([m[1],[int(a==0x7d75) for a in m[2]]])
   assert len(frames)==(10 if code==74 else 1)
   if code==74:assert [m[1] for m in marks if m[0]=='resource']==[0x34f,0x350,0x351,0x350,0x27]
   rows.append([face,cues,frames] if code==74 else [face,cues])
  start=c.seg[62][0]; title=c.w(start+c.w(start+0xc02+2*(code-1))+8)
  if code==74:assert rows[0]==rows[1]==rows[2]
  metadata[code]=[seg,title,rows] if code!=74 else [seg,title,[rows[0]]]
target=Path(__file__).resolve().with_name('extended-career-scenes.json')
dragon=metadata.pop(74)
compiled={'segments':segments,'scenes':metadata,'specialCareerTitle':dragon[1],
          'dragonMarriage':[dragon[0],dragon[2][0]]}
if '--emit' in sys.argv:
 print('{"segments":'+json.dumps(segments,separators=(',',':'))+',"scenes":{')
 print(',\n'.join(json.dumps(str(code))+':'+json.dumps(row,separators=(',',':')) for code,row in metadata.items()))
 print('}}')
else:
 assert json.loads(json.dumps(compiled))==json.loads(target.read_text())
 print('99 ordinary occupation media routes and the separate FD dragon marriage trace match. F7 has its own trace test.')
