"""Compare West Desert routing, light transitions and exit paths in RAM."""
import importlib
import json
import os
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
study = root.parent / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study))
os.chdir(study)
native = importlib.import_module('calendar-oracle')
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_AX, UC_X86_REG_SI

def stop_at(vm,address,length,oracle):
 oracle.stop(vm,address,length,None)
# Map regional instruction offsets to equivalent west dispatcher boundaries.
for seg,start,translate in [
 (47,0x4a5,{}),
 (48,0x4a3,{0x4a3:0x4a5,0x82b:0x82d,0x836:0x838,0x841:0x843,0x526:0x528,0x788:0x78a}),
 (49,0x559,{0x559:0x4a5,0x8e9:0x82d,0x8f4:0x838,0x8ff:0x843,0x111:0x10c,0x5e4:0x528,0x846:0x78a})]:
 desert=native.Oracle(seg)
 phase_trace=[]
 def trace_desert(vm,address,length,_):
     ip=address-native.CODE
     ip=translate.get(ip,ip)
     if ip==0x4a5:
         desert.set(0x7863,remaining_light)
         vm.reg_write(UC_X86_REG_IP,address-native.CODE+5)
     elif ip==0x82d:
         desert.set(0x7cef,desert.get(0x7cef)+1)
         phase_trace.append('advance')
         vm.reg_write(UC_X86_REG_IP,address-native.CODE+5)
     elif ip in (0x838,0x843):
         vm.reg_write(UC_X86_REG_IP,address-native.CODE+5)
     elif ip in (0x10c,0x528,0x78a):
         phase_trace.append({0x10c:'hold',0x528:'switch',0x78a:'return'}[ip])
         desert.stop(vm,address,length,None)
 desert.u.hook_add(UC_HOOK_CODE,trace_desert)
 phase_cases=[]
 for day,hi in [(3,12),(11,12),(12,12),(28,29),(29,29)]:
     for phase in (1,2,3,4):
         for remaining_light in (0,1,400):
             phase_trace.clear()
             for addr,value in [(0x7cef,day),(0x996f,hi),(0x9c1f,phase),(0x9c21,0),(0x9c1b,0)]:
                 desert.set(addr,value)
             desert.call(start)
             phase_cases.append([day,hi,phase,remaining_light,desert.get(0x7cef),desert.get(0x9c1f),phase_trace[:]])
 node_phases='''
 const fs=require("node:fs"),assert=require("node:assert/strict")
 const {expeditionForestPhase}=require("./rng/adventure-clock.cjs")
 const cases=JSON.parse(fs.readFileSync(0,"utf8"))
 for(const [day,hi,phase,remaining,expectedDay,expectedPhase,trace] of cases){
  const actual=expeditionForestPhase(day,hi,phase,remaining)
  assert.deepEqual([actual.day,actual.phase,actual.action],[expectedDay,expectedPhase,trace.at(-1)])
  assert.equal(actual.day!==day,trace.includes('advance'))
 }
 console.log(cases.length+" original region light and calendar dispatcher cases matched.")
 '''
 subprocess.run(['node','-e',node_phases],cwd=root,input=json.dumps(phase_cases),text=True,check=True)
 # Select west and follow the main switch to the original region handler.
 departure=native.Oracle(15)
 main=native.Oracle(5)
 departure.u.hook_add(UC_HOOK_CODE,stop_at,departure,begin=native.CODE+0x3f7,end=native.CODE+0x3f7)
 departure.set(0x996b,seg-46)
 departure.call(0x391)
 code=departure.u.reg_read(UC_X86_REG_AX)
 assert code==0x57+seg-47
 target=0x616+7*(seg-47)
 main.u.hook_add(UC_HOOK_CODE,stop_at,main,begin=native.CODE+target,end=native.CODE+target)
 main.u.reg_write(UC_X86_REG_SI,code)
 main.call(0x2a3)
 assert main.u.reg_read(UC_X86_REG_IP)==target
 assert any(i==target+1 and m==seg and k==0x7d for i,t,f,m,k in reloc(5))
 print(f'Route {code:#x} -> {seg}:007D matched')
