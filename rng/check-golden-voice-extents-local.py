from pathlib import Path
import mmap,re,sys
if len(sys.argv)!=3:raise SystemExit("Pass Golden ISO and the player's installed Voice folder")
iso,voice=map(Path,sys.argv[1:])
assert iso.stat().st_size==548349952
def row(m,p):
 return (int.from_bytes(m[p+2:p+6],'little'),int.from_bytes(m[p+10:p+14],'little'),m[p+33:p+33+m[p+32]])
def listing(m,start,size):
 p=start*2048;end=p+size
 while p<end:
  if not m[p]:p=(p//2048+1)*2048;continue
  yield row(m,p);p+=m[p]
with iso.open('rb') as f,mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as m:
 a,n,_=row(m,16*2048+156)
 v=next(x for x in listing(m,a,n) if x[2].upper()==b'VOICE')

 verified=0
 for addr,size,name in listing(m,*v[:2]):
  key=name.decode('ascii').split(';')[0]
  if not re.fullmatch(r'T[0-9]{3}\.wav',key,re.I):continue
  data=(voice/key).read_bytes()
  correct=(addr+288)*2048
  assert size==len(data) and m[correct:correct+size]==data,(key,addr)
  verified+=1
 assert verified==349
 print(verified,'voice files byte-identical after verified fixed shift')
