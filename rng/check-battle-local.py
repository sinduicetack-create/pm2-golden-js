"""Run isolated decision points using the private original. No files written."""
import sys, os, importlib, json, subprocess, struct
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX, UC_X86_REG_IP, UC_X86_REG_SP
m=n.Oracle(50)
w=n.Oracle(119)
cases=[]
def stack(u,offset=0):
 return struct.unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP)+offset,2))[0]
def observe(u,a,size,_):
 ip=a-n.CODE
 if ip==0x943:return m.stop(u,a,size,None)
 if size!=5 or u.mem_read(a,1)[0]!=0x9a:return
 if ip==0xe5d:
  # 0E3E returns through these nine sites only for the amount.
  m.set(0x7c93,amount if stack(u,8) in (0x3387,0x34fb,0x363a,0x37b7,0x392a,0x3ac7,0x3c51,0x3dce,0x3f58) else 0)
 elif 0x32f4<=ip<0x4078:m.set(0x7861,1)
 elif ip in (0x84b,0x134a):
  paid.append(stack(u))
  w.call(0xfb9,stack(u))
 elif ip in (0x8b5,0x1460):items.append(stack(u))
 elif ip in (0x871,0x1361,0x1af5,0x1d8b,0x1dbe):
  bounds.append(stack(u))
  m.set(0x7c93,rolls[len(bounds)-1])
 u.reg_write(UC_X86_REG_IP,ip+5)
m.u.hook_add(UC_HOOK_CODE,observe)
for ident,maximum in enumerate((51,101,31,81,1001,51,51,51,51),1):
 for amount in (0,1,maximum):
  m.set(0x9ce9,0);m.set(0x9cf7,0)
  m.call(0x32d7,ident)
  for route in ('win','retreat'):
   for gold in (100,99998):
    for bags in (49,50):
     for roll in (1,25,26,100):
      paid=[];items=[];bounds=[];rolls=[roll]
      w.set(0x7d59,gold&65535);w.set(0x7d5b,gold>>16)
      m.set(0x7e85,bags);m.set(0x7e87,50)
      m.call(0x12fd if route=='win' else 0x769)
      assert len(paid)==1 and len(items)<=1 and bounds in ([],[100])
      cases.append(['spoils',[ident,route,gold,bags,amount,roll],[],dict(amount=paid[0],gold=w.get(0x7d59)+65536*w.get(0x7d5b),draws=len(bounds),item=items[0] if items else 0)])
for side,entry,hp,res,dmg in [('player',0x1d4f,0x7db7,0x7dbb,0x9c95),('opponent',0x1abb,0x9cab,0x9cd5,0x9c97)]:
 for h,r in [(40,5),(40,0),(10,30)]:
  for damage in (0,4,5,10,40,41):
   for first in (1,10,11,30):
    for second in (49,50,51):
     for off,v in [(hp,h),(res,r),(dmg,damage),(0x9cd7,50),(0x9c93,0)]:m.set(off,v)
     rolls=[first,second];bounds=[]
     m.call(entry)
     cases.append(['hitResult',[side,h,r,damage,50],list(zip(bounds,rolls)),dict(hp=m.get(hp),resolve=m.get(res),status=m.get(0x9c93),draws=len(bounds))])