from struct import unpack
from unicorn.x86_const import UC_X86_REG_SP
move=native.Oracle(31)
def skip_draw(vm,a,size,_):
 if a==native.CODE+0x2a54:
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  vm.reg_write(UC_X86_REG_IP,0x2a57)
move.u.hook_add(UC_HOOK_CODE,skip_draw)
gate=native.Oracle(47)
def trace_exit(vm,a,size,_):
 global branch
 ip=a-native.CODE
 if ip in (0x10c,0x4a5,0x812):
  branch=ip
  return gate.stop(vm,a,size,None)
 if size==5 and vm.mem_read(a,1)[0]==0x9a:
  if ip==0x260:
   args=unpack('<5H',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),10))
   move.set(0x4b1a,left-172)
   move.call(0x2a26,*args)
   assert move.get(0x4b1a)+172==left-2
  if ip in (0x198,0x229):gate.set(0x789d,choice)
  vm.reg_write(UC_X86_REG_IP,ip+5)
gate.u.hook_add(UC_HOOK_CODE,trace_exit)
for x,lo,hi in [(193,63,66),(197,35,38)]:
 for y in range(lo,hi+1):
  for left in (x-1,x):
   for choice in (0,1):
    branch=None
    for off,v in [(0x9f27,left),(0x9f29,y),(0x9f2b,3),(0x9f2f,1),(0x9f31,0),(0x8b6d,0)]:gate.set(off,v)
    gate.call(0x151)
    assert branch==(0x10c if left<x else 0x4a5 if choice else 0x812),(left,y,choice,branch)
    if branch==0x812:
     assert gate.u.reg_read(UC_X86_REG_AX)==0xad and gate.get(0x8b6d)==int(x==193)
print('32 desert exit paths matched')
ch=native.Oracle(47)
samples=[]
def check_chest(vm,a,size,_):
 global result
 ip=a-native.CODE
 if ip==0x1a0a:
  assert ch.get(0x7d0d)==1
  result=[1,unpack('<H',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]]
  return ch.stop(vm,a,size,None)
 if ip in (0x175c,0x19ae):
  if ip==0x19ae:
   ident=ch.get(0x7875)
   assert ch.get(0x7d0b+ident*2)==1
   amount=unpack('<H',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),2))[0]
   result=[ident,amount]
  return ch.stop(vm,a,size,None)
 if size==5 and vm.mem_read(a,1)[0]==0x9a:vm.reg_write(UC_X86_REG_IP,ip+5)
ch.u.hook_add(UC_HOOK_CODE,check_chest)
for chest,x0,y0 in [(2,76,29),(3,75,79),(4,145,56)]:
 for x in range(x0-1,x0+4):
  for y in range(y0-1,y0+2):
   for heading,dx,dy in [(0,0,0),(2,0,-1),(3,1,0),(1,0,1)]:
    for opened in ([],[chest]):
     result=[0,0]
     for i in (2,3,4):ch.set(0x7d0b+i*2,int(i in opened))
     for off,v in [(0x9f27,x),(0x9f29,y),(0x9f2b,heading),(0x9f2f,dx),(0x9f31,dy)]:ch.set(off,v&65535)
     ch.call(0x167f)
     samples.append([[x,y,heading,dx,dy,opened],result])
for x in range(96,100):
 for y in (20,21,22):
  for count in (49,50):
   for opened in ([],[1]):
    result=[0,0]
    for off,v in [(0x9f27,x),(0x9f29,y),(0x9f2b,0),(0x7d0d,int(bool(opened))),(0x7e85,count),(0x7e87,50)]:ch.set(off,v)
    ch.call(0x167f)
    assert ch.get(0x7d0d)==int(bool(opened) or result[0]==1)
    samples.append([[x,y,0,0,-1,opened],result,count])
