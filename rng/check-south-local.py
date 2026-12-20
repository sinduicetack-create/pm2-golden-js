"""Original South chest branches and two-tile opening artwork (no media)."""
import importlib,json,os,subprocess,sys
from pathlib import Path
from struct import pack,unpack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_SP,UC_X86_REG_IP
guest=n.Oracle(48)
m=n.Oracle(31)
m.set(0x4b10,3);m.set(0x4b12,160)
for ptr,seg in ((0x4b34,0x5000),(0x4b38,0x6000)):
 m.u.mem_write(n.DATA+ptr,pack('<HH',0,seg))
def copy(vm,a,size,_):
 vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+8)
 vm.reg_write(UC_X86_REG_IP,0x2bc6)
m.u.hook_add(UC_HOOK_CODE,copy,begin=n.CODE+0x2bc1,end=n.CODE+0x2bc1)
def calls(vm,a,size,_):
 ip=a-n.CODE
 if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
 sp=vm.reg_read(UC_X86_REG_SP)
 arg=unpack('<H',vm.mem_read(n.STACK+sp,2))[0]
 if ip==0x140c:observed['facing']=arg
 if ip in (0x1528,0x159f,0x1661):observed['patches'].append(arg)
 if ip in (0x1613,0x170c):observed['dy']=unpack('<5h',vm.mem_read(n.STACK+sp,10))[3]
 if ip==0x16e2:observed['gold']=arg
 if ip==0x173e:observed['item']=arg
 vm.reg_write(UC_X86_REG_IP,ip+5)
guest.u.hook_add(UC_HOOK_CODE,calls)
cases=[];art=[]
for idx,(x,y,flag) in enumerate([(9,47,0x7d15),(107,94,0x7d17),(134,136,0x7d19)],1):
 for xx,yy in [(x+j,y) for j in range(-2,3)]+[(x,y-1),(x,y+1)]:
  for facing in range(4):
   for dx,dy in ((0,-1),(1,-1),(0,0),(0,1)):
    for opened,bags in ((0,0),(0,49),(0,50),(1,49)):
     for f in (0x7d15,0x7d17,0x7d19):guest.set(f,0)
     for off,v in ((flag,opened),(0x7e85,bags),(0x7e87,50),(0x9f27,xx),(0x9f29,yy),(0x9f2b,facing),(0x9f2f,dx),(0x9f31,dy&65535)):guest.set(off,v)
     observed=dict(patches=[],dy=0,gold=0,item=0,facing=facing)
     guest.call(0x13e6)
     cases.append([xx,yy,facing,dx,dy,idx,bags,opened,observed,guest.get(flag)])
 for masked in (False,True):
  start=(y-2)*160+x
  m.u.mem_write(0x50000+2*start,pack('<HH',10,11))
  m.u.mem_write(0x60000+2*start,pack('<HH',20,21) if masked else bytes(4))
  m.call(0x2ba3,idx+4)
  art.append([idx,masked,list(unpack('<HH',m.u.mem_read(0x50000+2*start,4))),list(unpack('<HH',m.u.mem_read(0x60000+2*start,4)))])
js="""const a=require('node:assert/strict'),e=require('./rng/adventure-motion.cjs'),{southTerrain}=require('./rng/adventure-map.cjs')
const [cases,art]=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [x,y,f,dx,dy,idx,bags,opened,r,flag] of cases){
 const eligible=e.southChest(x,y,f,dx,dy)===idx&&!opened
 const award=e.southAwards[idx],held=eligible&&(award.gold||bags<50)
 a.equal(r.dy,eligible?1:0)
 a.equal(r.gold,eligible?(award.gold??0):0)
 a.equal(r.item,held?(award.item??0):0)
 a.equal(flag,Number(opened||!!held))
 a.deepEqual(r.patches,!eligible?[]:held?[idx+4]:[idx+4,idx+9])
}
for(const [idx,masked,tile,mask] of art){
 const map={region:'RPGS',width:160,height:160,tiles:new Uint16Array(25600),masks:new Uint16Array(25600)}
 const [x,y]=[[9,45],[107,92],[134,134]][idx-1],i=y*160+x
 map.tiles.set([10,11],i)
 if(masked)map.masks.set([20,21],i)
 const out=southTerrain(map,{southChests:[idx]})
 a.deepEqual([...out.tiles.slice(i,i+2)],tile)
 a.deepEqual([...out.masks.slice(i,i+2)],mask)
}
console.log('South isolated chest matches:',cases.length,'plus six artwork cases')"""
subprocess.run(['node','-e',js],input=json.dumps([cases,art]),text=True,cwd=root,check=True)


