"""Original seven art entries and score ranking plus painting grade and awards."""
from pathlib import Path
import importlib,itertools,json,os,subprocess,sys
from struct import unpack
root=Path(__file__).resolve().parents[1]; study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
cal=importlib.import_module('calendar-oracle')
from rel import reloc,b,seg
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
v=cal.Oracle(23); prep=cal.Oracle(76); grades=[]
def end_grade(u,at,z,_):
 if at-cal.CODE==0x16b9:prep.stopped=True;u.emu_stop()
prep.u.hook_add(UC_HOOK_CODE,end_grade)
for art in [0,49,50,51,64,65,78,79,92,93,100]:
 prep.set(0x7d4d,art);prep.call(0x1625);grades.append([art,prep.get(0x7de5)])
item=cal.Oracle(13)
for value in [0,55,105,998,1000,32717,32718,32767]:
 item.set(0x7d4d,value);item.call(0x324,35)
 signed=((value+50+32768)%65536)-32768
 assert item.get(0x7d4d)==max(0,signed),value
print('8 original brush effect checks: +50 signed word, then floor at 0.')
calls={i-1 for i,t,f,m,n in reloc(23) if (t,f,m,n)==(3,0,13,0xdb2)}
tape=[]; mode=0
def hook(u,at,z,_):
 ip=at-cal.CODE
 if ip not in calls:return
 n=unpack('<H',u.mem_read(cal.STACK+u.reg_read(UC_X86_REG_SP),2))[0]
 out=[1,(n+1)//2,n][mode]
 tape.append([1,n,out]);v.set(0x7c93,out);u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,hook)
fixtures=[]
for score,absent,mode in itertools.product([0,49,50,60,75,80,85,95,100],[0,1],range(3)):
 tape.clear()
 for k,n in [(0x8b0b,score),(0x8a6d,3 if absent else 0),(0x7de5,2),(0x7d91,14),(0x89dd,1)]:v.set(k,n)
 v.call(0x1164)
 scores=[v.get(0x9d4d+i*2) for i in range(1,8)]
 ranks=[[v.get(0x9d35+2*i),v.get(0x9d3b+2*i)] for i in range(3)]
 fixtures.append([[score,absent],tape[:],scores,ranks])
base=seg[23][0]
for at,code in [(0xf04,'c7 06 33 9d 20 03'),(0xf86,'c7 06 33 9d b0 04'),(0x100b,'c7 06 33 9d a0 0f'),(0xf55,'83 06 3b 7d 0a'),(0xfd7,'83 06 3b 7d 14'),(0x10a7,'83 06 3b 7d 1e')]:
 expected=bytes.fromhex(code);assert b[base+at:base+at+len(expected)]==expected
js="""const a=require('node:assert/strict'),C=require('./rng/art-festival.cjs'),[grades,rows]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [art,grade] of grades)a.deepEqual(C.readyPainting(4,art),{grade,score:art});
for(const [[score,absent],tape,scores,ranks] of rows){let i=0;
 const r=C.artContest({artwork:{score},artOpponentAbsent:absent},(lo,hi)=>{const [min,max,value]=tape[i++];a.deepEqual([lo,hi],[min,max]);return value});
 a.deepEqual(r.scores,scores);a.deepEqual(r.rankings.map(x=>[x.entry,x.score]),ranks);a.equal(i,tape.length)
}"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([grades,fixtures]),text=True,check=True)
print(f'{len(grades)} original painting grades and {len(fixtures)} seven-entrant art rankings matched.')
