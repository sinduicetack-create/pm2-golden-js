"""Compare the original departure, time-start-free camera updates, and JS in RAM."""
import importlib
import json
import os
from pathlib import Path
from struct import unpack
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
study = root.parent / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study))
os.chdir(study)
native = importlib.import_module('calendar-oracle')
from ne import b, seg
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP

areas = [('RPGE',200,100),('RPGW',200,100),('RPGS',160,160),('RPGN1',160,80)]
cases = []
segment, _, _ = seg[15]
external = {i-1:(m,n) for i,t,f,m,n in reloc(15) if i and b[segment+i-1] == 0x9a}
for selector, (region, width, height) in enumerate(areas):
    oracle = native.Oracle(15)
    oracle.set(0x996b, selector)
    origin, facing = [], []
    def watch_start(vm, address, length, _):
        ip = address - native.CODE
        if ip == 0x32b:
            oracle.stop(vm, address, length, None)
            return
        target = external.get(ip)
        if target in [(31, 0), (31, 0x29d9)]:
            words = 5 if target == (31, 0) else 1
            data = unpack('<'+'H'*words, vm.mem_read(native.STACK + vm.reg_read(UC_X86_REG_SP), 2*words))
            (origin if words == 5 else facing).extend(data)
        if target == (13, 0xdb2):
            oracle.set(0x7c93, 1)
        if target:
            vm.reg_write(UC_X86_REG_IP, ip+5)
    oracle.u.hook_add(UC_HOOK_CODE, watch_start)
    oracle.call(0x1f4)
    assert len(origin) == 5 and len(facing) == 1
    cases.append(['start', region, [*origin,*facing]])
    camera = native.Oracle(31)
    def skip_blit(vm, address, length, _):
        if address == native.CODE + 0x19b8:
            vm.reg_write(UC_X86_REG_IP, 0x19bb)
            vm.reg_write(UC_X86_REG_SP, vm.reg_read(UC_X86_REG_SP)+2)
    camera.u.hook_add(UC_HOOK_CODE, skip_blit)
    camera.set(0x4b12, width)
    camera.set(0x4b14, height)
    addresses = [0x4b16,0x4b18,0x4b1a,0x4b1c]
    for x in (0,1,width-28):
        for y in (0,1,height-24):
            for col,row in [(4,4),(22,17),(13,9)]:
                for name,dx,dy in [('north',0,-1),('south',0,1),('west',-1,0),('east',1,0)]:
                    for address,value in zip(addresses,[x,y,col,row]):
                        camera.set(address,value)
                    camera.call(0x1928,dx&65535,dy&65535)
                    cases.append([name,region,[x,y,col,row],[camera.get(address) for address in addresses]])

node = '''
const assert=require("node:assert/strict"), fs=require("node:fs")
const {beginExpedition,shiftExpeditionCamera}=require("./rng/adventure-motion.cjs")
const fields=s=>[s.area,s.cameraX,s.cameraY,s.column,s.row,s.facing]
let n=0
for(const [mode,region,before,expected] of JSON.parse(fs.readFileSync(0,"utf8"))){
 if(mode==="start")assert.deepEqual(fields(beginExpedition(region)),before)
 else{
  const [cameraX,cameraY,column,row]=before
  assert.deepEqual(fields(shiftExpeditionCamera({region,cameraX,cameraY,column,row},mode)).slice(1,5),expected)
 }
 n++
}
console.log(n+" original departures and camera moves matched.")
'''
subprocess.run(['node','-e',node],cwd=root,input=json.dumps(cases),text=True,check=True)


# Stop when the untouched original dispatcher accepts a position or reaches the blocked path.
from random import Random
from struct import pack
from unicorn.x86_const import UC_X86_REG_BP

walker = native.Oracle(31)
walker.set(0x4b12, 200)
walker.set(0x4b14, 100)
walker.set(0x4b30, 0)
walker.set(0x4b32, 0x5000)
picked = []
def watch_move(vm, address, length, _):
    ip = address - native.CODE
    if ip == 0x1928:
        ret,cs,dx,dy = unpack('<HHhh', vm.mem_read(native.STACK + vm.reg_read(UC_X86_REG_SP), 8))
        code = (7 if ret in (0x10f5,0x1272,0x13e4,0x1560,0x16d7)
                else 4 if ret == 0x178b else 5 if ret == 0x17ca else None)
        picked.append([dx,dy,code])
        walker.stop(vm,address,length,None)
    elif ip == 0x1844:
        picked.append([0,0,7 if 7 in patches[5:7] else None])
        walker.stop(vm,address,length,None)
walker.u.hook_add(UC_HOOK_CODE,watch_move)
r = Random(913)
terrain_cases = []
for dir, name in enumerate(('north','south','west','east')):
    for horizontal in (2,3):
        for vertical in (0,1):
            for _ in range(60):
                walker.u.reg_write(UC_X86_REG_BP,0xefc0)
                for address,value in ((0x4b16,10),(0x4b18,10),(0x4b1a,8),(0x4b1c,8),(0x4b1e,dir),(0x4b40,horizontal),(0x4b42,vertical)):
                    walker.set(address,value)
                patches = r.choices([0,0,0,1,2,3,4,5,6,7],k=12)
                for y in range(3):
                    walker.u.mem_write(0x50000+2*((19+y)*200+17),pack('<4H',*patches[y*4:y*4+4]))
                picked.clear()
                walker.call(0x1048)
                assert len(picked)==1
                terrain_cases.append([name,horizontal,vertical,patches,picked[0]])

