"""Read-only source verification for original PM2 Golden finale review and credits."""
from pathlib import Path
import hashlib,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.extend((str(study),str(study/'.calendar-test-deps')));os.chdir(study)
from rel import b,seg,reloc,cs
a,length,_=seg[88]
code=b[a:a+length]
u=cs.Cs(cs.CS_ARCH_X86,cs.CS_MODE_16)
body=list(u.disasm(code[0x18f7:0x1d27],0x18f7))
rows=[]
y=0x144
for i,op in enumerate(body):
 if op.mnemonic=='call' and op.op_str=='0x3bf':
  assert body[i-7].mnemonic==body[i-2].mnemonic=='push'
  offset=int(body[i-7].op_str,0);gap=int(body[i-2].op_str,0)
  e=code.index(0,offset);code[offset:e].decode('cp950','strict')
  rows.append(dict(text=offset,gap=gap,y=y+13));y+=18*(gap+1)
assert len(rows)==46
assert code[0x11f:0x121]==bytes((0x6a,31))
assert (0x122,3,0,12,0x1cca) in reloc(88)
assert code[0x389:0x38c]==bytes((0x6b,0xc0,3))
assert code[0x3a6:0x3a9]==bytes((0x83,0xc6,2))
assert code[0x18b:0x18e]==bytes((0xb8,2,0))
p=b.find(b'BATTLE'+bytes([92])+b'B001A.DAT')-1
for ident in range(0xf7,0x14b):
 while not b[p]:p+=1
 n=b[p];stem=b[p+1:p+1+n];p+=n+1
assert stem==b'ENDING'+bytes([92])+b'W016.DAT'
expected=dict(source=dict(segment=88,offset=a,length=length,sha256=hashlib.sha256(code).hexdigest()),rows=rows,lastY=y-160)
node="const r=require('./rng/final-review.cjs'),a=require('node:assert/strict'),e=JSON.parse(require('fs').readFileSync(0,'utf8'));a.deepEqual([r.source,r.creditRows,r.creditPan.lastY],[e.source,e.rows,e.lastY]);"
subprocess.run(['node','-e',node],cwd=root,input=json.dumps(expected),text=True,check=True)
print('46 original credit strings and row gaps, W016 selector, G31, 2-pixel pan steps and title return checked.')
