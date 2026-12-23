"""Original martial movement timer with drawing/audio and Windows services intercepted."""
from pathlib import Path
import importlib,os,sys,itertools,json
from struct import unpack,pack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_AX,UC_X86_REG_CS,UC_X86_REG_DS,UC_X86_REG_SS
q=n.Oracle(120); enemy=n.Oracle(116)
rel={ip-1:(mod,val) for ip,t,f,mod,val in n.reloc(120) if t==3 and f==0}
def hook(u,a,z,_):
 ip=a-n.CODE
 args=lambda x: unpack('<'+'H'*x,u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),2*x))
 if ip==0x2b16:
  frames.append([])
 if z!=5 or u.mem_read(a,1)[0]!=0x9a or rel.get(ip,(120,))[0]==120:return
 if rel.get(ip)==(116,0x30d5):
  enemy.u.mem_write(n.DATA,bytes(q.u.mem_read(n.DATA,0x10000)))
  enemy.call(0x30d5)
  q.u.mem_write(n.DATA,bytes(enemy.u.mem_read(n.DATA,0x10000)))
 elif rel.get(ip)==(30,0x14d4):
  sprite,x,y,frame=args(4)
  if not frames:frames.append([])
  frames[-1].append([sprite,x,y,frame])
 elif rel.get(ip)==(12,0xaf):
  if args(1)[0]>0:cues.append([len(frames)-1,args(1)[0]])
 u.reg_write(UC_X86_REG_IP,ip+5)
q.u.hook_add(UC_HOOK_CODE,hook)
rows=[]
defaults=q.u.mem_read(n.DATA,0x10000)
for entry,foe,outcome in itertools.product([0x10a0,0x10bc,0x10d8,0x10f9,0x1115,0x1136,0x1152],range(2,19),range(4)):
 q.u.mem_write(n.DATA,bytes(defaults))
 mode=1
 for off,val in [(0x9f60,1),(0x9f62,2),(0x9f64,7),(0x65ac,foe)]:q.set(off,val)
 enemy.u.mem_write(n.DATA,bytes(q.u.mem_read(n.DATA,0x10000)))
 enemy.call(0xa06)
 q.u.mem_write(n.DATA,bytes(enemy.u.mem_read(n.DATA,0x10000)))
 frames=[];cues=[];q.call(0x2642)
 q.set(0x65aa,mode)
 q.set(0x9c9f,2 if outcome==0 else 1);q.set(0x9ca9,int(outcome==3));q.set(0x9ca3,int(outcome==2));q.set(0x9ca5,int(outcome==2))
 frames=[];cues=[]
 for reg,val in [(UC_X86_REG_CS,n.CODE>>4),(UC_X86_REG_DS,n.DATA>>4),(UC_X86_REG_SS,n.STACK>>4),(UC_X86_REG_SP,0xf000)]:q.u.reg_write(reg,val)
 q.u.mem_write(n.STACK+0xf000,pack('<HH',n.RET,n.CODE>>4))
 q.stopped=False
 q.u.emu_start(n.CODE+entry,n.CODE+n.RET+1,count=100000)
 assert q.stopped,(hex(entry),mode,hex(q.u.reg_read(UC_X86_REG_IP)),len(frames))
 rows.append([entry,foe,outcome,frames,cues])
# Rank card painter uses local graphics service stubs; original selects image and coordinates.
board=n.Oracle(24)
r24={ip-1:(mod,val) for ip,t,f,mod,val in n.reloc(24) if t==3 and f==0}
cards=[]
a24=n.seg[24][0]
assert n.b[a24+0x2cd:a24+0x2cf]==bytes([0x6a,26]) and r24[0x2cf]==(12,0x1cca)
assert unpack('<H',n.b[a24+0x47a:a24+0x47c])[0]==3000
assert unpack('<H',n.b[a24+0x628:a24+0x62a])[0]==1000
def awards_hook(u,a,z,_):
 ip=a-n.CODE
 if ip==0xa54:return board.stop(u,a,z,None)
 if z!=5 or u.mem_read(a,1)[0]!=0x9a or r24.get(ip,(-1,))[0]==24:return
 args=lambda x:unpack('<'+'H'*x,u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),2*x))
 call=r24.get(ip)
 if call==(10,0x8b):u.reg_write(UC_X86_REG_AX,args(1)[0])
 if call==(10,0x2d66):
  x,y,picture,_,mask,_,flag=args(7)
  cards.append([picture,mask,x,y])
 u.reg_write(UC_X86_REG_IP,ip+5)
board.u.hook_add(UC_HOOK_CODE,awards_hook)
try:board.call(0x81e)
except Exception:
 print(hex(board.u.reg_read(UC_X86_REG_IP)),cards)
 raise
assert cards[:4]==[[0x184,0x185,120,162],[0x16a,0x16b,148,182],[0x184,0x185,328,162],[0x16c,0x16d,356,182]],cards
# Original named-resource directory; only compare paths, never export bytes.
p=n.b.find(b"BATTLE"+bytes([92])+b"B001A.DAT")-1
assets={}
for id in range(0xf7,0x320):
 while not n.b[p]:p+=1
 length=n.b[p];assets[id]=n.b[p+1:p+1+length];p+=length+1
assert assets[0x31b]==b"FACE"+bytes([92])+b"F086.DAT"
assert assets[0x184]==b"FESTIVAL"+bytes([92])+b"SSSHOU.DAT" and assets[0x185]==b"FESTIVAL"+bytes([92])+b"SSSHOUM.DAT"
for foe in range(2,19):assert assets[0x103+2*(foe-2)]==("BATTLE"+chr(92)+f"B{foe:03}.DAT").encode()
clips={}; unique=[]; by_frames={}
for entry,foe,outcome,frames,cues in rows:
 key=json.dumps(frames,separators=(',',':'))
 if key not in by_frames:by_frames[key]=len(unique);unique.append(frames)
 clips[f'{entry:x}/{foe}/{outcome}']=[by_frames[key],cues]
data={'clips':clips,'frames':unique,'awardCards':cards[:4]}
archived=root/'rng/martial-presentation-golden.json'
if '--record' in sys.argv:archived.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf-8')
else:assert json.loads(archived.read_text(encoding='utf-8'))==data
print(f'{len(rows)} original motion cue paths, {sum(len(r[3]) for r in rows)} draw ticks and four award-card draws matched')
