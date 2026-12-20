"""Compare the original Win16 total and judgment against JS; all assets remain local."""
from itertools import product
from pathlib import Path
from struct import unpack
import importlib,json,os,random,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from ne import b,seg
v=c.Oracle(86)
display=c.Oracle(88)
def substitute_text(machine,addr,size,_):
    ip=addr-c.CODE
    if ip in (0x1111,0x112d,0x1149,0x1164,0x1177):
        off=seg[88][0]+ip
        assert b[off]==0x68
        drawn.append(unpack('<H',b[off+1:off+3])[0])
        display.stop(machine,addr,size,_)
display.u.hook_add(UC_HOOK_CODE,substitute_text,begin=c.CODE+0x1108,end=c.CODE+0x1182)
def word(n):return (n+32768)%65536-32768
rank=[]
for n in [-32768,-100,-1,0,49,50,51,399,400,401,699,700,701,999,1000,1001,32767]:
    drawn=[]
    display.set(0x9c51,n&65535);display.call(0x1102)
    assert len(drawn)==1,(n,drawn)
    rank.append([n,drawn[0]])
caption=0x8fc
a=seg[88][0]
for ptr in [caption,*sorted({t[1] for t in rank})]:
    raw=b[a+ptr:b.index(0,a+ptr)]
    line=raw.decode('cp950','strict')
    assert line.count('%4d')==(1 if ptr==caption else 0)
stats_fields=[*range(0x7d23,0x7d31,2),0x7d33]
cases=[]
rng=random.Random(177)
def compare(code,variant,partner,stats,sin):
    for a,val in zip(stats_fields,stats):v.set(a,val&65535)
    for a in [0x9c3d,0x9c3f,0x9c4d,0x9c4f,0x9c51,0x9c53,0x9c55,0x9c57]:v.set(a,0)
    v.set(0x9c35,code);v.set(0x9c37,variant);v.set(0x9c39,partner);v.set(0x7d31,sin&65535)
    if not partner:v.call(0x1301)
    v.call(0x138f)
    inputs=dict(stats=stats,sin=sin,careerScore=word(v.get(0x9c4f)),variant=variant,partner=partner,moral=stats[5],charm=stats[4])
    want=[word(v.get(k)) for k in [0x9c51,0x9c4d,0x9c4f,0x9c53,0x9c55,0x9c57]]
    cases.append([inputs,want])
for code,variant,partner in product(range(1,75),range(1,4),range(6)):
    compare(code,variant,partner,[rng.randrange(1000) for _ in range(8)],rng.randrange(1000))
for moral,charm,sin,probe in product([29,30],[199,200],[0,999,32767],[-1,0,1,32767,32768]):
    compare(38,3,0,[probe,0,0,201,charm,moral,0,0],sin)
js="""const a=require('node:assert/strict'),R=require('./rng/final-review.cjs');
const [cases,rank,caption]=JSON.parse(require('fs').readFileSync(0,'utf8'));
a.equal(R.scoreCaption,caption)
for(const [n,ptr] of rank)a.equal(R.scoreRank(n),ptr)
for(const [s,w] of cases){const r=R.originalReviewScore(s);a.deepEqual([r.total,r.base,r.occupation,r.resultVariant,r.single,r.marriage],w,JSON.stringify(s))}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([cases,rank,caption]),text=True,check=True)
print(f'{len(cases)} exact Win16 totals and {len(rank)} native judgment thresholds match.')