node_test = '''
const assert=require("node:assert/strict"), fs=require("node:fs")
const {expeditionTerrainStep:step}=require("./rng/adventure-motion.cjs")
const attr=new Uint16Array(20000)
const tests=JSON.parse(fs.readFileSync(0,"utf8"))
for(const [direction,lastHorizontal,lastVertical,patch,expected] of tests){
 for(let y=0;y<3;y++)attr.set(patch.slice(4*y,4*y+4),(19+y)*200+17)
 const {dx,dy,code}=step({region:"RPGE",cameraX:10,cameraY:10,column:8,row:8,lastHorizontal,lastVertical},direction,attr)
 assert.deepEqual([dx,dy,code],expected,JSON.stringify([direction,lastHorizontal,lastVertical,patch]))
}
console.log(tests.length+" original collision decisions matched.")
'''
subprocess.run(['node','-e',node_test],cwd=root,input=json.dumps(terrain_cases),text=True,check=True)

# Inspect the actual duration initialization and elapsed-time instruction paths.
from unicorn.x86_const import UC_X86_REG_AX, UC_X86_REG_BX, UC_X86_REG_CX, UC_X86_REG_DX
timings = []
start_clock = native.Oracle(15)
clock_input = []
def read_lights(vm,address,length,_):
    ip=address-native.CODE
    if ip in (0x33f,0x35a):
        a=vm.reg_read(UC_X86_REG_AX)|(vm.reg_read(UC_X86_REG_DX)<<16)
        v=vm.reg_read(UC_X86_REG_BX)|(vm.reg_read(UC_X86_REG_CX)<<16)
        res=(a*v)&0xffffffff
        vm.reg_write(UC_X86_REG_AX,res&65535)
        vm.reg_write(UC_X86_REG_DX,res>>16)
        vm.reg_write(UC_X86_REG_IP,ip+5)
    if ip==0x361:
        sp=vm.reg_read(UC_X86_REG_SP)
        clock_input.extend(unpack('<II',vm.mem_read(native.STACK+sp,8)))
        start_clock.stop(vm,address,length,None)
start_clock.u.hook_add(UC_HOOK_CODE,read_lights)
for month in range(1,13):
    clock_input.clear()
    start_clock.set(0x7ceb,month)
    start_clock.call(0x32b)
    timings.append(['month',month,clock_input[:]])

countdown=native.Oracle(31)
captured=[]
now=0
random_draw=1
def time_watch(vm,address,length,_):
    ip=address-native.CODE
    if ip==0xfea:
        vm.reg_write(UC_X86_REG_AX,now&65535)
        vm.reg_write(UC_X86_REG_DX,now>>16)
        vm.reg_write(UC_X86_REG_IP,ip+5)
    elif ip==0x398b:
        countdown.set(0x7861,random_draw)
        vm.reg_write(UC_X86_REG_IP,ip+5)
    elif ip in (0x102f,0xcbe,0xd03,0xd3d):
        captured.append(ip)
        countdown.stop(vm,address,length,None)
countdown.u.hook_add(UC_HOOK_CODE,time_watch)
def set32(addr,value):
    countdown.u.mem_write(native.DATA+addr,pack('<i',value))
def get32(addr):
    return unpack('<i',countdown.u.mem_read(native.DATA+addr,4))[0]
for random_draw in [1,2,431,1080]:
    countdown.call(0x3982)
    timings.append(['seed',random_draw,get32(0x4b0a)])
for elapsed in [0,1,7,8,9,70,65537]:
    for light,encounter in [(0,0),(7,20),(400,65540),(9,7),(1000,1)]:
        now=1000+elapsed
        countdown.u.reg_write(UC_X86_REG_BP,0xefc0)
        countdown.u.mem_write(native.STACK+0xefc0-6,pack('<I',1000))
        set32(0x4b2c,light);set32(0x4b0a,encounter)
        countdown.call(0xfea)
        assert captured.pop()==0x102f
        timings.append(['debit',elapsed,light,encounter,get32(0x4b2c),get32(0x4b0a)])
        countdown.call(0xcae)
        timings.append(['signal',get32(0x4b2c),get32(0x4b0a),{0xcbe:'light-ended',0xd03:'encounter-timer',0xd3d:None}[captured.pop()]])

js_clock = '''
const assert=require("node:assert/strict"),fs=require("node:fs")
const {expeditionLightTicks:L,expeditionEncounterTicks:E,debitExpeditionTicks:D,expeditionClockSignal:S}=require("./rng/adventure-clock.cjs")
const tests=JSON.parse(fs.readFileSync(0,"utf8"))
for(const [kind,...v] of tests){
 if(kind==="month"){const {day,night}=L(v[0]);assert.deepEqual([day,night],v[1])}
 if(kind==="seed")assert.equal(E(v[0]),v[1])
 if(kind==="debit")assert.deepEqual(D({light:v[1],encounter:v[2]},v[0]),{light:v[3],encounter:v[4]})
 if(kind==="signal")assert.equal(S({light:v[0],encounter:v[1]}),v[2])
}
console.log(tests.length+" original expedition clock decisions matched.")
'''
subprocess.run(['node','-e',js_clock],cwd=root,input=json.dumps(timings),text=True,check=True)
