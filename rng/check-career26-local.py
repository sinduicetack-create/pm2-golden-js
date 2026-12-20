"""Original farm occupation group, work threshold and three stamina variants."""
from pathlib import Path
import importlib,itertools,os,sys
p=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(p));os.chdir(p)
c=importlib.import_module('calendar-oracle')
v=c.Oracle(86)
for experience,stamina in itertools.product([9,10,11],[121,149,150,399,400,401]):
 for addr in range(0x9c2f,0x9c6b,2):v.set(addr,0)
 for i,n in enumerate([25,28,41,69,23,2,0,15,8,5,20,10,11,19,22,28]):v.set(0x7d37+2*i,n)
 for addr,val in [(0x7d23,stamina),(0x7d2d,329),(0x7d31,0),(0x8a65,0),(0x8955,experience)]:v.set(addr,val)
 for routine in (0x135,0x113f,0x174,0x223,0xd57):v.call(routine)
 got=(v.get(0x9c33),v.get(0x9c35),v.get(0x9c37))
 assert got==(3,38 if experience<10 else 26,1 if experience>=10 and stamina>=400 else 2 if experience>=10 and stamina>=150 else 3),(experience,stamina,got)
print('18 original code 26 / code 38 and stamina-boundary cases passed.')
