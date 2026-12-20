"""Original menu, job-specific wage init, settlement and repeat promotion."""
import importlib,inspect,json,os,subprocess,sys
from pathlib import Path
from struct import unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study';sys.path.insert(0,str(study));os.chdir(study)
cal=importlib.import_module('calendar-oracle')
oracle=importlib.import_module('job-prefix-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
from rel import b,seg
# Skip only presentation calls in the settlement slice; use real arithmetic and wallet.
scope=vars(oracle).copy()
scope['tracked']+=list(range(0x8951,0x896c,2))+[0x9adb,0x6190]
source=inspect.getsource(oracle.run).replace('(82,0x7e4),(29,0x16c0)','(82,0x7e4),(29,0x16c0),(9,0x1b35)')
exec(source,scope)
run=scope['run']
menu=cal.Oracle(8)
m0=seg[8][0]
external={i-1 for i,t,f,m,v in cal.reloc(8) if t==3 and f==0 and m!=8 and b[m0+i-1]==0x9a}
def menu_hook(u,addr,size,_):
 ip=addr-cal.CODE
 if ip==0x2c64:
  menu.stopped=True;u.emu_stop()
 elif ip in external:
  u.reg_write(UC_X86_REG_IP,ip+5)
menu.u.hook_add(UC_HOOK_CODE,menu_hook)
selected=[]
for age in range(10,19):
 menu.set(0x7d91,age)
 menu.call(0x2a20)
 selected.append([age,[menu.get(0x7969+2*i) for i in range(menu.get(0x7af9))]])
from json import loads
defs=loads((root/'rng/job-wages-static.json').read_text(encoding='utf8'))['entries']
keys=['nursery','job34','farm','church','job37','job38','hairdresser','job39','job40','job41','job42','job43','job44','nightclub']
starts=[0x752,0x794,0x745,0x732,0x7f8,0x761,0x171a,0x781,0x790,0x984,0x6ba,0x74b,0x78a,0x834]
ends=[0x852,0x894,0x845,0x832,0x94a,0x861,0x181a,0x881,0x890,0xacf,0x7ba,0x872,0x88a,0x934]
wages,closing,timelines=[],[],[]
for i,(key,row,lo,hi) in enumerate(zip(keys,defs,starts,ends,strict=True)):
 k=row['segment'];start=int(row['baseInstruction'],16);addr=int(row['experienceAddress'],16)
 exp=row['experienceAddress']
 rate_out,work,wins,sub=(0x6194,0x6198,0x619a,0x6196) if k==45 else (0x9adf,0x9ad1,0x9ad3,0x9ae1)
 def daily(xp):
  return run(k,start,start+0x34,[],{addr:xp})['after'][f'{rate_out:04X}']
 for xp in [0,1,9,10,11,29,30,31,59,60,61,89,90,91,32767]:
  wages.append([key,xp,daily(xp)])
 def close(xp,worked,won,subtotal):
  data={addr:xp,work:worked,wins:won,sub:subtotal,0x7d59:500,0x7d5b:0}
  # Follow the actual original wallet call if present before the branch join.
  r=run(k,lo,hi,[],data,skip_ui=True)
  out=r['after']
  return [out[exp],out['7D59']-500,out[f'{sub:04X}']]
 for xp in [0,9,29,59,89,90]:
  rate=daily(xp)
  for worked,won in [(0,0),(7,0),(7,1),(7,6),(7,7),(13,12),(12,12)]:
   subTotal=rate*won
   closing.append([key,xp,worked,won,subTotal,*close(xp,worked,won,subTotal)])
 xp=0
 levels=[]
 for period in range(1,96):
  # A failed period before each promotion proves it does not consume a point.
  if xp in [9,29,59,89]:
   expected=xp
   xp=close(xp,7,0,0)[0]
   assert xp==expected
  rate=daily(xp)
  xp=close(xp,7,1,rate)[0]
  if xp in [1,10,30,60,90,95]:levels.append([xp,daily(xp)])
 assert xp==95 and [x for x,_ in levels]==[1,10,30,60,90,95],(key,xp,levels)
 timelines.append([key,levels])
js="""const a=require('node:assert/strict'),m=require('./rng/work-catalog.cjs'),[menu,rates,close,levels]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [age,ids] of menu)a.deepEqual(m.jobMenu(age).map(j=>j.menu),ids,{age});
for(const [j,x,r] of rates)a.equal(m.jobRate(j,x),r,[j,x]);
for(const [j,experience,work,wins,subtotal,xp,paid,end] of close){const v=m.closePaidPeriod(j,{experience,work,wins,subtotal});a.deepEqual([v.experience,v.wage,v.wage],[xp,paid,end],[j,experience,work,wins]);}
for(const [j,l] of levels)a.deepEqual(l.map(([x])=>[x,m.jobRate(j,x)]),l);"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([selected,wages,closing,timelines]),text=True,check=True)
print(f'{len(selected)} age menus, {len(wages)} original opening wages, {len(closing)} original final payrolls and {len(timelines)} independent 95-period progressions match.')
