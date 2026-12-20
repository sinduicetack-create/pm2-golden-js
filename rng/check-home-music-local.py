# Read-only original home scene music dispatcher; hooks only the player call.
from pathlib import Path
import sys,os,importlib
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from ne import b,seg
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_SP,UC_X86_REG_IP
base,size,_=seg[12]
links={i-1:(t,f,m,n) for i,t,f,m,n in reloc(12) if b[base+i-1]==0x9a}
assert b[base+0x1cc0:base+0x1cc9]==b'G%02d.wav'
for special in (0,1):
 for season in (0,1,2,3,4,5):
  v=a.Oracle(12); found=[]
  def hook(u,address,size,_):
   ip=address-a.CODE
   link=links.get(ip)
   if link is None:return
   if link==(3,0,12,0x1cca):
    sp=u.reg_read(UC_X86_REG_SP)
    found.append(unpack('<H',u.mem_read(a.STACK+sp,2))[0])
   u.reg_write(UC_X86_REG_IP,ip+5)
  v.u.hook_add(UC_HOOK_CODE,hook)
  v.set(0x7cf5,season);v.set(0x7de3,special)
  v.call(0x50)
  assert found==([8] if special else [season+3] if 1<=season<=4 else []),(season,special,found)
  print(season,special,found)

# Home menu city choice sets G10, returns state 0x34, and MAIN.C sends
# that state to the street menu. Street menu table slot 4 is the church.
def music_call(segment,site,track):
 base,size,_=seg[segment]
 assert b[base+site-2:base+site+1]==bytes([0x6a,track,0x9a])
 assert (site+1,3,0,12,0x1cca) in reloc(segment)
music_call(8,0x7ea,10)
menu,_,_=seg[8]
main,_,_=seg[5]
street,_,_=seg[83]
assert b[menu+0x7fb:menu+0x7fe]==bytes.fromhex('b8 34 00')
assert unpack('<H',b[main+0xa2a+0x34*2:main+0xa2c+0x34*2])[0]==0x2fd
assert (0x2fe,3,0,83,0x38d) in reloc(5)
assert unpack('<H',b[street+0xbf7:street+0xbf9])[0]==0xb97
assert b[street+0xb97:street+0xb9c]==bytes.fromhex('90 0e e8 98 29')
music_call(83,0x3544,11)
music_call(83,0x3679,10)
assert (0x5bc,3,0,12,0x50) in reloc(83)
print('Street/Church calls: G10 -> G11 -> G10 -> seasonal Home')
# Street slot 5 calls the hospital in the same segment. Neither the
# quote nor the treatment branches issue a music switch or stop.
assert unpack('<H',b[street+0xbf9:street+0xbfb])[0]==0xb9e
assert b[street+0xb9e:street+0xba5]==bytes.fromhex('90 0e e8 65 2c eb 30')
assert not any(0x3808<=i-1<=0x3a29 and (t,f,m)==(3,0,12) and n in (0x50,0x1cca,0x1dbd)
               for i,t,f,m,n in reloc(83))
print('Hospital quote and treatment retain the Street G10 track.')

assert b[base+0x76e:base+0x77b]==bytes.fromhex('83 3e bd 7d 5a 7c 06 c7 06 e3 7d 01 00')
print('Home G08 override is the original prepared physical burden >= 90')

music_call(27,0x564,6)
music_call(27,0x6bf,22)
music_call(120,0x2b1,23)
assert (0x454,3,0,114,0x1a) in reloc(27)
assert (0x344,3,0,12,0x1dbd) in reloc(120)
assert (0x39f,3,0,12,0x50) in reloc(120)
print('Harvest lobby G06, main arena G22, round G23, results stop and home restore checked')

festival,_,_=seg[27]
assert b[festival+0x523:festival+0x526]==bytes.fromhex('68 65 01')
assert b[festival+0x69a:festival+0x69d]==bytes.fromhex('68 64 01')
assert b[festival+0x6a5:festival+0x6a8]==bytes.fromhex('68 61 01')
print('Lobby illustration 0x165 and arena art/mask 0x161/0x164 confirmed')
