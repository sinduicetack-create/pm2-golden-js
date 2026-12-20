"""Original ruins profile, decision rounds, and award branches in guest RAM."""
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
r=Random(181)
dragon=n.Oracle(75);variance=n.Oracle(13);wallet=n.Oracle(119)
a,size,_=n.seg[1]
wallet.u.mem_write(0x50000,n.b[a:a+size])
for pos,t,f,m,value in n.reloc(119):
 if (t,f,m)==(3,0,1) and value in (902,956):wallet.u.mem_write(n.CODE+pos,pack('<HH',value,0x5000))
def draw(bound):
 v=r.randint(1,bound)
 stream.append([bound,v]);return v
def vary(vm,a,size,_):
 vm.reg_write(UC_X86_REG_AX,draw(span+1)-1)
 vm.reg_write(UC_X86_REG_IP,0xe30)
variance.u.hook_add(UC_HOOK_CODE,vary,begin=n.CODE+0xe2b,end=n.CODE+0xe2b)
def control(vm,a,size,_):
 global span
 ip=a-n.CODE
 if ip==0x19e4:
  if progress:return dragon.stop(vm,a,size,None)
  progress.append(1)
 if (ip==0x1225 and mode=='reward'):
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  dragon.set(0x9c93,status)
  vm.reg_write(UC_X86_REG_IP,0x1228)
  return
 if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
 arg,pct=unpack('<HH',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),4))
 if ip==0x1a7f:dragon.set(0x789d,spell)
 if ip in (0x26d0,0x26f2,0x2720):
  span=arg*2*pct//100
  variance.call(0xe0c,arg,pct)
  dragon.set(0x7861,variance.get(0x7861))
 if ip in (0x1661,0x1b75,0x1e37,0x2327,0x22f4,0x207f,0x205c):
  dragon.set(0x7c93,draw(arg))
 if ip==0x1b65:
  wallet.call(0xf56,arg,pct)
  dragon.set(0x7861,wallet.get(0x7861))
 if ip==0x164a:wallet.call(0xfb9,arg)
 if ip==0x1760:items.append(arg)
 vm.reg_write(UC_X86_REG_IP,ip+5)
dragon.u.hook_add(UC_HOOK_CODE,control)
mode='profile'
dragon.call(0x284d)
profile=dict(zip(('skill','attack','defence','magic','power','ward','resolve','escape','critical','hp','mp'),
 [dragon.get(x) for x in (0x9cc3,0x9cc5,0x9cc7,0x9ccf,0x9cd1,0x9cd3,0x9cd5,0x9cd7,0x9cd9,0x9cdb,0x9cdd)]))
rows=[]
mode='round'
for i in range(320):
 spell=i%2
 hp=r.choice([5,120,210])
 skill=r.choice([0,26,66,130])
 atk=r.choice([37,59,120])
 defence=r.choice([0,29,80])
 will=r.choice([0,120])
 foe_hp=r.choice([5,90,245])
 foe_mp=r.choice([0,9,10,69])
 foe_will=r.choice([0,15,200])
 turn=r.choice([0,18,19])
 for off,v in [(0x7db7,hp),(0x7db9,20),(0x7dbb,will),(0x7d3f,skill),(0x7d41,atk),(0x7d43,defence),(0x7d45,skill),(0x7d47,atk),(0x7d49,defence),(0x9cab,foe_hp),(0x9cad,foe_mp),(0x9cd5,foe_will),(0x9ca7,turn),(0x9c93,0),(0x9ca1,3),(0x8a8d,0)]:dragon.set(off,v)
 stream=[];progress=[]
 dragon.call(0x19de)
 rows.append([[hp,skill,atk,defence,will,turn,foe_hp,foe_mp,foe_will,spell],stream,[dragon.get(o) for o in (0x7db7,0x7db9,0x7dbb,0x9cab,0x9cad,0x9cd5,0x9ca7,0x9c93)]])
rewards=[]
mode='reward'
for status in (1,2,3,4):
 for bags in (49,50):
  for gold in (300,99999):
   for off,v in [(0x7e85,bags),(0x7e87,50),(0x8a67,99)]:dragon.set(off,v)
   wallet.set(0x7d59,gold&65535);wallet.set(0x7d5b,gold>>16)
   items=[];stream=[]
   dragon.call(0x119f)
   if status==2:dragon.call(0x1421)
   rewards.append([[status,99,bags,gold],stream,[wallet.get(0x7d59)+(wallet.get(0x7d5b)<<16),items[0] if items else 0,dragon.get(0x8a67)]])
js="""const a=require('node:assert/strict'),f=require('./rng/forest-attack-study.cjs')
const [profile,rows,rewards]=JSON.parse(require('fs').readFileSync(0,'utf8'))
const counts=[0,0,0,0,0];let magic=0
for(const [args,stream,expected] of rows){
 const [hp,skill,atk,defence,resolve,turn,foeHp,foeMp,foeWill,spell]=args
 const t=f.dragonTrial({hp,maxHp:hp,mp:20,resolve},{pSkill:skill,pAtk:atk,pDef:defence,pMDef:defence,critical:3},skill,atk)
 a.deepEqual(t.foe,profile)
 t.turn=turn;Object.assign(t.foe,{hp:foeHp,mp:foeMp,resolve:foeWill})
 let i=0
 const q=f.runTrialRound(t,spell?'spell':'attack',n=>{
  const v=stream[i++]
  a.ok(v,JSON.stringify([args,stream,i,n]));a.equal(n,v[0],JSON.stringify([args,stream,i]))
  return v[1]
 })
 a.deepEqual([q.hero.hp,q.hero.mp,q.hero.resolve,q.foe.hp,q.foe.mp,q.foe.resolve,q.turn,q.status],expected,JSON.stringify([args,stream,q]))
 a.equal(i,stream.length);counts[q.status]++
 if(q.foe.mp<foeMp)magic++
}
for(const [args,stream,expected] of rewards){
 const q=f.dragonReward(...args,n=>{const v=stream.shift();a.equal(v[0],n);return v[1]})
 a.deepEqual([q.gold,q.item,q.butler],expected);a.equal(stream.length,0)
}
a.ok(magic>0)
console.log('Dragon original rounds, spells and awards:',rows.length,magic,rewards.length,counts)
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([profile,rows,rewards]),text=True,check=True)
