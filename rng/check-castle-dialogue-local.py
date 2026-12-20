# Original instruction-level branch oracle; reads only the owner's local exe.
# Captures text offsets and formatting categories, never raw dialogue or audio.
import importlib,os,sys,struct,json,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from ne import b,seg
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_AX
roles=dict(guard=(0x6a1,10,0x7d29,5,30,0x7dc3), knight=(0xa5a,30,0x7d29,8,50,0x7dc5),general=(0xd87,50,0x7d2b,5,100,0x7dc7),minister=(0x10e2,70,0x7d27,10,120,0x7dc9),bishop=(0x1422,80,0x7d2f,10,120,0x7dcb),favorite=(0x1811,85,0x7d4f,10,120,0x7dcd),queen=(0x1bc9,90,0x7d55,10,160,0x7dcf),king=(0x1f74,95,0x7d37,10,300,0x7dd1))
name_arg={0x7d5d:'daughter',0x7d75:'parent',0x97bb:'number'}
def probe(k,entry,values,choice=0,stop=None):
 v=a.Oracle(k);base,n,_=seg[k];ext={i-1:(f,m,n) for i,t,f,m,n in reloc(k) if b[base+i-1]==0x9a and not(f==0 and m==k)}
 out=[]; fmts={}; links=set(); stopped=[]
 for off,val in values.items():v.set(off,val & 0xffff)
 def hook(u,addr,size,_):
  ip=addr-a.CODE; dest=ext.get(ip)
  if ip==stop:stopped.append(ip);v.stopped=True;u.emu_stop();return
  if not dest:return
  sp=u.reg_read(UC_X86_REG_SP)
  def p(i):return struct.unpack('<H',u.mem_read(a.STACK+sp+2*i,2))[0]
  f,m,n=dest
  links.add(dest)
  if (f,m,n)==(0,1,0x1f47) and p(3)==(a.CODE>>4):
   fmts[p(0)]=(p(2),p(4))
  if (f,m,n)==(0,10,0x2604):
   if p(2)==(a.CODE>>4):out.append([p(1)])
   elif p(1) in fmts:
    text,arg=fmts[p(1)]; assert arg in name_arg,(k,hex(text),hex(arg))
    out.append([text,name_arg[arg]])
  if (f,m,n)==(0,22,30):v.set(0x789d,choice)
  if (f,m,n)==(0,82,0):u.reg_write(UC_X86_REG_AX,1)
  u.reg_write(UC_X86_REG_IP,ip+5)
 v.u.hook_add(UC_HOOK_CODE,hook);v.call(entry)
 assert stop is None or stopped==[stop],(k,entry,stop,stopped)
 assert not set(links)&{(0,18,0x3573),(0,19,0x361f),(0,13,0xdb2)}
 return out,links,v
def main():
 spec={}
 for k in [16,63,77]:
  base,n,_=seg[k];spec[k]=[base,n,hashlib.sha256(b[base:base+n]).hexdigest()]
 # On the original menu, the Jester's early routine appears *after* King;
 # the pointer order, rather than address order, identifies the interlocutor.
 base=seg[16][0]
 assert struct.unpack_from('<10H',b,base+0x5b3)==(0x509,0x519,0x528,0x537,0x546,0x555,0x564,0x573,0x511,0x582)
 calls=(0x50b,0x523,0x532,0x541,0x550,0x55f,0x56e,0x57d,0x513)
 for at,want in zip(calls,[x[0] for x in roles.values()]+[0x235b]):
  assert b[base+at]==0xe8 and at+3+struct.unpack_from('<h',b,base+at+1)[0]==want
 for day in [30,31]:
  for month in [1,2]:
   for year in [1210,1211]:
    target=0x80f if (day,month,year)==(31,1,1211) else 0x8ed
    for dress in [43,44,49,53]:
     probe(114,0x7dc,{0x8b47:day,0x8adb:month,0x8add:year,0x7cef:31,0x7ceb:1,0x7ce9:1211,0x7de9:dress},stop=target)
 for prior in [0,1,7]:
  for choice in [0,1]:
   _,_,v=probe(77,0,{0x8a3f:prior,0x8a63:78},choice)
   assert v.get(0x8a3f)==prior+1 and v.get(0x8a63)==(78 if choice else 90)
 for rel in [89,90]:
  for charm in [199,200]:
   for temperament in [249,250]:
    for moral in [29,30]:
     for sin in [99,100]:
      _,_,v=probe(86,0x113f,{0x8a63:rel,0x7d2b:charm,0x7d29:temperament,0x7d2d:moral,0x7d31:sin})
      assert v.get(0x9c61)==int(rel>=90 and charm>=200 and temperament>=250 and moral>=30 and sin<100)
 d={'segments':spec,'audience':{},'officer':{},'jesterHome':[]}
 d['entrance']={key:probe(16,0x254,{0x8915:prior,0x7ce9:1211,0x7ceb:1,0x7cef:31},stop=0x488)[0] for key,prior in [('first',0),('repeat',1)]}
 for name,(entry,gate,field,step,cap,rel) in roles.items():
  d['audience'][name]={}
  for label,m,st,r in [('refused',gate-1,0,0),('full',gate,0,cap),('zero',gate,0,0),('gain',gate,step*7,0)]:
   out,links,v=probe(16,entry,{0x7d4b:m,field:st,rel:r,0x7d91:14,0x8b99:0,0x49a:1})
   d['audience'][name][label]=out
 d['audience']['jester']={}
 for label,talk,social in [('refused',39,100),('zero',40,0),('socialLow',40,1),('socialHigh',40,16)]:
  out,links,v=probe(16,0x235b,{0x7d4f:talk,0x7d3b:social,0x7d91:14,0x8b99:0,0x49a:1})
  d['audience']['jester'][label]=out
  assert v.get(0x8927)==int(talk>=40)
  assert v.get(0x7d33)==15*int(talk>=40)
  assert v.get(0x7d3b)==social-(min(15,social) if talk>=40 else 0)
 for prior in range(3):
  out,links,v=probe(63,0,{0x89f7:prior,0x7d91:14,0x49a:1})
  d['jesterHome'].append(out)
 for prior in range(2):
  yes,_,_=probe(77,0,{0x8a3f:prior,0x7d91:14,0x49a:1},0)
  no,_,_=probe(77,0,{0x8a3f:prior,0x7d91:14,0x49a:1},1)
  common=0
  while yes[common]==no[common]:common+=1
  d['officer'][['first','repeat'][prior]]={'ask':yes[:common],'yes':yes[common:],'no':no[common:]}
 if '--write' in sys.argv:
  (root/'rng'/'castle-dialogue-cues.json').write_text(json.dumps(d,separators=(',',':'))+'\n',encoding='utf-8')
 else:
  assert json.loads(json.dumps(d))==json.loads((root/'rng'/'castle-dialogue-cues.json').read_text(encoding='utf-8'))
 print('Original castle dialogue pointer catalog verified; no proprietary text or media written.')
if __name__=='__main__':main()