script="""
const {westChest,westGold}=require('./rng/adventure-motion.cjs'),assert=require('node:assert/strict')
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [args,expected,count] of rows){
 const id=westChest(...args)
 assert.deepEqual(id===1?(count<50?[1,28]:[0,0]):[id,id?westGold(id):0],expected)
}
console.log(rows.length+' west chest cases matched')
"""
subprocess.run(['node','-e',script],cwd=root,input=json.dumps(samples),text=True,check=True)
# Fixed event 34 is not a normal encounter. Stop before any story dialogue.
block=native.Oracle(47)
post=native.Oracle(75)
for ip in (0x812,0x10c):
 block.u.hook_add(UC_HOOK_CODE,stop_at,block,begin=native.CODE+ip,end=native.CODE+ip)
for ip in (0xdd4,0xfa2):
 post.u.hook_add(UC_HOOK_CODE,stop_at,post,begin=native.CODE+ip,end=native.CODE+ip)
for y in range(35,39):
 for cleared in (0,1):
  for field,value in [(0x9f27,96),(0x9f29,y),(0x8aa7,cleared),(0x8acd,0),(0x9f2b,2),(0x9f2f,65535),(0x9f31,0)]:block.set(field,value)
  block.call(0x151)
  if cleared:assert block.u.reg_read(UC_X86_REG_IP)==0x10c
  else:assert block.get(0x9f39)==34 and block.u.reg_read(UC_X86_REG_AX)==31
for status in (1,2,3,4):
 post.set(0x8aa7,0)
 post.set(0x9c93,status)
 post.call(0xdbd)
 assert post.get(0x8aa7)==int(status in (1,4))
print('Event 34: eight approach checks and four controlled post-combat checks passed')
# 75:0778 through the original menu, payment and map-return dispatch.
story=native.Oracle(75)
wallet=native.Oracle(119)
def control(vm,a,size,_):
 global offered,combat
 ip=a-native.CODE
 if ip==0x113b:return story.stop(vm,a,size,None)
 if ip in (0x7e0,0x7e5,0xdad,0x103b):
  if ip==0xdad:
   combat=True
   story.set(0x9c93,status)
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  vm.reg_write(UC_X86_REG_IP,ip+3)
 if size==5 and vm.mem_read(a,1)[0]==0x9a:
  args=unpack('<5H',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),10))
  if ip in (0x79a,0x10c0):move.call(0x2a26,*args)
  if ip in (0x9f1,0xad6,0xbd0):
   wallet.call(0xff0 if ip==0xbd0 else 0x1040,args[0])
   story.set(0x7861,wallet.get(0x7861))
  if ip==0xb73:
   offered=True
   story.set(0x789d,choice)
  vm.reg_write(UC_X86_REG_IP,ip+5)
story.u.hook_add(UC_HOOK_CODE,control)
cases=[]
for visit in (1,2,3):
 for gold in (199,200,201):
  for choice,status in [(0,0),(1,0),(2,1),(2,2),(2,3),(2,4)]:
   offered=combat=False
   for off,v in [(0x8a2b,visit-1),(0x8acd,0),(0x8aa7,0),(0x996b,1),(0x9c93,0)]:story.set(off,v)
   move.set(0x4b1a,96)
   wallet.set(0x7d59,gold);wallet.set(0x7d5b,0)
   story.call(0x778)
   cases.append([[gold,choice,status],{'offered':offered,'combat':combat,'gold':wallet.get(0x7d59)+65536*wallet.get(0x7d5b),'column':move.get(0x4b1a),'cleared':bool(story.get(0x8aa7)),'pass':bool(story.get(0x8acd)),'route':story.u.reg_read(UC_X86_REG_AX)}])
