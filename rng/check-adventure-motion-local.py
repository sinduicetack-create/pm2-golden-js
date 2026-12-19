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
