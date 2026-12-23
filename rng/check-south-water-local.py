'''Execute original South water classification with bounded synthetic CHIP pairs.'''
import importlib,itertools,json,os,subprocess,sys
from pathlib import Path
from struct import pack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
n=importlib.import_module('calendar-oracle')
o=n.Oracle(31)
o.set(0x4b10,3);o.set(0x4b12,2);o.set(0x4b34,0);o.set(0x4b36,0x5000)
for addr in (0x4b16,0x4b18,0x4b1a,0x4b1c): o.set(addr,0)
rows=[]
values=list(range(0,1024))+[0x7fff,0x8000,0xffff]
for l,r in itertools.product(values,[0,376,381,768,772,863,0xffff]):
 o.u.mem_write(0x50008,pack('<HH',l,r))
 o.call(0x1ea7)
 rows.append([l,r,65535 if o.get(0x4b3c) else 0])
js = '''
const a=require('node:assert/strict'),{southWaterFlag:f}=require('./rng/south-secondary.cjs');
const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [l,r,z] of rows){
 a.equal(f({region:'RPGS',width:2,height:1,tiles:[l,r]},0,0)&65535,z);
}
console.log(rows.length+' native South CHIP pair water classifications matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