script="""
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'))
for(const [args,expected] of rows)require('node:assert/strict').deepEqual(require('./rng/adventure-motion.cjs').ruinsResult(...args),expected)
console.log(rows.length+' event 34 dispatch cases matched')
"""
subprocess.run(['node','-e',script],cwd=root,input=json.dumps(cases),text=True,check=True)
rounds=native.Oracle(75)
def duel(vm,a,size,_):
 ip=a-native.CODE
 if ip in (0x19e6,0x19ea,0x1a0c,0x1a10):
  if ip in (0x19e6,0x1a0c):actions.append(ip)
  vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+2)
  vm.reg_write(UC_X86_REG_IP,ip+3)
 elif size==5 and vm.mem_read(a,1)[0]==0x9a:vm.reg_write(UC_X86_REG_IP,ip+5)
rounds.u.hook_add(UC_HOOK_CODE,duel)
for kind,count,result in [(20,20,4),(7,60,3)]:
 actions=[]
 rounds.set(0x9cb3,kind);rounds.set(0x9ca7,0);rounds.set(0x9c93,0)
 try:rounds.call(0x19de)
 except AssertionError:
  assert kind==7 and len(actions)>60 and not rounds.stopped
  rounds.u.emu_start(native.CODE+rounds.u.reg_read(UC_X86_REG_IP),native.CODE+native.RET+1,count=3000)
  assert rounds.stopped
 assert rounds.get(0x9c93)==result and rounds.get(0x9ca7)==count and actions==[0x19e6,0x1a0c]*count
print('75:19DE round limits passed (actions stubbed)')

# Region exits and north links. Retain the coordinate operations, omit UI.
regional=[]
for seg,start,hold,done,rects in [
 (48,0x151,0x4a3,0x788,[(96,8),(60,2)]),
 (49,0x156,0x559,0x846,[(64,76),(100,78)])]:
 gate=native.Oracle(seg)
 targets={i-1:(m,k) for i,t,f,m,k in reloc(seg)}
 def dispatch(vm,a,size,_):
  ip=a-native.CODE
  if ip in (hold,done,0x111,0x10c):
   return gate.stop(vm,a,size,None)
  if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
  args=unpack('<5H',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),10))
  target=targets[ip]
  if target==(22,0x1e):gate.set(0x789d,choice)
  if target==(31,0x2ace):
   move.call(0x2ace)
   for field in (0x7861,0x7863):gate.set(field,move.get(field))
  if target==(31,0x29a6):move.set(0x4b10,args[0])
  if target==(31,0x29d9):move.set(0x4b20,args[0])
  if target==(31,0x2a26):move.call(target[1],*args)
  if target==(31,0x28a4):move.call(target[1],*args[:4],0) # omit optional draw
  vm.reg_write(UC_X86_REG_IP,ip+5)
 gate.u.hook_add(UC_HOOK_CODE,dispatch)
 def approach(area,x,y):
  for field,value in [(0x9f27,x),(0x9f29,y),(0x8b6d,0)]:gate.set(field,value)
  move.set(0x4b10,area)
  move.call(0x28a4,x-12,max(0,y-23),12,min(21,y-2),0)
  gate.call(start)
  return gate.u.reg_read(UC_X86_REG_IP)
 for index,(left,y) in enumerate(rects):
  for x in range(left,left+4):
   for choice in (0,1):
    assert approach(seg-45,x,y)==(hold if choice else done)
    if not choice:
     assert gate.get(0x8b6d)==int(index==0)
    else:
     regional.append([seg-45,x,y,move.get(0x4b1c)+move.get(0x4b18)+2-y,move.get(0x4b20)])
for flag in (0,1):
 for heading in (0,1):
  gate.set(0x8ad7,flag)
  gate.set(0x9f2b,heading)
  gate.set(0x9f31,1 if heading else 65535)
  assert approach(5,16,33)==0x111
  assert move.get(0x4b1c)==21+3*flag
  assert all(not gate.get(i) for i in (0x9f33,0x9f37,0x9f39))
