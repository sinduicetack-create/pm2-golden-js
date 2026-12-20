"""Golden occupation groups, signed variant gates, and occupation-only points."""
from itertools import product
from pathlib import Path
import importlib,json,os,random,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
cal=importlib.import_module('calendar-oracle')
v=cal.Oracle(86)
keys=dict(stamina=0x7d23,strength=0x7d25,intelligence=0x7d27,temperament=0x7d29,charm=0x7d2b,
          moral=0x7d2d,faith=0x7d2f,sin=0x7d31,sense=0x7d33,careerBodyWord=0x7ddd)
skills=['fightHidden','swordHidden','defenseHidden','magicHidden','magicPowerHidden','magicDefenseHidden',
        'mannerHidden','artHidden','conversationHidden','cookingHidden','cleaningHidden','serviceHidden']
fields={**keys,**{key:0x7d3f+2*i for i,key in enumerate(skills)}}
def reset():
    for a in range(0x9c2f,0x9c6d,2):v.set(a,0)
def put(s):
    for k,a in fields.items():v.set(a,s.get(k,0)&65535)
def group_case(ratings,state,marriage):
    reset();put(state)
    for i,value in enumerate(ratings):v.set(0x7d37+2*i,value&65535)
    v.set(0x9c39,marriage)
    v.call(0x174);v.call(0x223)
    group,tier,dom,code=[v.get(a) for a in (0x9c33,0x9c31,0x9c5b,0x9c35)]
    return [dict(ratings=ratings,skills=[state.get(k,0) for k in skills],sin=state.get('sin',0),moral=state.get('moral',0),
                  art=state.get('artHidden',0),marriagePrimary=marriage),state,[group,tier,dom-1,code if group>=4 else None]]
rows=[]
for dominant,peak,spread,marriage in product(range(4),[49,50,210,211,310,311,380,381,420,421,999],[49,50,51],[0,1]):
    r=[max(0,peak-spread)]*4;r[dominant]=peak
    rows.append(group_case(r,{'moral':100},marriage))
for moral,sin,art in product([0,1,29,30],[0,99,100,249,250],[79,80]):
    rows.append(group_case([500,450,400,300],dict(moral=moral,sin=sin,artHidden=art),0))
for dominant,preset,moral,temp,charm in product(range(3),[90,211,311,381,421],[29,30,49,50],[0,99,100,149,150,210],[0,149,150,210,499,500]):
    r=[0]*4;r[dominant]=preset
    rows.append(group_case(r,dict(moral=moral,temperament=temp,charm=charm,faith=113,intelligence=113,sense=114 if charm%2 else 113),0))
for x in [[421,421,200,100],[100,421,421,100],[100,100,421,421],[-32768,0,0,32767]]:
    rows.append(group_case(x,{'moral':100},0))
rng=random.Random(591);variants=[]
for code in range(39,64):
    for n in [0,19,20,29,30,49,50,59,60,69,70,74,75,79,80,84,85,99,100,139,140,149,150,199,200,219,220,249,250,299,300,399,400,499,500,599,600,32767,32768]:
        for body in [1,2,3] if code==63 else [1]:
            s={k:n for k in fields};s['careerBodyWord']=body
            if code==59:s.update(cookingHidden=n,cleaningHidden=0,serviceHidden=0)
            if code==41:s['charm']=rng.choice([249,250,251])
            reset();put(s);v.set(0x9c35,code);v.call(0xd57);v.call(0x13ef)
            score=v.get(0x9c4f);score=score-65536 if score>=32768 else score
            variants.append([s,dict(code=code,variant=v.get(0x9c37),occupationScore=score)])
js="""const a=require('node:assert/strict'),C=require('./rng/career-ending.cjs'),[rows,variants]=JSON.parse(require('fs').readFileSync(0,'utf8'));
const codes=new Set()
for(const [input,s,want] of rows){const r=C.careerGroup(input),code=C.dominantCareerCode(r,s);
 a.deepEqual([r.group,r.tier,r.dominant,code],want,JSON.stringify([input,s]));if(code)codes.add(code)}
a.deepEqual([...codes].sort((a,b)=>a-b),Array.from({length:25},(_,i)=>i+39));
for(const [s,want] of variants)a.deepEqual(C.dominantCareerDetail(want.code,s),want,JSON.stringify([want,s]))
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([rows,variants]),text=True,check=True)
print(f'{len(rows)} original group/code routes and {len(variants)} signed variant/score checks; all 25 codes covered.')


# Normal JS action routes supply earned words; no original save is edited.
campaigns=json.loads(subprocess.check_output(['node','webtest/dominant-career-route.cjs'],cwd=root,text=True))
for name,played in campaigns.items():
    raw=played['input']
    state={**dict(zip(skills,raw['skills'])),**{k:played[k] for k in keys if k in played}}
    reset();put(state)
    for i,value in enumerate(raw['ratings']):v.set(0x7d37+2*i,value)
    v.set(0x9c39,raw['marriagePrimary'])
    for entry in [0x174,0x223,0xd57,0x13ef]:v.call(entry)
    score=v.get(0x9c4f)
    actual=dict(code=v.get(0x9c35),variant=v.get(0x9c37),occupationScore=score-65536 if score>=32768 else score)
    assert actual==played['ending'],(name,actual,played['ending'])
print(f'{len(campaigns)} normally earned terminal rating sets match original code, variation and score.')
