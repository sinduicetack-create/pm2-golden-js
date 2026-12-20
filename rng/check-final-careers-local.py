'''Isolated original selectors and variants across every occupation code.'''
from itertools import product
from pathlib import Path
from struct import unpack
import importlib,json,os,random,subprocess,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
v=c.Oracle(86)
bag=c.Oracle(12)
def inventory(u,_addr,_size,_):
    sp=u.reg_read(UC_X86_REG_SP)
    item=unpack('<H',u.mem_read(c.STACK+sp,2))[0]
    n=v.get(0x7e85)
    bag.set(0x7e85,n)
    for i in range(n):bag.set(0x7e89+2*i,v.get(0x7e89+2*i))
    v.set(0x7861,bag.call(0xe49,1,item,0x7867,c.DATA>>4))
    u.reg_write(UC_X86_REG_IP,0x713)
v.u.hook_add(UC_HOOK_CODE,inventory,begin=c.CODE+0x70e,end=c.CODE+0x70e)
keys='stamina strength intelligence temperament charm moral faith sin sense'.split()
skills='fightHidden swordHidden defenseHidden magicHidden magicPowerHidden magicDefenseHidden mannerHidden artHidden conversationHidden cookingHidden cleaningHidden serviceHidden'.split()
jobs='experience innExp farmExp churchExp restaurantExp lumberExp hairdresserExp constructionExp huntingExp graveyardExp tutorExp tavernExp cabaretExp nightclubExp'.split()
fields={**dict(zip(keys,range(0x7d23,0x7d35,2))),**dict(zip(skills,range(0x7d3f,0x7d57,2))),
 **dict(zip(jobs,range(0x8951,0x896d,2))), 'careerBodyWord':0x7ddd,'hidden':0x8a69,'familyRelation':0x8a65,'careerBustWord':0x7dad}
def signed(n):return n if n<32768 else n-65536
def prepare(s,ratings,marriage):
    for a in range(0x9c2f,0x9c6d,2):v.set(a,0)
    for k,a in fields.items():v.set(a,s.get(k,0)&65535)
    for i,value in enumerate(ratings):v.set(0x7d37+2*i,value&65535)
    v.set(0x9c39,marriage)
    for n,k in enumerate(('painting','dance')):v.set(0x8949+2*n,sum(x['job']==k for x in s.get('log',[])))
    v.set(0x7e85,len(s.get('bag',[])))
    for i,value in enumerate(s.get('bag',[])):v.set(0x7e89+2*i,value)
    return dict(ratings=ratings,skills=[s.get(k,0) for k in skills],sin=s.get('sin',0),moral=s.get('moral',0),art=s.get('artHidden',0),marriagePrimary=marriage)
def detail(code,s,ratings,marriage=0):
    data=prepare(s,ratings,marriage)
    if code is None:
        v.call(0x174);v.call(0x223)
        code=v.get(0x9c35)
    else:v.set(0x9c35,code)
    v.call(0xd57);v.call(0x13ef)
    want=dict(code=code,variant=v.get(0x9c37))
    if code!=38:want['occupationScore']=signed(v.get(0x9c4f))
    return [dict(s),data,want]
routes=[]
for peak,temp,intellect,moral,faith in product([210,211,310,311,380,381,420,421,999],[799,800],[0,1,50],[0,50,51],[1,50]):
    routes.append(detail(None,dict(temperament=temp,intelligence=intellect,moral=moral,faith=faith),[peak]*4))
for peak,job,xp in product([210,211],jobs,[0,2,4,5,6,7,9,10,11,32767,32768]):
    routes.append(detail(None,{job:xp},[peak]*4))
for innerA,innerB,possess,art,conversation,iq in product([0,1,2],[0,1],[False,True],[79,80],[69,70,79,80],[299,300]):
    s=dict(artHidden=art,conversationHidden=conversation,intelligence=iq,bag=[17,38,1] if possess else [1,17],
        log=[{'job':'painting'}]*innerA+[{'job':'dance'}]*innerB)
    routes.append(detail(None,s,[50,100,125,80]))
for warrior,magic,moral,sin,temp,charm,conv,service in product([209,210,299,300],[199,200],[0,29,30],[99,100,249,250,499,500],[199,200],[199,200],[69,70],[69,70]):
    s=dict(moral=moral,sin=sin,temperament=temp,charm=charm,conversationHidden=conv,serviceHidden=service)
    routes.append(detail(None,s,[warrior,magic,10,12]))
probes=[0,19,20,29,30,49,50,59,60,69,70,74,75,79,80,84,85,89,90,99,100,139,140,149,150,199,200,219,220,249,250,299,300,319,320,399,400,499,500,599,600,699,700,7999,8000,8499,8500,32767,32768]
variants=[]
for code in range(1,75):
    for n in probes:
        s={k:n for k in fields}
        s.update(careerBodyWord=1,faith=n if code not in [12,27] else 0,strength=n if code not in [14,29] else 0)
        if code==59:s.update(cookingHidden=0,cleaningHidden=0)
        for body in (1,2,3) if code==63 else (1,):
            s['careerBodyWord']=body
            variants.append(detail(code,s,[n,0,0,0]))
rng=random.Random(591)
for code in range(1,75):
    for _ in range(18):
        s={k:rng.choice(probes) for k in fields}
        variants.append(detail(code,s,[rng.choice(probes),0,0,0]))