print('North second map 16,33 clear and blocked approaches matched')
links=[]
for area,y,last in [(4,2,131),(5,95,130)]:
 for x in [14,32,*range(128,last+1)]:
  assert approach(area,x,y)==0x111
  links.append([area,x,y,[move.get(i) for i in (0x4b10,0x4b16,0x4b18,0x4b1a,0x4b1c,0x4b20)]])
for area,y in [(5,2),(6,103)]:
 assert approach(area,16,y)==0x111
 links.append([area,16,y,[move.get(i) for i in (0x4b10,0x4b16,0x4b18,0x4b1a,0x4b1c,0x4b20)]])
script="""
const [exits,links]=JSON.parse(require('fs').readFileSync(0,'utf8'))
const a=require('node:assert/strict'),e=require('./rng/adventure-motion.cjs')
for(const [area,x,y,dy,facing] of exits)a.deepEqual(e.regionalExit(area,x,y),{dy,facing})
for(const [area,x,y,expected] of links){
 const v=e.northLink(area,x,y)
 a.deepEqual([v.area,v.cameraX,v.cameraY,v.column,v.row,v.facing],expected)
}
console.log(exits.length*2+' exit choices and '+links.length+' north transitions passed')
"""
subprocess.run(['node','-e',script],cwd=root,input=json.dumps([regional,links]),text=True,check=True)

gate.u.hook_add(UC_HOOK_CODE,stop_at,gate,begin=native.CODE+0x1983,end=native.CODE+0x1983)
gate.u.hook_add(UC_HOOK_CODE,stop_at,gate,begin=native.CODE+0x8ce,end=native.CODE+0x8ce)
for flag in (0,1):
 for x,y,field in [(16,94,0x8a55),(16,69,0x8ad1),(17,23,0x8acf)]:
  gate.set(field,flag)
  gate.set(0x9f31,65535);gate.set(0x9f2b,0)
  assert approach(6,x,y)=={94:[0x111,0x1983],69:[0x8ce,0x111],23:[0x8ce,0x111]}[y][flag]
  if not flag and y!=94:assert gate.u.reg_read(UC_X86_REG_AX)==(0xaa if y==69 else 0xab)
  if y==23:assert move.get(0x4b1c)==(23 if flag else 33)
gate.set(0x8acf,0)
for x in (17,18):
 assert approach(6,x,33)==0x111 and move.get(0x4b1c)==21
gate.set(0x8acf,1)
assert approach(6,17,33)==0x8ce
assert gate.u.reg_read(UC_X86_REG_AX)==0xac and gate.get(0x9f39)==55
def route(vm,a,size,_):
 if size==5 and vm.mem_read(a,1)[0]==0x9a:main.stop(vm,a,size,None)
main.u.hook_add(UC_HOOK_CODE,route)
for code in (0xaa,0xab,0x97):
 main.u.reg_write(UC_X86_REG_SI,code)
 main.call(0x2a3)
 assert main.u.reg_read(UC_X86_REG_IP)=={0xaa:0x6bf,0xab:0x6c7,0x97:0x6b6}[code]
 if code==0x97:assert unpack('<H',main.u.mem_read(native.STACK+main.u.reg_read(UC_X86_REG_SP),2))[0]==7
def skip_media(vm,a,size,oracle):
 ip=a-native.CODE
 if size==5 and vm.mem_read(a,1)[0]==0x9a:
  if oracle is duel51 and ip==0xb9c:
   args=unpack('<5H',vm.mem_read(native.STACK+vm.reg_read(UC_X86_REG_SP),10))
   move.call(0x28a4,*args[:4],0)
  vm.reg_write(UC_X86_REG_IP,ip+5)
