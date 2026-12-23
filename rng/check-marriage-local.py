"""Isolated eligibility and priority/scoring with the owner's Golden executable."""
from itertools import product
from pathlib import Path
from subprocess import run
import importlib, json, os, sys

root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
fields=dict(officerRelation=0x8a63,familyRelation=0x8a65,butler=0x8a67,demonBargains=0x8b3d,dragonBetrothed=0x8b3f,
            intelligence=0x7d27,temperament=0x7d29,charm=0x7d2b,moral=0x7d2d,faith=0x7d2f,sin=0x7d31,sense=0x7d33)
v=c.Oracle(86)
rows=[]
def compare(s):
    for k,addr in fields.items():v.set(addr,int(s.get(k,0))&0xffff)
    for i in range(5):v.set(0x9c61+2*i,0)
    v.set(0x9c57,0)
    v.call(0x113f)
    v.call(0x182c)
    word=v.get(0x9c57)
    rows.append([s,[v.get(0x9c61+2*i)==1 for i in range(5)],v.get(0x9c39),v.get(0x9c3b),word-(65536 if word>=32768 else 0)])
for relation,moral,faith,sin,stat in product([99,100,101],[99,100,140],[99,100,130],[99,100],[199,200,259,280]):
    compare(dict(familyRelation=relation,moral=moral,faith=faith,sin=sin,intelligence=stat,temperament=stat,charm=stat))
for count,charm,temp,moral,sin,dragon in product([-1,0,1],[299,300],[199,200],[0,70],[0,139,140],[0,1]):
    compare(dict(demonBargains=count,charm=charm,temperament=temp,moral=moral,sin=sin,dragonBetrothed=bool(dragon)))
for field in ['intelligence','temperament','charm']:
    compare(dict(dict(familyRelation=100,moral=100,faith=105,sin=99,intelligence=210,temperament=210,charm=210),**{field:209}))
for mask in range(32):
    for i in range(5):v.set(0x9c61+2*i,(mask>>i)&1)
    v.set(0x9c57,0);v.call(0x1229);v.call(0x182c)
    rows.append([mask,None,v.get(0x9c39),v.get(0x9c3b),((v.get(0x9c57)+32768)%65536)-32768])
js="""const assert=require('node:assert/strict'),M=require('./rng/butler-ending.cjs')
for(const [input,flags,primary,alternative,score] of JSON.parse(require('fs').readFileSync(0,'utf8'))){
 const actual=flags?M.marriageCandidates(input):M.marriageCandidateOrder(Array.from({length:5},(_,i)=>!!(input&(1<<i))))
 if(flags)assert.deepEqual(actual.flags,flags)
 assert.deepEqual([actual.primary,actual.alternative,M.marriageScore(actual.primary)],[primary,alternative,score],JSON.stringify(input))
}"""
run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
print(f'{len(rows)-32} original eligibility cases; all 32 priority and score rows matched.')


# First verify the real West camp rectangle independently of the generated map.
demon_v=c.Oracle(14)
camp=[]
for x,y,seen in product([76,77,91,92],[60,61,72,73],[0,1]):
    for addr,value in {0x9f27:x,0x9f29:y,0x8b57:seen,0x8a7d:0,0x9f39:0}.items():demon_v.set(addr,value)
    demon_v.call(0x15c9)
    camp.append([x,y,seen,demon_v.get(0x9f39)==0x31])

# Record the original proposal gate, not the surrounding event dispatcher.
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP
dragon_v=c.Oracle(7)
def proposal_stop(machine,addr,size,_):
    if addr-c.CODE in [0x039f,0x03aa]:
        proposal_stop.matched=addr-c.CODE==0x039f
        dragon_v.stop(machine,addr,size,_)
dragon_v.u.hook_add(UC_HOOK_CODE,proposal_stop)
proposal=[]
for age,won,affinity,seen in product([15,16,17],[0,1],[1,2],[0,1]):
    for addr,value in {0x7d91:age,0x8aa7:won,0x8b33:affinity,0x8a0f:seen}.items():dragon_v.set(addr,value)
    proposal_stop.matched=None
    dragon_v.call(0x0383)
    proposal.append([age,won,affinity,seen,proposal_stop.matched])
js="""const a=require('node:assert/strict'),M=require('./rng/butler-ending.cjs'),[camp,proposal]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [x,y,seen,ok] of camp)a.equal(M.demonBanquetGate(x,y,seen),ok)
for(const [age,won,affinity,seen,ok] of proposal)a.equal(M.dragonProposalGate({age,westDragonCleared:won,westElderAffinity:affinity,dragonProposalDone:seen}),ok)
"""
run(['node','-e',js],cwd=root,input=json.dumps([camp,proposal]),text=True,check=True)
print('32 original West camp coordinates and 24 dragon proposal gates matched.')