def witness(code,variant):
    p={0x7d2d:1};has_item=False
    if code<=23:
        tier=0 if code<=2 else 1 if code<=5 else 2 if code<=8 else 3
        p.update({0x7d37+2*i:[421,381,311,211][tier] for i in range(4)})
        p[0x7d29]=800 if code==1 else 0
        if 9<=code<=22:p[0x8951+2*(code-9)]=20
        # Earlier martial skill ties art, preventing the art group from taking priority.
        if code in [15,16]:p[0x7d3f]=80
    elif code<=67:
        p[0x7d4d]=100
        if code==64:p[0x7d4f]=80;has_item=True
        if code==65:p[0x7d27]=300
        if code==67:p[0x894b]=1
    else:
        p[0x7d31]=250
        if code in [68,69,70]:p[0x7d37]=210
        if code in [68,69,71]:p[0x7d29]=200
        if code in [68,71]:p[0x7d2b]=200
        if code in [71,72]:p[0x7d4f]=70
        if code==71:p[0x7d55]=70
        if code==74:p.update({0x7d31:500,0x7d37:300,0x7d39:200})
    ranges={1:(0x7d2d,500,100),2:(0x7d2d,500,200),3:(0x7d2d,500,100),4:(0x7d27,500,100),5:(0x7d33,500,100),6:(0x7d2f,400,100),7:(0x7d27,400,100),8:(0x7d33,300,100),9:(0x8a69,90,50),10:(0x7d53,80,50),11:(0x7d23,400,100),12:(0x7d2f,600,150),13:(0x7d51,80,50),14:(0x7d23,700,200),15:(0x7d4d,80,50),16:(0x7d4d,80,50),17:(0x7d3f,80,50),18:(0x7d27,400,100),19:(0x7d27,400,100),20:(0x7d2b,400,100),21:(0x7d2b,500,100),22:(0x7d2b,500,100),23:(0x7d2d,400,100),64:(0x7d33,250,100),65:(0x7d33,300,150),66:(0x7d33,400,200),69:(0x7d37,320,250),70:(0x7d27,200,100),71:(0x7dad,8500,8000),72:(0x7d27,250,150),73:(0x7d2b,250,100)}
    if code in ranges:
        f,h,m=ranges[code];p[f]=h if variant==1 else m if variant==2 else 210 if code==69 else 1
    if code in [3,4,5,6,7,8]:
        qualifier={3:0x7d2f,4:0x7d2d,5:0x7d27,6:0x7d2f,7:0x7d2d,8:0x7d27}[code]
        p[qualifier]=max(p.get(qualifier,0),max(p.get(a,0) for a in (0x7d27,0x7d2d,0x7d2f))+1)
    if code==67:p.update({0x7d23:150 if variant!=3 else 149,0x7d33:200 if variant==1 else 0})
    if code==68:p.update({0x7d4f:80 if variant<3 else 0,0x7d4d:80 if variant==1 else 0})
    data={k:p.get(a,0) for k,a in fields.items()}
    data['log']=[{'job':'painting'}]*p.get(0x8949,0)+[{'job':'dance'}]*p.get(0x894b,0)
    data['bag']=[38] if has_item else []
    return detail(None,data,[p.get(0x7d37+2*i,0) for i in range(4)])
witnesses=[]
for code in [*range(1,24),*range(64,75)]:
    for variant in range(1,4):
        row=witness(code,variant)
        assert (row[-1]['code'],row[-1]['variant'])==(code,3 if code==74 else variant),(code,variant,row[-1])
        witnesses.append(row)
js='''const a=require('node:assert/strict'),C=require('./rng/career-ending.cjs'),F=require('node:fs');
const [rows,variants,witnesses]=JSON.parse(F.readFileSync(0,'utf8'))
const reached=new Set()
for(const [s,input,want] of rows){
 const code=C.careerCode(C.careerGroup(input),s,input)
 a.equal(code,want.code,JSON.stringify({s,input,want}));reached.add(code)
}
for(const [s,input,want] of witnesses)a.equal(C.careerCode(C.careerGroup(input),s,input),want.code);
for(const [s,input,want] of [...variants,...witnesses])a.deepEqual(C.careerDetail(want.code,s,input),want,JSON.stringify({s,input,want}))
for(const code of [...Array.from({length:38},(_,i)=>i+1),...Array.from({length:11},(_,i)=>i+64)])a.ok(reached.has(code),String(code))
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([routes,variants,witnesses]),text=True,check=True)
print(f'{len(routes)} original selector cases, {len(variants)} isolated variant/score cases; all 74 codes evaluated.')
print('102 connected selector + variant checks of 100 possible new outcomes (74 always variant 3).')
# Earned terminal states come from regular new-game action tapes. Their
# projected ratings are inputs to the isolated selector, not a claim
# that a whole campaign was replayed in the original Windows process.
campaigns=json.loads(subprocess.check_output(['node','-e', """
 const R=require('./webtest/final-career-route.cjs'),J=require('./rng/journey.cjs')
 const out=Object.keys(R.expected).map(name=>{
  const route=R.finalCareerRoute(name),s=route.before
  return [name,s,route.input,route.state.ending,J.appearance(s)]
 })
 console.log(JSON.stringify(out))
 """],cwd=root,text=True,encoding='utf-8'))
for name,state,native,ending,appearance in campaigns:
    state.update(careerBustWord=appearance['bust'],careerBodyWord=2 if appearance['form']=='heavy' else 1)
    got=detail(None,state,native['ratings'],native['marriagePrimary'])[-1]
    assert got==ending,(name,got,ending)
print(f'{len(campaigns)} naturally trained browser states match original occupation, variant and points.')