duel51=native.Oracle(51)
duel51.u.hook_add(UC_HOOK_CODE,skip_media,duel51)
for end in (0xc13,0x116f):
 duel51.u.hook_add(UC_HOOK_CODE,stop_at,duel51,begin=native.CODE+end,end=native.CODE+end)
duel51.call(0x3fed,7)
assert [duel51.get(i) for i in (0x9cb3,0x9c91,0x9cdb)]==[7,0,780]
for choice,status in [(2,0),(1,0),(0,0),(0,1),(0,2),(0,3),(0,4)]:
 duel51.set(0x789d,choice);duel51.set(0x9c93,status);duel51.set(0x8ad1,0)
 move.call(0x28a4,3,40,13,15,0)
 duel51.call(0x979 if status else 0x538)
 if not status and choice!=2:
  assert duel51.u.reg_read(UC_X86_REG_IP)==0x116f
  continue
 assert duel51.u.reg_read(UC_X86_REG_IP)==0xc13
 assert duel51.u.reg_read(UC_X86_REG_AX)==(0xad if status==2 else 0x59)
 assert duel51.get(0x8ad1)==int(status in (1,4))
 if status in (0,3):
  assert [move.get(i) for i in (0x4b16,0x4b18,0x4b1a,0x4b1c)]==[3,0,13,0]
print('Guardian menu, retreat and four controlled post-battle outcomes passed')
reward=native.Oracle(81)
reward.u.hook_add(UC_HOOK_CODE,skip_media,reward)
for planet in range(10):
 reward.set(0x7da5,planet);reward.set(0x8acf,0)
 for off in range(0x7d23,0x7d37,2):reward.set(off,10)
 assert reward.call(0)==0x59 and reward.get(0x8acf)==1
 field=[0x7d29,0x7d33,0x7d2d,0x7d27,0x7d2f,0x7d2b,0x7d29,0x7d33,0x7d27,0x7d33][planet]
 assert all(reward.get(off)==(110 if off==field else 10) for off in range(0x7d23,0x7d37,2))
# Simulate the next departure separately. Do not infer a win from a flag.
depart15=native.Oracle(15)
depart15.u.hook_add(UC_HOOK_CODE,stop_at,depart15,begin=native.CODE+0x2e7,end=native.CODE+0x2e7)
for done in (0,1):
 depart15.set(0x8acf,done);depart15.set(0x8ad7,0)
 depart15.call(0x2da)
 assert depart15.get(0x8ad7)==done
print('Ten controlled guardian planet bonuses and two next-departure branches passed')


# Event 55 after the blessing routes AC to its own scene, not the initial bonus.
main.u.reg_write(UC_X86_REG_SI,0xac)
main.call(0x2a3)
assert main.u.reg_read(UC_X86_REG_IP)==0x6cf
scene=native.Oracle(81)
def stairs_hook(vm,a,size,_):
 ip=a-native.CODE
 if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
 sp=vm.reg_read(UC_X86_REG_SP)
 if ip==0x17c6:
  args=unpack('<5H',vm.mem_read(native.STACK+sp,10))
  move.call(0x28a4,*args[:4],0)
 if ip==0x17d0:
  move.set(0x4b20,unpack('<H',vm.mem_read(native.STACK+sp,2))[0])
 # Two Win16 drawing imports pop their own arguments.
 if ip in (0x1887,0x1899):vm.reg_write(UC_X86_REG_SP,sp+(12 if ip==0x1887 else 8))
 vm.reg_write(UC_X86_REG_IP,ip+5)
scene.u.hook_add(UC_HOOK_CODE,stairs_hook)
scene.set(0x8a55,0)
scene.set(0x7e85,49)
try:scene.call(0x16fb)
except AssertionError:
 for _ in range(4):
  if scene.stopped:break
  scene.u.emu_start(native.CODE+scene.u.reg_read(UC_X86_REG_IP),native.CODE+native.RET+1,count=3000)
