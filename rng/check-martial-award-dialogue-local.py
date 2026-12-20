"""Verify native martial award dialogue pointers and portrait selection; no media is copied."""
from pathlib import Path
import hashlib,importlib,json,os,runpy,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
from ne import b,seg
from rel import reloc
base,size,*_=seg[24]
code=b[base:base+size]
names=runpy.run_path(str(root/'rng/check-activity-animation-local.py'),run_name='manifest')['names']
far={at-1:(mod,dst) for at,t,f,mod,dst in reloc(24) if t==3 and f==0}
text_ptrs={0x2fc:0x43,0x3a8:0x9a,0x3f7:0xd1,0x429:0x100,0x442:0x107,0x457:0x118,
           0x51a:0x13a,0x54f:0x173,0x605:0x1b2,0x6ba:0x1de,0x714:0x21b,0x74c:0x24c,0x789:0x2a5}
face_sites={0x2e4:0x2fb,0x383:0x31b,0x502:0x2ed,0x6a2:0x2ee,0x734:0x2f3}
for at,ptr in text_ptrs.items():
    assert code[at:at+3]==bytes([0x68])+ptr.to_bytes(2,'little'),(hex(at),hex(ptr))
    s=code[ptr:code.index(0,ptr)].decode('cp950','strict')
    assert s.count('%s')==(1 if ptr in [0x9a,0x100,0x173,0x1b2] else 0)
for at,ptr in face_sites.items():
    assert code[at:at+3]==bytes([0x68])+ptr.to_bytes(2,'little')
    assert far[at+3]==(10,0x8b)
assert code[0x350:0x357]==bytes.fromhex('833e1f9f017403') # player champion
assert code[0x438:0x441]==bytes.fromhex('a1857e3b06877e7d15') # inventory decides sword reward
assert code[0x5cf:0x5d6]==bytes.fromhex('833e219f017403') # player runner-up
assert code[0x6da:0x6e1]==bytes.fromhex('833e098b007e38') # note at least one win
def ids(*loc):return [text_ptrs[k] for k in loc]
n=importlib.import_module('calendar-oracle')
machine=n.Oracle(24)
machine.call(0xe63)
replies={}
for entrant in range(2,19):
    ptr=machine.get(0x482a+4*entrant)
    assert machine.get(0x482c+4*entrant)==n.CODE>>4
    stem=names[machine.get(0x4804+2*entrant)].split('\\')[-1][:-4]
    assert '%' not in code[ptr:code.index(0,ptr)].decode('cp950','strict')
    replies[str(entrant)]=[ptr,stem]
npc=replies['17'][0]
expected=[
 ids(0x2fc,0x3a8,0x3f7,0x429,0x442,0x457,0x51a),
 ids(0x2fc,0x3a8,0x3f7,0x429,0x457,0x51a),
 [*ids(0x2fc,0x54f),npc,*ids(0x605,0x6ba)],
 [*ids(0x2fc,0x54f),npc,*ids(0x714)],
 [*ids(0x2fc,0x54f),npc,*ids(0x74c,0x789)]]
portraits=[names[v].split('\\')[-1][:-4] for v in face_sites.values()]
js="""const a=require('node:assert/strict'),M=require('./rng/martial-presentation.cjs');
const [src,expect,portraits,replies]=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
a.deepEqual(M.martialAwardSource,src);a.deepEqual(M.martialNpcAwardReplies,replies);
const lists=[[1,4,true],[1,4,false],[2,3,false],[null,1,false],[null,0,false]]
 .map(([place,wins,item])=>M.martialAwardCues({place,wins,item,champion:17},'Test'));
a.deepEqual(lists.map(l=>l.flatMap(x=>x.parts.map(p=>p.offset))),expect);
a.deepEqual([...new Set(lists.flatMap(l=>l.filter(x=>x.role!=='opponent').map(x=>x.face).filter(Boolean)))],portraits);
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([[base,size,hashlib.sha256(code).hexdigest()],expected,portraits,replies]),text=True,check=True)
print('13 original caption pointers, five original portraits and five award dialogue branches, and 17 native NPC replies verified.')
