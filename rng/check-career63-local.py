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
def inspect(ratings, moral, sin, skills0, shop_xp=0):
    v=oracle.Oracle(86)
    for i,n in enumerate(ratings): v.set(0x7d37+2*i,n)
    for i,n in enumerate(skills0): v.set(0x7d3f+2*i,n)
    v.set(0x7d2d,moral)
    v.set(0x7d31,sin)
    v.set(0x8951,shop_xp)
    for address in range(0x9c2f,0x9c6b,2): v.set(address,0)
    for routine in (0x135,0x113f,0x174,0x223): v.call(routine)
    return tuple(v.get(a) for a in (0x9c33,0x9c35,0x9c47,0x9c49))

if __name__=='__main__':
    import json
    for ratings,moral,sin,skills0,want in cases:
        got=inspect(ratings,moral,sin,skills0)[:2]
        assert got == want, (ratings, got, want)
    matrix=json.loads(Path(__file__).with_name('career-boundaries-oracle.json').read_text(encoding='utf-8'))
    for rating, xp, group, code in matrix['rows']:
        got=inspect([rating,28,41,69],41,0,skills,xp)
        want=(group,code,2,xp)
        assert got == want, (rating,xp,got,want)
    print(f"{len(cases)} existing + {len(matrix['rows'])} matrix cases matched original isolated instructions")

    # Use the same skills as the first ordinary combat lesson and no paid jobs.
    for relation,variant in [(0,3),(29,3),(30,2),(79,2),(80,1),(100,1)]:
        v=oracle.Oracle(86)
        for i,n in enumerate([25,28,41,69,23,2,*skills[2:]]):v.set(0x7d37+2*i,n)
        v.set(0x7d2d,329);v.set(0x7d31,0);v.set(0x8a65,relation)
        for address in range(0x9c2f,0x9c6b,2):v.set(address,0)
        for routine in (0x135,0x113f,0x174,0x223,0xd57):v.call(routine)
        assert (v.get(0x9c33),v.get(0x9c35),v.get(0x9c37))==(3,38,variant)
    print('Occupation 38: six family relation boundaries passed')