# Move on the native current routes, omitting only presentation subroutines.
current=n.Oracle(48)
slip=n.Oracle(31)
near={(0x24db,5),(0x24f8,5),(0x24fc,5),(0x2519,5),(0x2534,5),(0x2538,5),
 (0x2548,5),(0x2565,5),(0x2569,5),(0x2585,5),(0x25a2,5),(0x25a6,5),
 (0x25c2,5),(0x25c6,5),(0x25d6,5),(0x25da,5),(0x25e4,5),(0x25e8,5),
 (0x25ec,5),(0x25f0,5),(0x25f4,5),(0x25f8,5),(0x27dd,5),(0x27e1,5),
 (0x27fd,5),(0x2801,5),(0x2819,5),(0x2820,5),(0x2824,5)}
near={ip for ip,_ in near}
def drift(vm,a,size,_):
 ip=a-n.CODE
 if ip in near:
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  vm.reg_write(UC_X86_REG_IP,ip+3)
 elif ip==0x2266:
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+8)
  vm.reg_write(UC_X86_REG_IP,ip+5)
 elif ip==0x25a9:
  vm.reg_write(UC_X86_REG_IP,ip+5)
slip.u.hook_add(UC_HOOK_CODE,drift)
def river(vm,a,size,_):
 ip=a-n.CODE
 if ip in (0x1165,0x1183):
  amount=unpack('<H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
  slip.call(0x29c2,amount)
 elif ip in (0x116d,0x118b):slip.call(0x224b,7)
 else:return
 vm.reg_write(UC_X86_REG_IP,ip+5)
current.u.hook_add(UC_HOOK_CODE,river)
flows=[]
for x,y in [(33,60),(75,60),(107,60),(9,106),(32,60),(75,59),(9,105)]:
 for facing in range(4):
  for field,value in [(0x9f27,x),(0x9f29,y),(0x9f2b,facing),(0x9f2f,0),(0x9f31,0),(0x9f33,0)]:
   current.set(field,value)
  for field,value in [(0x4b18,y-12),(0x4b1c,10),(0x4b1e,facing)]:
   slip.set(field,value)
  current.call(0x10f4)
  flows.append([dict(area=3,cameraX=x-4,cameraY=y-12,column=4,row=10,facing=facing),
   slip.get(0x4b18)-(y-12),slip.get(0x4b1e)])
drift_js="""const a=require('node:assert/strict'),e=require('./rng/adventure-motion.cjs')
for(const [w,dy,facing] of JSON.parse(require('fs').readFileSync(0,'utf8'))){
 const v=e.southCurrent(w)
 a.deepEqual(v,dy?{...w,cameraY:w.cameraY+dy,facing}:null)
}
console.log('South current isolation matched 28 coordinate/facing cases')
"""
subprocess.run(['node','-e',drift_js],cwd=root,input=json.dumps(flows),text=True,check=True)


# The four signs use distinct localized strings and two pushback directions.
signs=n.Oracle(48)
offsets={0x1199:1,0x11c0:2,0x1203:3,0x123e:4}
def sign_hook(vm,a,size,_):
 ip=a-n.CODE
 if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
 sp=vm.reg_read(UC_X86_REG_SP)
 if ip==0x136f:sign_case['sign']=offsets[unpack('<H',vm.mem_read(n.STACK+sp+2,2))[0]]
 if ip in (0x1398,0x13b1):
  v=unpack('<5h',vm.mem_read(n.STACK+sp,10))
  assert v[0]==v[1]==0 and v[4]==1
  sign_case['dx'],sign_case['dy']=v[2:4]
 vm.reg_write(UC_X86_REG_IP,ip+5)
signs.u.hook_add(UC_HOOK_CODE,sign_hook)
checks=[]
for ox,oy in ((76,58),(46,140),(58,16),(104,150)):
 for x in range(ox-1,ox+3):
  for y in range(oy-1,oy+3):
   for facing in range(4):
    for off,v in ((0x9f27,x),(0x9f29,y),(0x9f2b,facing)):signs.set(off,v)
    sign_case={'sign':0,'dx':0,'dy':0}
    signs.call(0x1273)
    checks.append([dict(area=3,cameraX=x-4,cameraY=y-12,column=4,row=10,facing=facing),sign_case,signs.get(0x9f2b)])
sign_js="""const a=require('node:assert/strict'),e=require('./rng/adventure-motion.cjs')
for(const [w,r,f] of JSON.parse(require('fs').readFileSync(0,'utf8'))){
 const v=e.southSign(w)
 a.deepEqual(v,r.sign?{sign:r.sign,state:{...w,column:w.column+r.dx,row:w.row+r.dy,facing:f}}:null)
}
console.log('South signs: original triggers, four messages and pushback match across 256 cases')
"""
subprocess.run(['node','-e',sign_js],cwd=root,input=json.dumps(checks),text=True,check=True)
