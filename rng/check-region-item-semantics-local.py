"""Original isolated loot pickup dispatcher and the accessory-typed #4 apply/remove.
Original game stays closed. Presentation/text copies are stubbed, not item/category logic.
"""
from pathlib import Path
from struct import unpack
import itertools,json,os,subprocess,sys,importlib
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
add=n.Oracle(12); effect=n.Oracle(13)
fields={'fightHidden':0x7d3f,'swordHidden':0x7d41,'defenseHidden':0x7d43,
'forestCrystalCount':0x8a83,'warrior':0x7d37,'coastalCharmCount':0x8a85,
'magicDefenseHidden':0x7d49,'stamina':0x7d23,'stress':0x7d35,'charm':0x7d2b,'sin':0x7d2d,'itemWeightDelta':0x7dab}
def read(oracle):return {key:oracle.get(field) for key,field in fields.items()}
def hook(u,a,z,_):
 ip=a-n.CODE
 if ip in [0xd73,0xd8e,0xff8,0x1010,0x105c,0x1074,0x10bf,0x10d7,0xf38,0xf46]:
  u.reg_write(UC_X86_REG_IP,ip+5)
 elif ip in [0xdb6,0xfcc,0x101c,0x1030,0x1080,0x1093,0x10e3,0xf20]:
  id=unpack('<H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),2))[0]
  for field in fields.values():effect.set(field,add.get(field))
  isremove=ip in [0xfcc,0x1030,0x1093,0xf20]
  # Source dispatcher calls clamp far addresses in the same segment: Oracle maps them.
  effect.call(0x5df if isremove else 0x324,id)
  for field in fields.values():add.set(field,effect.get(field))
  u.reg_write(UC_X86_REG_IP,ip+5)
add.u.hook_add(UC_HOOK_CODE,hook)
rows=[]
equips=[]
unequips=[]
for (id,typ),size,base in itertools.product([(4,1000),(4,2000),(16,0),(17,0),(26,4000),(27,4000),
 (28,4000),(29,4000),(30,4000),(36,4000),(42,4000),(52,3000),(104,5000)],[0,49,50],[0,1,10,123,32767]):
 for field in fields.values():add.set(field,base)
 for field,val in [(0x7e85,size),(0x7e87,50),(0x7e1d,0),(0x7e51,0),(0x7de9,0),(0x7e89+size*2,0)]:add.set(field,val)
 result=add.call(0xd20,id,0,typ,0,n.DATA>>4,0,n.DATA>>4)
 stored=add.get(0x7e89+size*2)
 rows.append([[id,typ,size,base],[result,stored,read(add)]])
 if id==4 and size<50:
  add.call(0xf92,size)
  assert [add.get(0x7e1d),add.get(0x7e51)]==([4,0] if typ==1000 else [0,4])
  # Empty accessory vs weapon does not undo item #4. Those stats are active in either slot.
  assert add.get(0x7d3f)==max(0,base-2)
  assert add.get(0x7d41)==(base+12 if base+12<32768 else 0)
  if typ==2000 and size<49:
   first=read(add)
   add.call(0xd20,11,0,2000,0,n.DATA>>4,0,n.DATA>>4)
   add.call(0xf92,size+1)
   equips.append([base,first,read(add)])
   add.call(0xf92,size)
   before_unequip=read(add)
   add.call(0xec9,2)
   assert add.get(0x7e51)==0
   unequips.append([base,before_unequip,read(add)])
js="""
const C=require('./rng/forest-carry.cjs'),T=require('./rng/town.cjs'),assert=require('node:assert/strict')
const [rows,equips,unequips]=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [[id,typ,size,base],[ret,stored,expected]] of rows){
 const s={trailCarryRules:true,bag:Array(size).fill(16)}
 for(const field of Object.keys(expected))s[field]=base;
 assert.equal(C.forestCarry(s,id,typ,true),!ret);
 assert.equal(s.bag[size]??0,stored);
 assert.equal(s.regionalAccessory4Count??0,Number(id===4&&typ===2000&&!ret));
 for(const field of Object.keys(expected))assert.equal((s[field]+65536)%65536,expected[field],id+'/'+typ+'/'+size+'/'+base+'/'+field);
}
function panel(s,expected){
 const f=T.forestGear(s);
 assert.deepEqual([f.pSkill,f.pAtk,f.pDef,f.pMDef,f.charm],['fightHidden','swordHidden','defenseHidden','magicDefenseHidden','charm'].map(k=>expected[k]))
}
for(const [base,first,second] of equips){
 const s={bag:[4,11],regionalAccessory4Count:1}
 for(const field of Object.keys(first))s[field]=base;
 let t=T.equipRegionalAccessory(s);panel(t,first);assert.equal(t.armor,4);assert.equal(t.weapon,undefined);
 t=T.equip(t,11);panel(t,second);assert.equal(t.armor,11);assert.equal(t.regionalAccessory4Equipped,false);
}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([rows,equips,unequips]),text=True,check=True)
print(len(rows),'original dispatcher cases matched; 20 accessory versus weapon original equips; '+str(len(equips))+' JS-matched native accessory replacement paths; '+str(len(unequips))+' JS-matched native accessory removals')

drop=n.Oracle(51)
def drop_hook(u,a,z,_):
 ip=a-n.CODE
 if z!=5 or u.mem_read(a,1)[0]!=0x9a:return
 if ip==0x156f:drop.set(0x7c93,roll)
 elif ip==0x166c:
  args=unpack('<7H',u.mem_read(n.STACK+u.reg_read(UC_X86_REG_SP),14))
  assert args[:3]==(52,3000,3000)
  add.set(0x7e85,drop.get(0x7e85));add.set(0x7e87,50)
  assert add.call(0xd20,*args)==0
  drop.set(0x7e85,add.get(0x7e85))
  assert add.get(0x7e89+2*size)==52
 u.reg_write(UC_X86_REG_IP,ip+5)
drop.u.hook_add(UC_HOOK_CODE,drop_hook)
for size,roll in itertools.product([0,49,50],[1,10,11,100]):
 for addr,value in [(0x9cdf,0),(0x9ce9,52),(0x9ceb,3000),(0x9ced,3000),(0x9cf7,10),
                    (0x7e85,size),(0x7e87,50),(0x8b9f,0)]:drop.set(addr,value)
 drop.call(0x150b)
 assert drop.get(0x8b9f)==int(size<50 and roll<=10)
 assert drop.get(0x7e85)==size+int(size<50 and roll<=10)
print('12 native complete #52 reward gates: claimed flag only after successful deposit')
