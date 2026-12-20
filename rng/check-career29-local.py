"""Original lumber eligibility, signed stamina/strength sum, and occupation score."""
from itertools import product
from pathlib import Path
import importlib, os, sys

study = Path(__file__).resolve().parents[2] / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study)); os.chdir(study)
c = importlib.import_module('calendar-oracle')
v = c.Oracle(86)
n = 0
for xp, fitness in product([9,10,11],[149,150,303,399,400,441,32767,32768]):
    for addr in range(0x9c2f,0x9c6b,2):
        v.set(addr,0)
    for i,value in enumerate([25,28,41,69,23,2,0,15,8,5,20,10,11,19,22,28]):
        v.set(0x7d37+2*i,value)
    for addr,value in {0x7d23:52,0x7d25:fitness-52,0x7d2d:100,0x7d2f:50,0x7d31:0,0x8a65:0,0x8955:2,0x895b:xp}.items():
        v.set(addr,value)
    for at in (0x135,0x113f,0x174,0x223,0xd57,0x13ef):
        v.call(at)
    signed = fitness if fitness<32768 else fitness-65536
    expected = 3 if xp<10 or signed<150 else 2 if signed<400 else 1
    assert [v.get(x) for x in (0x9c33,0x9c35,0x9c37)] == [3,29 if xp>=10 else 38,expected]
    if xp>=10:assert v.get(0x9c4f)==50
    n += 1
code62 = c.seg[62][0]
record = c.w(code62+0xc02+2*(29-1))
name = c.w(code62+record+8)
assert c.b[code62+name:].split(b'\0')[0].decode('cp950') == '和樹木為伍的'
print(f'{n} original occupation 29 boundary cases and original title verified.')
