"""Original church career eligibility, signed devotion thresholds, and score."""
from pathlib import Path
import importlib,itertools,os,sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
v=c.Oracle(86)
n=0
for experience,devotion in itertools.product([9,10,11],[149,150,499,500,637,32767,32768]):
    for addr in range(0x9c2f,0x9c6b,2):
        v.set(addr,0)
    for i,num in enumerate([25,28,41,69,23,2,0,15,8,5,20,10,11,19,22,28]):
        v.set(0x7d37+2*i,num)
    for addr,num in {0x7d23:25,0x7d2d:100,0x7d2f:devotion-100,0x7d31:0,0x8a65:0,0x8957:experience}.items():
        v.set(addr,num)
    for routine in (0x135,0x113f,0x174,0x223,0xd57,0x13ef):
        v.call(routine)
    signed=devotion if devotion<32768 else devotion-65536
    group,code,variant,score=[v.get(addr) for addr in (0x9c33,0x9c35,0x9c37,0x9c4f)]
    assert (group,code,variant)==(3,27 if experience>=10 else 38,
        (1 if signed>=500 else 2 if signed>=150 else 3) if experience>=10 else 3)
    if experience>=10:assert score==50
    n+=1
code62=c.seg[62][0]
job_pointer=c.w(code62+0xc02+2*(27-1))
name_pointer=c.w(code62+job_pointer+8)
data=c.b[code62+name_pointer:]
assert data.split(bytes(1))[0].decode('cp950')=='教會中的工作'
print(f'{n} original Church occupation thresholds and original ending title verified.')

n=0
for experience,stamina in itertools.product([9,10,11],[25,99,100,299,300,301]):
    for addr in range(0x9c2f,0x9c6b,2):
        v.set(addr,0)
    for addr,num in {0x7d23:stamina,0x7d2d:329,0x7d2f:20,0x7d31:0,0x8a65:0,0x8951:experience,0x8957:0}.items():
        v.set(addr,num)
    for routine in (0x135,0x113f,0x174,0x223,0xd57,0x13ef):
        v.call(routine)
    assert v.get(0x9c35)==(24 if experience>=10 else 38)
    assert v.get(0x9c37)==((1 if stamina>=300 else 2 if stamina>=100 else 3) if experience>=10 else 3)
    if experience>=10:assert v.get(0x9c4f)==50
    n+=1
job_pointer=c.w(code62+0xc02+2*(24-1))
name_pointer=c.w(code62+job_pointer+8)
assert c.b[code62+name_pointer:].split(bytes(1))[0].decode('cp950')=='保姆'
print(f'{n} original Nursery occupation threshold cases and title verified.')
