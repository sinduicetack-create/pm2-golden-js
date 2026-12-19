"""Optional local-only check of synthetic ending inputs against the existing offline oracle."""
import sys
sys.dont_write_bytecode = True
import importlib, os
from pathlib import Path
study = Path(__file__).resolve().parents[2] / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
oracle = importlib.import_module('calendar-oracle')
for defense in [0,1,2,3,5,10]:
    v=oracle.Oracle(86)
    words=[842,837,17,0,10,326,20,0,13,2,17+defense,28,41,69,15,2,defense,15,8,5,20,10,11,19,22,28]
    for i,x in enumerate(words):
        v.set(0x7d23+2*i,x)
    for i in range(0x8939,0x894d,2):
        v.set(i,0)
    for i in [0x8a67,0x8a63,0x8a65,0x8b3d,0x8b3f,0x9c61,0x9c63,0x9c65,0x9c67,0x9c69,0x9c39]:
        v.set(i,0)
    for i in (0x135,0x113f,0x174,0x223):
        v.call(i)
    got=[v.get(i) for i in (0x9c2f,0x9c31,0x9c33,0x9c35,0x9c39)]
    assert got == ([1,5,7,63,0] if defense<=2 else [1,5,3,38,0])
    print(defense,got)
