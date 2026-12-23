"""Re-create the numeric scene trace for original event 0xF7 (not dragon marriage)."""
import hashlib,importlib,json,os,sys
from pathlib import Path
from struct import unpack
ROOT=Path(__file__).resolve().parents[1]
STUDY=ROOT.parent/'PM2-Job-PoC'/'ne-study'
sys.dont_write_bytecode=True
sys.path.insert(0,str(STUDY));os.chdir(STUDY)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

def resources():
 table={}
 p=c.h+c.w(c.h+0x24);shift=c.w(p);p+=2
 while c.w(p):
  kind,count=c.w(p),c.w(p+2);p+=8
  for _ in range(count):
   off,_,_,rid=unpack('<4H',c.b[p:p+8]);p+=12
   if kind!=0x8006:continue
   off<<=shift
   for i in range(16):
    n=c.b[off];table[(rid-0x8001)*16+i]=c.b[off+1:off+1+n];off+=n+1
 return table

names=resources()
def asset(i):
 return names[i].decode('ascii').replace('\\','/')

# Verify the full Win16 event table rather than assuming sequential jump stubs.
start,_,_=c.seg[5]
dispatch={i-1:(m,n) for i,t,f,m,n in c.reloc(5) if (t,f)==(3,0)}
assert dispatch[c.w(start+0xa2a+2*0xf7)]==(113,0xb06)
assert dispatch[c.w(start+0xa2a+2*0xfd)]==(99,0x271)

def sequence(planet):
 v=c.Oracle(113); start,length,_=c.seg[113]
 sites={i-1:(m,n) for i,t,f,m,n in c.reloc(113) if t==3}
 last_asset=None
 captions=0
 guardian=[]
 cues=[]
 def observe(u,addr,size,_):
  nonlocal last_asset,captions
  ip=addr-c.CODE
  if ip==0xb22:
   # 113:1682 is the presentation runtime initializer, not story logic.
   u.reg_write(UC_X86_REG_IP,ip+3);return
  if ip not in sites:return
  sp=u.reg_read(UC_X86_REG_SP)
  args=unpack('<12H',u.mem_read(c.STACK+sp,24))
  ref=sites[ip]
  def add(kind,*details): cues.append([kind,ip,*details])
  def add_caption(offset,words,slot):
   nonlocal captions
   assert offset<length
   raw=c.b[start+offset:start+length].split(bytes(1),1)[0]
   assert len(raw) and len(raw)<512
   assert len(words)==raw.count(b'%s'),(planet,hex(ip),hex(offset),words)
   assert all(x==0x7d5d for x in words)
   add('caption',113,offset,slot,len(words))
   captions+=1
  if ref==(12,0x1cca):add('music',args[0])
  if ref==(29,0x128c) or ref==(29,0x12f6):add('wait',ref[1],args[0])
  if ref==(113,0x186e): add('open-slot',args[0])
  if ref==(113,0x18be): add('close-slot',args[0])
  if ref==(113,0x18fa): add('select-slot',args[0])
  if ref==(113,0x1940): add('init-windows')
  if ref==(10,0x8b):last_asset=asset(args[0])
  if ref==(10,0x2502):
   slot,ptr=args[:2]
   if ptr==0x3000: add('face',slot,last_asset)
   else:
    assert (ptr-0x6aae)%30==0
    add('face',slot,f'FACE/F{20+(ptr-0x6aae)//30:03}.DAT')
  if ref==(1,0x1f47):
   assert c.b[start+ip+5:start+ip+7]==bytes([0x83,0xc4])
   n=(c.b[start+ip+7]-8)//4
   # Subsequent caption draw reads the formatted DS scratch buffer.
   add_caption(args[2],args[4:4+n*2:2],None)
  if ref==(10,0x2604):
   if args[1]!=0x95bb:add_caption(args[1],[],args[0])
   else:cues[-1][4]=args[0]
  if ref==(113,0x198b):
   no=args[0]
   assert no==58
   add('career-card',no,asset(0x14c),asset(0x1c2+2*(no-1)),asset(0x1c3+2*(no-1)))
  if ref==(10,0xc89):
   if ip==0x1442:
    guardian.extend([last_asset,args[0],args[1]])
    add('bitmap','guardian',args[0],args[1])
   else:add('bitmap',last_asset,args[0],args[1])
  u.reg_write(UC_X86_REG_IP,ip+5)
 v.u.hook_add(UC_HOOK_CODE,observe)
 v.set(0x7da5,planet)
 result=v.call(0xb06)
 assert result==0x109
 assert guardian==[f'FACE/F{187+planet:03}.DAT',488,168],guardian
 return cues,guardian

start,length,_=c.seg[113]
metadata={
 'source':[113,start,length,hashlib.sha256(c.b[start:start+length]).hexdigest()],
 'entry':0xb06,'dispatch':0xf7,'returnEvent':0x109,
 'careerCard':{'rect':[160,40,480,440],'transition':1,'holdTicks':120},
 'guardianAssets':[],
 'routes':[],
}
routes=[];guardian=[]
for planet in range(10):
 cues,portrait=sequence(planet)
 guardian.append(portrait)
 if cues not in routes:routes.append(cues)
 metadata['routes'].append(routes.index(cues))
metadata['guardianAssets']=guardian
metadata['cues']=routes
assert sum(cue[0]=='caption' for cue in routes[0])==42
if '--emit' in sys.argv:
 print(json.dumps(metadata,ensure_ascii=True,separators=(',',':')))
else:
 expect=json.loads((ROOT/'rng'/'f7-career-scenes.json').read_text(encoding='ascii'))
 assert metadata==expect
 print(f'F7: ten guardian paths, {len(routes)} distinct cue routes; original event, assets, captions, placement and 0x109 exit checked.')