assert scene.stopped
assert scene.u.reg_read(UC_X86_REG_AX)==0x59
assert scene.get(0x8a55)==1 and scene.get(0x7e85)==49
assert [move.get(i) for i in (0x4b16,0x4b18,0x4b1a,0x4b1c,0x4b20)]==[3,54,13,12,0]
print('Northern stair scene resumes at 16,66, increments the scene counter and returns 59')


# Run original writes on two distinct sentinel layers for all flag pairs.
from struct import pack
patcher=native.Oracle(31)
patcher.set(0x4b12,40)
patcher.u.mem_write(native.DATA+0x4b30,pack('<HH',0,0x5000))
patcher.u.mem_write(native.DATA+0x4b34,pack('<HH',0,0x6000))
def patch_hook(vm,a,size,_):
 vm.reg_write(UC_X86_REG_SP,vm.reg_read(UC_X86_REG_SP)+8)
 vm.reg_write(UC_X86_REG_IP,0x2bc6)
patcher.u.hook_add(UC_HOOK_CODE,patch_hook,begin=native.CODE+0x2bc1,end=native.CODE+0x2bc1)
patches=[]
for mask in (0,1,2,3):
 for addr,v in [(0x50000,7),(0x60000,123)]:
  patcher.u.mem_write(addr,pack('<H',v)*4160)
 for bit,kind in [(1,3),(2,4)]:
  if mask&bit:
   try:patcher.call(0x2ba3,kind)
   except AssertionError:patcher.u.emu_start(native.CODE+patcher.u.reg_read(UC_X86_REG_IP),native.CODE+native.RET+1,count=8000)
   assert patcher.stopped
 layers=[list(unpack('<4160H',patcher.u.mem_read(a,8320))) for a in (0x50000,0x60000)]
 patches.append([mask,*layers])
replay="""const a=require('node:assert/strict'),m=require('./rng/adventure-map.cjs')
for(const [mask,attr,chip] of JSON.parse(require('fs').readFileSync(0,'utf8'))){
 const map={region:'RPGN3',width:40,height:104,attributes:new Uint16Array(4160).fill(7),tiles:new Uint16Array(4160).fill(123),masks:new Uint16Array(4160).fill(12)}
 const out=m.northTerrain(map,{northStairsSeen:mask&1,northBridgeGone:mask&2})
 a.deepEqual([...out.attributes],attr)
 a.deepEqual([...out.tiles],chip)
 a.equal(out.masks,map.masks)
 a.ok(map.tiles.every(x=>x===123)&&map.attributes.every(x=>x===7))
}
console.log('Original northern stair and bridge terrain: all 4160 cells in each layer matched')
"""
subprocess.run(['node','-e',replay],cwd=root,input=json.dumps(patches),text=True,check=True)

bridge=native.Oracle(49)
def bridge_hook(vm,a,size,_):
 if size!=5 or vm.mem_read(a,1)[0]!=0x9a:return
 ip=a-native.CODE
 sp=vm.reg_read(UC_X86_REG_SP)
 if ip==0x1993:
  args=unpack('<5H',vm.mem_read(native.STACK+sp,10))
  move.call(0x2a26,*args)
 if ip==0x19fc:
  assert unpack('<H',vm.mem_read(native.STACK+sp,2))[0]==4
 vm.reg_write(UC_X86_REG_IP,ip+5)
bridge.u.hook_add(UC_HOOK_CODE,bridge_hook)
move.call(0x28a4,3,70,13,22,0)
bridge.set(0x8ad3,0)
try:bridge.call(0x1983)
except AssertionError:bridge.u.emu_start(native.CODE+bridge.u.reg_read(UC_X86_REG_IP),native.CODE+native.RET+1,count=8000)
assert bridge.stopped
assert move.get(0x4b18)==71
assert bridge.get(0x8ad3)==1 and bridge.get(0x9f33)==1
print('Original bridge scene shifts the camera +1, closes the passage and sets 8AD3')