# Compare randomized opponent profiles and the player's physical/magic actions.
fighter=n.Oracle(50)
variance=n.Oracle(13)
def sample(maximum):
 v=[1,1+maximum//2,maximum][band]
 stream.append([maximum,v])
 return v
def variance_hook(u,a,size,_):
 u.reg_write(UC_X86_REG_AX,sample(stack(u)+1)-1)
 u.reg_write(UC_X86_REG_IP,0xe30)
variance.u.hook_add(UC_HOOK_CODE,variance_hook,begin=n.CODE+0xe2b,end=n.CODE+0xe2b)
def fight_hook(u,a,size,_):
 ip=a-n.CODE
 if size!=5 or u.mem_read(a,1)[0]!=0x9a:return
 if ip==0xe5d:fighter.set(0x7c93,sample(stack(u)+1)-1)
 if ip==0x150c:fighter.set(0x789d,spell)
 if ip in (0x1fcc,0x2050):
  ident=stack(u)
  fighter.set(0x7861,int(ident==selected_item))
  fighter.set(0x7867,3)
 if ip==0x20fc:fighter.set(0x789f,0)
 if ip==0x2143:consumed.append(stack(u))
 if ip==0x1e97:
  low,high=stack(u),stack(u,2)
  assert (low,high)==(20,60)
  fighter.set(0x7861,low-1+sample(high-low+1))
 if ip in (0x2161,0x2183,0x21b1):
  variance.call(0xe0c,stack(u),stack(u,2))
  fighter.set(0x7861,variance.get(0x7861))
 if ip in (0x18c6,0x1602,0x1b18,0x1af5,0x1d8b,0x1dbe,0x1f46):fighter.set(0x7c93,sample(stack(u)))
 if ip==0x15f2:fighter.set(0x7861,100) # 119:0F56 when foe MP is zero
 if 0x32f4<=ip<0x4078:fighter.set(0x7861,1)
 u.reg_write(UC_X86_REG_IP,ip+5)
fighter.u.hook_add(UC_HOOK_CODE,fight_hook)
for band in range(3):
 for ident in range(1,10):
  stream=[]
  fighter.call(0x32d7,ident)
  fields=['skill','attack','defence','magic','ward','resolve','escape','critical','hp','amount']
  foe=dict(zip(fields,[fighter.get(x) for x in (0x9cc3,0x9cc5,0x9cc7,0x9ccf,0x9cd3,0x9cd5,0x9cd7,0x9cd9,0x9cdb,0x9cdf)]))
  assert fighter.get(0x9cdd)==0
  cases.append(['opponent',[ident],stream,foe])
  for spell in (0,1):
   for skill,power in [(0,10),(40,10),(90,40),(100,100),(460,610)]:
    stream=[]
    for off,v in [(0x7d3f,skill),(0x7d41,power),(0x7d45,skill),(0x7d47,power),(0x7db9,20),(0x9ca1,3),(0x9cab,3000),(0x9cd5,3000),(0x9c97,0)]:fighter.set(off,v)
    fighter.call(0x1502)
    hit=fighter.get(0x9c9f)==1
    hero=dict(skill=skill,magic=skill,attack=power,power=power,critical=3)
    cases.append(['strike',[hero,foe,bool(spell)],stream,dict(hit=hit,critical=hit and fighter.get(0x9ca3)==1,damage=3000-fighter.get(0x9cab))])

# Stop at the next prompt, or let the real routine return upon a terminal result.
round_count=[]
def stop_at_prompt(u,a,size,_):
 if round_count:
  fighter.stop(u,a,size,None)
 round_count.append(1)
fighter.u.hook_add(UC_HOOK_CODE,stop_at_prompt,begin=n.CODE+0x148b,end=n.CODE+0x148b)
for band in range(3):
 for ident in range(1,10):
  stream=[]
  fighter.call(0x32d7,ident)
  fields=['skill','attack','defence','magic','ward','resolve','escape','critical','hp','amount']
  foe0=dict(zip(fields,[fighter.get(x) for x in (0x9cc3,0x9cc5,0x9cc7,0x9ccf,0x9cd3,0x9cd5,0x9cd7,0x9cd9,0x9cdb,0x9cdf)]))
  for spell in (0,1):
   for turn in (0,19):
    for hp,res,skill,power in [(5,30,0,10),(40,0,30,45),(40,5,50,75),(400,13,85,150),(400,250,120,450)]:
     hero=dict(hp=hp,mp=20,resolve=res,skill=skill,attack=power,defence=12,magic=skill,power=power,ward=14,critical=3)
     foe=foe0.copy()
     for offset,v in [
        (0x7db7,hp),(0x7db9,20),(0x7dbb,res),(0x7d3f,skill),(0x7d41,power),(0x7d43,12),(0x7d45,skill),(0x7d47,power),(0x7d49,14),
        (0x9ca1,3),(0x9ca7,turn),(0x9c93,0),(0x9cab,foe['hp']),(0x9cad,0),(0x9cd5,foe['resolve'])]:
      fighter.set(offset,v)
     stream=[];round_count.clear()
     fighter.call(0x1485)
     args=dict(id=ident,hero=hero,foe=foe,turn=turn,status=0)
     words=[fighter.get(x) for x in (0x7db7,0x7db9,0x7dbb,0x9cab,0x9cd5,0x9ca7,0x9c93)]
     cases.append(['round',[args,'spell' if spell else 'attack'],stream,words])

# Original spell validates the 10 MP floor before skipping expenditure.
# At the valid MP boundary, exercise the waiver branch; do not infer flag provenance.
spell=1
for band in range(3):
 for mp in (10,17):
  stream=[]
  fighter.call(0x32d7,3)
  names=['skill','attack','defence','magic','ward','resolve','escape','critical','hp','amount']
  foe=dict(zip(names,[fighter.get(x) for x in (0x9cc3,0x9cc5,0x9cc7,0x9ccf,0x9cd3,0x9cd5,0x9cd7,0x9cd9,0x9cdb,0x9cdf)]))
  hero=dict(hp=40,mp=mp,resolve=50,skill=40,attack=55,defence=30,magic=40,power=55,ward=25,critical=3,freeMagic=True)
  for off,v in [(0x7db7,40),(0x7db9,mp),(0x7dbb,50),(0x7d3f,40),(0x7d41,55),(0x7d43,30),(0x7d45,40),(0x7d47,55),(0x7d49,25),(0x9ca1,3),(0x9ca7,0),(0x9c93,0),(0x9cab,foe['hp']),(0x9cad,0),(0x9cd5,foe['resolve']),(0x8a8d,1)]:
   fighter.set(off,v)
  stream=[];round_count.clear()
  fighter.call(0x1485)
  assert fighter.get(0x7db9)==mp
  words=[fighter.get(x) for x in (0x7db7,0x7db9,0x7dbb,0x9cab,0x9cd5,0x9ca7,0x9c93)]
  cases.append(['round',[dict(id=3,hero=hero,foe=foe,turn=0,status=0),'spell'],stream,words])
fighter.set(0x8a8d,0)

# Use the original item selector and application with isolated menu input.
# No UI or guest inventory mutation is performed; verify original removal slot.
spell=2
for band in range(3):
 for selected_item in (16,17):
  for old_damage in (0,9,30):
   for foe_hp in (10,40,100):
    for hero_hp in (5,25,50):
     consumed=[]
     hero=dict(maxHp=50,hp=hero_hp,mp=20,resolve=50,skill=40,attack=55,defence=30,magic=40,power=55,ward=25,critical=3)
     stream=[]
     fighter.call(0x32d7,3)
     names=['skill','attack','defence','magic','ward','resolve','escape','critical','hp','amount']
     foe=dict(zip(names,[fighter.get(x) for x in (0x9cc3,0x9cc5,0x9cc7,0x9ccf,0x9cd3,0x9cd5,0x9cd7,0x9cd9,0x9cdb,0x9cdf)]))
     foe['hp']=foe_hp;foe['resolve']=20
     for off,v in [(0x7db3,50),(0x7db7,hero_hp),(0x7db9,20),(0x7dbb,50),(0x7d3f,40),(0x7d41,55),(0x7d43,30),(0x7d45,40),(0x7d47,55),(0x7d49,25),(0x9ca1,3),(0x9ca7,0),(0x9c93,0),(0x9c97,old_damage),(0x9c99,0),(0x9cab,foe_hp),(0x9cad,0),(0x9cd5,20),(0x7e89+6,selected_item)]:
      fighter.set(off,v)
     stream=[];round_count.clear()
     fighter.call(0x1485)
     assert consumed==[3]
     args=dict(id=3,hero=hero,foe=foe,turn=0,status=0,lastDamage=old_damage)
     words=[fighter.get(x) for x in (0x7db7,0x7db9,0x7dbb,0x9cab,0x9cd5,0x9ca7,0x9c93)]
     cases.append(['round',[args,'pill' if selected_item==16 else 'bomb'],stream,words])

# Segment 50's actual post-fight dispatch, with only the round result injected.
after=n.Oracle(50)
after_wallet=n.Oracle(119)
def aftermath_hook(u,a,size,_):
 ip=a-n.CODE
 if ip==0x0148: # establish the original entry frame before jumping to attack dialogue
  u.reg_write(UC_X86_REG_IP,0x646)
  return
 if ip==0x1007:
  u.reg_write(UC_X86_REG_SP,u.reg_read(UC_X86_REG_SP)+2) # remove PUSH CS for skipped near call
  u.reg_write(UC_X86_REG_IP,0x100a)
  after.set(0x9c93,status)
  return
 if size!=5 or u.mem_read(a,1)[0]!=0x9a:return
 if ip in (0x84b,0x134a):after_wallet.call(0xfb9,stack(u))
 if ip in (0x8b5,0x1460):loot.append(stack(u))
 if ip in (0x871,0x1361):
  sample(100)
  after.set(0x7c93,itemroll)
 u.reg_write(UC_X86_REG_IP,ip+5)
after.u.hook_add(UC_HOOK_CODE,aftermath_hook)
for status in (1,2,3,4):
 for area in range(4):
  for ident,item in [(1,0),(5,19),(9,17)]:
   for butler,owned,amount,itemroll in [(0,49,73,25),(98,50,31,25),(99,49,89,26),(100,50,45,100)]:
    for off,val in [(0x996b,area),(0x8a67,butler),(0x9cdf,amount),(0x7e85,owned),(0x7e87,50),(0x9ce9,item),(0x9cf7,0),(0x9cdb,100),(0x9cdd,0)]:
     after.set(off,val)
    after_wallet.set(0x7d59,390);after_wallet.set(0x7d5b,0)
    stream=[];loot=[]
    m.set(0x9ce9,0);m.set(0x9cf7,0)
    m.call(0x32d7,ident)
    for off in range(0x9ce1,0x9cf9,2):after.set(off,m.get(off))
    after.call(0x013e,ident)
    result=dict(eventCode=after.u.reg_read(UC_X86_REG_AX),butler=after.get(0x8a67),gold=after_wallet.get(0x7d59)+65536*after_wallet.get(0x7d5b),item=loot[0] if loot else 0)
    cases.append(['aftermath',[area,ident,status,butler,owned,amount,390],[(n,itemroll) for n,_ in stream],result])

# Departure assigns temporary combat meters; they are not derived again at each encounter.
departure=n.Oracle(15)
for stamina,burden in [(0,0),(0,2),(5,5),(6,5),(71,7),(999,33),(32767,999)]:
 for intelligence in (0,17,999):
  for warrior,magic in [(0,0),(6,11),(11,6),(28,28),(999,0)]:
   for off,v in [(0x7d23,stamina),(0x7dbd,burden),(0x7d27,intelligence),(0x7d37,warrior),(0x7d39,magic)]:
    departure.set(off,v)
   departure.call(0x409)
   expected=dict(zip(('maxHp','maxMp','hp','mp','resolve'),[departure.get(x) for x in (0x7db3,0x7db5,0x7db7,0x7db9,0x7dbb)]))
   cases.append(['expeditionVitals',[stamina,burden,intelligence,warrior,magic],[],expected])
medicine=n.Oracle(14)
def medicine_roll(u,a,size,_):
 assert stack(u)==50
 medicine.set(0x7c93,roll)
 u.reg_write(UC_X86_REG_IP,0xcbe)
medicine.u.hook_add(UC_HOOK_CODE,medicine_roll,begin=n.CODE+0xcb9,end=n.CODE+0xcb9)
for maxhp in (0,1,25,300,999):
 for hp in sorted({0,maxhp//2,maxhp}):
  for roll in (1,13,50):
   medicine.set(0x7db3,maxhp);medicine.set(0x7db7,hp)
   medicine.call(0xcb1)
   cases.append(['expeditionMedicine',[dict(maxHp=maxhp,hp=hp)],[[50,roll]],dict(hp=medicine.get(0x7db7),gained=medicine.get(0x328e))])
# Use real equip modifiers and the forest critical initialization subpath.
armory=n.Oracle(13)
crit=n.Oracle(50)
def stopcrit(u,address,size,_):
 crit.stop(u,address,size,None)
crit.u.hook_add(UC_HOOK_CODE,stopcrit,begin=n.CODE+0xf8b,end=n.CODE+0xf8b)
names=['pSkill','pAtk','pDef','pMDef','charm']
offsets=[0x7d3f,0x7d41,0x7d43,0x7d49,0x7d2b]
for weapon in (None,1,2,3,6,7):
 for armor in (None,11,14,15):
  for base in (0,1,19,54,999,32766):
   for x in offsets:armory.set(x,base)
   armory.set(0x8a6f,0)
   for item in (weapon,armor):
    if item:armory.call(0x324,item)
   crit.set(0x8a6f,armory.get(0x8a6f))
   crit.call(0xf78)
   result=dict(zip(names,[armory.get(x) for x in offsets]))
   result['critical']=crit.get(0x9ca1)
   case=dict(zip(('fightHidden','swordHidden','defenseHidden','magicDefenseHidden','charm'),[base]*5))
   case.update(weapon=weapon,armor=armor)
   cases.append(['forestGear',[case],[],result])

js="""const f={...require('./rng/forest-attack-study.cjs'),...require('./rng/town.cjs')},a=require('node:assert/strict')
const cases=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [key,args,rolls,expected] of cases){
 const draw=n=>{const r=rolls.shift();a.ok(r,JSON.stringify([key,args,n]));a.equal(n,r[0],JSON.stringify([key,args,n,r]));return r[1]}
 const next=key==='round'?f.runTrialRound(...args,draw):null
 const actual=next?[next.hero.hp,next.hero.mp,next.hero.resolve,next.foe.hp,next.foe.resolve,next.turn,next.status]:f[key](...args,draw)
 a.deepEqual(actual,expected,JSON.stringify([key,args,actual,expected]))
 a.equal(rolls.length,0,JSON.stringify([key,args,rolls]))
}
console.log('Battle isolated matches:',cases.length)"""
subprocess.run(['node','-e',js],input=json.dumps(cases),text=True,cwd=root,check=True)
