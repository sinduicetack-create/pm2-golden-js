'''Execute one attack/spell round of the original Eastern dragon scene.'''
import importlib,json,os,subprocess,sys
from pathlib import Path
from random import Random
from struct import unpack,pack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_AX,UC_X86_REG_SP
r=Random(7271)
dragon=n.Oracle(71);variance=n.Oracle(13);percent=n.Oracle(119)
a,size,_=n.seg[1]
percent.u.mem_write(0x50000,n.b[a:a+size])
for pos,t,f,m,value in n.reloc(119):
 if (t,f,m)==(3,0,1) and value in (902,956):percent.u.mem_write(n.CODE+pos,pack('<HH',value,0x5000))
calls={pos-1:(m,v) for pos,t,f,m,v in n.reloc(71) if (t,f)==(3,0) and pos and n.b[n.seg[71][0]+pos-1]==0x9a}
def draw(bound):
 val=r.randint(1,bound)
 stream.append([bound,val])
 return val
def vary(vm,a,size,_):
 vm.reg_write(UC_X86_REG_AX,draw(span+1)-1)
 vm.reg_write(UC_X86_REG_IP,0xe30)
variance.u.hook_add(UC_HOOK_CODE,vary,begin=n.CODE+0xe2b,end=n.CODE+0xe2b)
def control(vm,a,size,_):
 global span
 ip=a-n.CODE
 if ip==0xf4d:
  if progress:return dragon.stop(vm,a,size,None)
  progress.append(1)
 if ip==0x190e:
  # Supply the chosen item after GUI selection; do not simulate acquisition.
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  dragon.set(0x9c99,1 if action=='pill' else 2)
  vm.reg_write(UC_X86_REG_IP,ip+3)
  return
 if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
 target=calls.get(ip)
 if target is None or target[0]==71:return
 arg,pct=unpack('<HH',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),4))
 if ip==0xfce:dragon.set(0x789d,{'attack':0,'spell':1,'pill':2,'bomb':2}[action])
 if target==(13,0xe0c):
  span=arg*2*pct//100
  variance.call(0xe0c,arg,pct)
  dragon.set(0x7861,variance.get(0x7861))
 if target==(13,0xdb2):
  dragon.set(0x7c93,draw(arg))
 if target==(13,0x0dcc):dragon.set(0x7861,arg-1+draw(pct-arg+1))
 if target==(119,0xf56):
  percent.call(0xf56,arg,pct)
  dragon.set(0x7861,percent.get(0x7861))
 vm.reg_write(UC_X86_REG_IP,ip+5)
dragon.u.hook_add(UC_HOOK_CODE,control)
rows=[]
for stage,entry in enumerate((0x1e78,0x2042,0x2221),1):
 for i in range(200):
  dragon.call(entry)
  action=('attack','spell')[i%2] if i<120 else ('pill','bomb')[i%2]
  hp=r.choice([5,120,310]);mp=r.choice([10,20,40])
  skill=r.choice([0,26,66,130]);atk=r.choice([37,59,120]);defence=r.choice([0,29,80])
  will=r.choice([0,120]);foe_hp=r.choice([5,90,245])
  foe_mp=r.choice([0,9,10,69]);foe_will=r.choice([0,15,200])
  turn=r.choice([0,18,19]);free_magic=r.choice([0,1])
  for off,v in [(0x7db7,hp),(0x7db9,mp),(0x7dbb,will),(0x7d3f,skill),(0x7d41,atk),(0x7d43,defence),
   (0x7d45,skill),(0x7d47,atk),(0x7d49,defence),(0x9cab,foe_hp),(0x9cad,foe_mp),(0x9cd5,foe_will),
   (0x9ca7,turn),(0x9c93,0),(0x9ca1,3),(0x8a8d,free_magic)]:
   dragon.set(off,v)
  max_hp=hp+r.choice([0,10,100]);previous=r.choice([0,12,70])
  dragon.set(0x7db3,max_hp);dragon.set(0x9c97,previous)
  stream=[];progress=[]
  dragon.set(0x8b5f,8);dragon.set(0x8b61,3)
  dragon.call(0xf47)
  assert (dragon.get(0x8b5f),dragon.get(0x8b61))==(8,3)
  rows.append([[stage,hp,mp,skill,atk,defence,will,turn,foe_hp,foe_mp,foe_will,action,free_magic,max_hp,previous],stream,
    [dragon.get(o) for o in (0x7db7,0x7db9,0x7dbb,0x9cab,0x9cad,0x9cd5,0x9ca7,0x9c93)]])
js='''
const a=require('node:assert/strict');
const {eastDragonTrial}=require('./rng/east-dragons-study.cjs'),{runTrialRound}=require('./rng/forest-attack-study.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));let spells=0,limits=0,items=0;
for(const [args,stream,expected] of rows){
 const [stage,hp,mp,skill,attack,defence,resolve,turn,foeHp,foeMp,foeWill,action,freeMagic,maxHp,previous]=args;
 const t=eastDragonTrial(stage,{hp,maxHp,mp,resolve},{pSkill:skill,pAtk:attack,pDef:defence,pMDef:defence,critical:3},skill,attack);
 t.turn=turn;t.lastDamage=previous;t.hero.freeMagic=freeMagic;Object.assign(t.foe,{hp:foeHp,mp:foeMp,resolve:foeWill});
 let i=0;
 const q=runTrialRound(t,action,n=>{
  const v=stream[i++];a.ok(v,JSON.stringify([args,stream,i,n]));
  a.equal(n,v[0],JSON.stringify([args,stream,i]));return v[1];
 });
 a.deepEqual([q.hero.hp,q.hero.mp,q.hero.resolve,q.foe.hp,q.foe.mp,q.foe.resolve,q.turn,q.status],expected,JSON.stringify([args,stream]));
 a.equal(i,stream.length);if(q.foe.mp<foeMp)spells++;if(q.status===4)limits++;if(['pill','bomb'].includes(action))items++;
}
a.ok(spells>0&&limits>0);
console.log(rows.length+' native rounds, '+spells+' enemy spells, '+limits+' 20-round limits, '+items+' item rounds matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
