"""Check original hospital, care days and the two-month severe-illness branch."""
import importlib,inspect,itertools,json,os,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study';sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
m=importlib.import_module('job-prefix-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX
scope=vars(m).copy()
scope['tracked']=list(set(m.tracked+[0x7dbd,0x7dc1,0x8a67,0x991d,0x991f,0x9923,0x9acf]))
source=inspect.getsource(m.run)
source=source.replace('and (m,v)!=(1,0x1f47)', 'and (m,v) not in [(1,0x1f47),(114,0x1a),(114,0xd)]')
source=source.replace('(82,0x7e4),(29,0x16c0)', '(82,0x7e4),(82,0x0396),(29,0x16c0),(29,0x128c),(29,0x131c),(29,0x17fa),(9,0x1b35),(32,0x2c),(114,0x1a),(114,0xd),(30,0x1bde),(82,0),(82,0x65),(82,0x08)')
source=source.replace('if addr==BASE+hi:', 'if (addr-BASE) in ((hi,) if isinstance(hi,int) else hi):')
source=source.replace('BASE+hi+1','BASE+(max(hi) if isinstance(hi,tuple) else hi)+1')
exec(source,scope)
run=scope['run']
hosp,care,terminal=[],[],[]
for illness,discount,x in itertools.product([10,11,29,30,89,90,99,100],[0,99,100,200,501,999,1000],[0,23,60,200,501]):
 gross=2*illness;stress=120;gold=x
 r=run(83,0x3909,(0x3938,0x39c0),[],{0x7dbd:illness,0x7dc1:discount,0x9923:gross,0x7d35:stress,0x7d59:gold,0x7d5b:0},skip_ui=True)['after']
 hosp.append([[stress,stress-illness,discount,gold],[r['991F'],r['7D59'],r['7D35']]])
for k,col,daily in [('care-family',0,10),('care-steward',1,0),('care-sanatorium',None,20)]:
 for days,gold,stress in itertools.product([1,3,10,13],[0,9,10,19,20,40,99,100,200,260],[0,1,30,100]):
  fallback=col==0 and gold<10*days
  data={0x996d:1,0x996f:days,0x9c11:daily,0x9c0d:1 if fallback else col or 0,
        0x7d35:stress,0x7d59:gold,0x7d5b:0,0x8a65:96,0x8a67:96,0x9acf:days,0x7d99:1,0x7ceb:2}
  r=run(118,0xe20 if col is not None else 0xfb7,0xed4 if col is not None else 0x108a,[],data,skip_ui=True)['after']
  care.append([[k,days,gold,stress],[r['7D59'],r['7D35'],r['8A65'],r['8A67']]])
v=c.Oracle(6)
routes=[]
def stop(u,addr,size,_):
 ip=addr-c.CODE
 if ip in [0x11c,0x117]:
  routes.append(ip==0x117);v.stopped=True;u.emu_stop()
v.u.hook_add(UC_HOOK_CODE,stop)
for months,illness,skip in itertools.product([0,1,2,3],[0,89,90,99,100],[0,1]):
 routes.clear()
 for off,value in [(0x8b6b,months),(0x7dbd,illness),(0x7c9d,skip)]:v.set(off,value)
 v.call(0xf6)
 terminal.append([[months,illness,skip],[v.get(0x8b6b),routes[0]]])
from rel import reloc,b,seg
from unicorn.x86_const import UC_X86_REG_IP
menu=c.Oracle(8);load=seg[8][0]
extern={i-1 for i,t,f,m,n in reloc(8) if t==3 and f==0 and m!=8 and b[load+i-1]==0x9a}
warnings=[]
def menu_hook(u,addr,size,_):
 ip=addr-c.CODE
 if ip==0x3387:menu.stopped=True;u.emu_stop()
 elif ip in extern:
  if ip in [0x3796,0x3c06]:warnings.append(1 if ip==0x3796 else 2)
  u.reg_write(UC_X86_REG_IP,ip+5)
menu.u.hook_add(UC_HOOK_CODE,menu_hook)
for sick,bad,expected in [(0,0,[0x4f,0x50]),(0,1,[0x4f,0x50,0x53]),(1,0,[0x51,0x52]),(1,1,[0x51,0x52])]:
 menu.set(0x7dd5,sick);menu.set(0x7dd7,bad);menu.set(0x789f,0xffff)
 menu.call(0x321e)
 assert [menu.get(0x7969+2*i) for i in range(menu.get(0x7af9))]==expected
advisor=[]
for gap,rest in itertools.product([0,9,10,11,59,60,61,89,90,100],[0,1]):
 warnings.clear()
 for off,value in [(0x9979,2),(0x7c6d,1),(0x7c6f,3 if rest else 1),(0x7dbd,gap)]:menu.set(off,value)
 menu.call(0x373b);menu.call(0x3bb2)
 advisor.append([[gap,rest],warnings[0] if warnings else 0])
js="""const a=require('assert/strict'),m=require('./rng/care.cjs'),[h,c,t,ad]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [[stress,stamina,discountWord,gold],v] of h){const s={stress,stamina,discountWord,gold,moral:0,faith:0};const q=m.hospitalQuote(s),r=m.hospitalTreatment(s).state;a.deepEqual([q.cost,r.gold,r.stress],v);}
for(const [[k,days,gold,stress],v] of c){const s={gold,stress,familyRelation:96,butler:96},r=m.careStart(s,k,days);for(let d=0;d<days;d++)m.careDay(s,r);a.deepEqual(Object.values(s),v);}
for(const [[months,illness,skip],v] of t)a.deepEqual(Object.values(m.chronicIllness(months,illness,!!skip)),v);
for(const [[gap,rest],v] of ad)a.equal(m.scheduleCareWarning({stress:120,stamina:120-gap,moral:0,faith:0},['farm',rest?'care-steward':'farm']),v,JSON.stringify([gap,rest]));"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([hosp,care,terminal,advisor]),text=True,check=True)
print(f'{len(hosp)} hospital branches, {len(care)} care periods, {len(terminal)} terminal conditions, 4 rest menus and {len(advisor)} planning advisories match.')
