"""Audit local Golden media pointers without exporting artwork or text."""
from hashlib import sha256
from pathlib import Path
from struct import unpack
import importlib, json, os, sys, subprocess

root = Path(__file__).resolve().parents[1]
study = root.parent / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
c = importlib.import_module('calendar-oracle')
references = json.loads(subprocess.check_output(
 ["node","-e","console.log(JSON.stringify(require('./rng/city-service-scenes.cjs').segmentSources))"],
 cwd=root, text=True
))
strings={}
base=c.h+c.w(c.h+0x24)
shift=c.w(base)
p=base+2
while c.w(p):
 t,count=c.w(p),c.w(p+2);p+=8
 for _ in range(count):
  addr,_,_,rid=unpack('<4H',c.b[p:p+8]);p+=12
  if t!=0x8006: continue
  addr <<= shift
  for j in range(16):
   n=c.b[addr]
   strings[(rid-0x8001)*16+j]=c.b[addr+1:addr+n+1]
   addr+=n+1

assert {i:strings[i] for i in (0x325,0x312,0x305,0x3ac,0xb,0xc,0xd)}=={
 0x325:b'FACE\\F101.DAT',0x312:b'FACE\\F077.DAT',0x305:b'FACE\\F064.DAT',
 0x3ac:b'ROOM\\FRM01.DAT',0xb:b'EVENT\\E011A.DAT',0xc:b'EVENT\\E011B.DAT',0xd:b'EVENT\\E011C.DAT'
}
checks={
 83:({0x6c3:0x305,0x6f2:0x325,0x3823:0x312},{0x55:0,0x62:0,0x77:0,0x84:0,0x99:0,0xa6:0,0x12d:0,0x15d:2,0x3686:0,0x3695:0,0x36ba:0,
 0x36c9:0,0x36e6:1,0x3758:0,0x377d:1,0x3790:0,0x37c9:2}),
 84:({0x3a6:0xd,0x3c1:0xc,0x3dc:0xb,0x413:0x305,0x902:0x305},{0x1e7:0,0x24f:0,0x266:1,0x279:1,
 0x28c:2,0x2dc:1,0x30b:2,0x7f5:0})
}
for segment,(assets,cues) in checks.items():
 a,n,_=c.seg[segment]
 code=c.b[a:a+n]
 assert references[str(segment)]==[a,n,sha256(code).hexdigest()]
 far={i-1:(m,val) for i,t,f,m,val in c.reloc(segment) if (t,f)==(3,0)}
 for ip,name in assets.items():
  assert far[ip]==(10,0x8b)
  if name<128:
   assert code[ip-2:ip]==bytes([0x6a,name])
  else:
   assert code[ip-3]==0x68 and unpack('<H',code[ip-2:ip])[0]==name
 for address,arity in cues.items():
  line=code[address:].split(b'\0',1)[0]
  assert line and line.count(b'%s')==arity
  line.decode('cp950')
print('8 original art selectors and 25 dialogue cue pointers/arity checked against Golden NE. No originals emitted.')
