"""Original dance outfit gates, entrant shuffle, two scores, and unique award branch."""
from pathlib import Path
import importlib,itertools,json,os,subprocess,sys
from struct import unpack
root=Path(__file__).resolve().parents[1]; study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
cal=importlib.import_module('calendar-oracle')
from rel import reloc,b,seg
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX,UC_X86_REG_IP,UC_X86_REG_SP
v=cal.Oracle(26); dress=cal.Oracle(27); var=cal.Oracle(13)
def args(u,n):
 return unpack('<'+'H'*n,u.mem_read(cal.STACK+u.reg_read(UC_X86_REG_SP),n*2))
def signed(i):return i if i<32768 else i-65536
var_calls={i-1 for i,t,f,m,n in reloc(13) if (t,f,m,n)==(3,0,12,0x2d)}
calls={i-1:n for i,t,f,m,n in reloc(26) if (t,f,m)==(3,0,13) and n in (0xe0c,0xdb2)}
tape=[]; salt=1
def roll(lo,hi):
 k=len(tape)+salt
 y=lo+((k*k+3*k+41)%(abs(hi-lo)+1))*(1 if hi>=lo else -1)
 tape.append([lo,hi,y]);return y
def hvar(u,at,z,_):
 ip=at-cal.CODE
 if ip not in var_calls:return
 u.reg_write(UC_X86_REG_AX,roll(0,signed(args(u,1)[0]))&65535);u.reg_write(UC_X86_REG_IP,ip+5)
var.u.hook_add(UC_HOOK_CODE,hvar)
def hook(u,at,z,_):
 ip=at-cal.CODE
 op=calls.get(ip)
 if op is None:return
 if op==0xdb2:v.set(0x7c93,roll(1,args(u,1)[0]))
 else:var.call(0xe0c,*args(u,2));v.set(0x7861,var.get(0x7861))
 u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
doors=[]
for id,age,heavy in itertools.product(range(43,55),range(10,19),[0,1]):
 dress.set(0x7d91,age);dress.set(0x7ddd,1+heavy);dress.call(0x14c8,id)
 allowed=dress.get(0x7863)==1
 dress.call(0x1537,id)
 doors.append([[id,age,heavy],[allowed,bool(dress.get(0x7865)) if allowed else False,bool(dress.get(0x7867)) if allowed else False]])
rows=[]
for art,charm,illness,trouble,absent,salt in itertools.product([15,80,999],[18,240],[0,60],[0,10],[0,1],[1,3,7]):
 tape.clear()
 for i,x in enumerate([6,7,8,9,11,10]):v.set(0x784+2*i,x)
 v.set(0x8a6d,4 if absent else 0);v.set(0x7a0,8)
 v.call(0x22e)
 order=[v.get(0x790+2*i) for i in range(8)]
 for i,entry in enumerate(order):
  v.set(0x9d31,entry);v.set(0x7a2,i)
  for off,n in [(0x7d4d,art),(0x7d2b,charm),(0x7dbd,illness),(0x7dbf,trouble),(0x7dc9,20),(0x8b11,125),(0x8b13,70)]:v.set(off,n)
  v.call(0x1819)
  v.call(0x370)
 scores=[[entry,*[signed(v.get(x+2*i)) for x in [0x48a0,0x48b0,0x48c0]]] for i,entry in enumerate(order)]
 v.call(0x40e)
 winners=[order[v.get(x)] for x in (0x48d2,0x48d4,0x48d6)]
 rows.append([[art,charm,illness,trouble,absent],tape[:],order,scores,winners])
js="""const a=require('node:assert/strict'),C=require('./rng/dance-festival.cjs'),[doors,rows]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [args,result] of doors){const x=C.danceCostume(...args);a.deepEqual([x.allowed,x.tooYoung,x.tooHeavy],result,args.join(','))}
for(const [args,tape,order,score,winners] of rows){let i=0;const [art,charm,illness,trouble,absent]=args;
 const rng=(lo,hi)=>{const [l,h,n]=tape[i++];a.deepEqual([lo,hi],[l,h]);return n};
 const got=C.danceOrder(rng,absent);a.deepEqual(got,order);
 const result=C.danceScores({art,charm,healthRules:true,stamina:100-illness,moral:100-trouble,faith:0,stress:100,rivals:{'8B11':125,'8B13':70},dancePartnerBonus:20},got,rng);
 a.deepEqual(result.map(x=>[x.entry,x.artistry,x.grace,x.total]),score,args.join(','));a.deepEqual(C.danceAwards(result),winners);a.equal(i,tape.length)
}"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([doors,rows]),text=True,check=True)
print(f'{len(doors)} native dress eligibility combinations and {len(rows)} original dance draws, scores and award panels matched.')
