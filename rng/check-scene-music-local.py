"""Read-only Golden NE music call/control-flow audit. No audio playback or exports."""
from pathlib import Path
from struct import unpack
import os,sys,importlib
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

def body(seg,start,count):
 off=n.seg[seg][0]+start
 return n.b[off:off+count]
def refs(seg):
 return {i-1:(mod,entry) for i,t,flags,mod,entry in n.reloc(seg) if t==3 and flags==0}
def starts(seg,at,track):
 assert refs(seg).get(at)==(12,0x1cca),(seg,hex(at))
 assert body(seg,at-2,3)==bytes((0x6a,track,0x9a)),(seg,hex(at),track)
def target(seg,at,entry):
 assert refs(seg).get(at)==(12,entry),(seg,hex(at),hex(entry))
def slice(seg,begin,end,values):
 q=n.Oracle(seg); calls=[]; links=refs(seg)
 for addr,value in values.items():q.set(addr,value)
 def hook(u,a,z,_):
  ip=a-n.CODE
  if ip in end:return q.stop(u,a,z,None)
  if z==5 and u.mem_read(a,1)[0]==0x9a and links.get(ip,(-1,))[0]!=seg:
   if links.get(ip)==(12,0x1cca):
    sp=u.reg_read(UC_X86_REG_SP)
    calls.append(unpack('<H',u.mem_read(n.STACK+sp,2))[0])
   u.reg_write(UC_X86_REG_IP,ip+5)
 q.u.hook_add(UC_HOOK_CODE,hook)
 q.call(begin)
 return calls

for seg,at,track in [
 (8,0x7ea,10),(14,0x8dc,14),(15,0x386,14),(15,0x732,13),(15,0x78b,12),
 (24,0x2cf,26),(27,0x564,6),(27,0x6bf,22),
 (50,0x265,16),(50,0xf50,17),(50,0x407,14),(50,0x4de,14),
 (51,0x36f,15),(51,0x1177,17),(51,0x920,14),(51,0x9be,14),
 (63,0xbf,28),(67,0x8ee,28),(71,0x297,29),(71,0x665,17),(71,0x819,14),
 (74,0x858,29),(74,0x1244,17),(75,0x812,29),(75,0x11a7,17),(79,0x53c,29),(79,0xa18,17),
 (83,0x3475,10),(83,0x3544,11),(83,0x3679,10),
 (86,0x18f1,30),(87,0x5d,30),(87,0x467,30),(88,0x121,31),
 (113,0xb15,2),(118,0xa3,20),(119,0xbb9,27),(120,0x2b1,23),
 (120,0x67c,29),(120,0xa91,23)
]:starts(seg,at,track)
for seg,at,entry in [(63,0x84,0x1dbd),(63,0x51,0x50),(14,0x1782,0x1dbd),(14,0x178c,0x50),(15,0x1d0,0x1dbd),
 (86,0x18ea,0x1dbd),(87,0x56,0x1dbd),(87,0x460,0x1dbd),(88,0x282,0x1dbd),
 (120,0x298,0x1dbd),(120,0x343,0x1dbd),(120,0x39e,0x50)]:
 target(seg,at,entry)
# 0/1 in scheduler: classes/work before rest/expedition are delegated elsewhere.
for kind,result in [(0,[13]),(1,[12]),(2,[]),(3,[])]:
 assert slice(15,0x729,{0x73d,0x796,0x7f3},{0x9969:kind})==result
# The branch distinguishes mountains from coast, not season or weekday.
for destination,track in [(0,19),(1,18),(2,18),(0xffff,18)]:
 assert slice(119,0x2ef,{0x308},{0x789d:destination})==[track]
for rest in range(5):
 assert slice(118,0x9d,{0xa9},{0x996b:rest})==[20]
# The original assessor starts G30, then returns event 0x5D for ordinary career.
for seg,at in [(86,0x1905),(87,0x71)]:
 assert body(seg,at,3)==bytes([0xb8,0x5d,0])
main=n.seg[5][0]
ptr=n.w(main+0xa2a+2*0x5d)
assert refs(5).get(ptr)==(113,0x16c6),(hex(ptr),refs(5).get(ptr))
print('Exact music call sites, stop/restore and ending handoff, 4 job/course and 4 destination branches + 5 rest branches matched.')
