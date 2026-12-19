# Original occupation check for the currently supported group-7 path.
# Captured raw values were read from an isolated original window; no asset is embedded.
from pathlib import Path
import importlib, os, sys
sys.dont_write_bytecode = True
study = Path(__file__).resolve().parents[2] / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study))
os.chdir(study)
oracle = importlib.import_module('calendar-oracle')
skills = [15,4,0,15,8,5,20,10,11,19,22,28]
cases = [
    ([19,28,41,69], 41, 0, skills, (7,63)),
    ([20,28,41,69], 41, 0, skills, (3,38)),
    ([17,28,41,69], 329, 0, [15,2,*skills[2:]], (7,63)),
]
for ratings,moral,sin,skills0,want in cases:
    v=oracle.Oracle(86)
    for i,n in enumerate(ratings): v.set(0x7d37+2*i,n)
    for i,n in enumerate(skills0): v.set(0x7d3f+2*i,n)
    v.set(0x7d2d,moral)
    v.set(0x7d31,sin)
    for address in range(0x9c2f,0x9c6b,2): v.set(address,0)
    for routine in (0x135,0x113f,0x174,0x223): v.call(routine)
    got=tuple(v.get(address) for address in (0x9c33,0x9c35))
    print(ratings,got,flush=True)
    assert got == want
