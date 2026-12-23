'''Original 76:0000, crystal-hut menu, choices and carry removal in isolation.'''
from pathlib import Path
from struct import unpack
from itertools import product
from hashlib import sha256
import importlib,json,os,sys
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study';sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
house=c.Oracle(76);bag=c.Oracle(12);carry=c.Oracle(13)
sites={i-1:(m,n) for i,t,f,m,n in c.reloc(76) if (t,f)==(3,0) and m!=76}
def hook(u,a,_z,_):
    ip=a-c.CODE
    target=sites.get(ip)
    if not target:return
    sp=u.reg_read(UC_X86_REG_SP)
    a1,a2,a3,a4,a5,a6=unpack('<6H',u.mem_read(c.STACK+sp,12))
    if target==(82,0x1451):
        bag.set(0x7e85,len(items))
        for i,item in enumerate(items):bag.set(0x7e89+2*i,item)
        house.set(0x7861,bag.call(0xe49,1,a1,0x7867,c.DATA>>4))
        house.set(0x7867,bag.get(0x7867))
    if target==(82,0x140c):
        item=items.pop(a1)
        assert item==27
        carry.set(0x8a83,house.get(0x8a83))
        carry.call(0x5df,item)
        house.set(0x8a83,carry.get(0x8a83))
    if target==(22,0x1e):
        assert a1==0x3b1
        house.set(0x789d,choice)
        marks.append(-1)
    if target==(1,0x1f47):marks.append(a3)
    if target==(10,0x2604) and a2!=0x95bb:marks.append(a2)
    u.reg_write(UC_X86_REG_IP,ip+5)
house.u.hook_add(UC_HOOK_CODE,hook)
rows={}
for visits,choice,n,height,weight in product([0,1,5],range(4),[1,2],[50,13600],[10,2920]):
    items=[11]+[27]*n+[42]
    marks=[]
    for a,v in {0x7da9:height,0x7dab:weight,0x8a2d:visits,0x8b55:0,0x8a83:n,0x7863:0}.items():house.set(a,v)
    assert house.call(0)==0x56
    assert [house.get(a) for a in (0x7da9,0x7dab,0x8a2d,0x8b55,0x8a83)]==[
        height+100 if choice==0 else max(0,height-100) if choice==1 else height,
        max(0,weight-100) if choice==2 else weight,visits+1,1,0]
    assert items==[11,42]
    i=marks.index(-1)
    intro,after=marks[:i],marks[i+1:]
    row=rows.setdefault('first' if visits==0 else 'later',{'intro':intro,'result':{}})
    assert intro==row['intro']
    assert row['result'].setdefault(choice,after)==after
a,z,_=c.seg[76]
verified={'segment':[a,z,sha256(c.b[a:a+z]).hexdigest()],'scenes':rows}
tracked=json.loads((root/'rng'/'western-fixed-scenes.json').read_text())['hut']
assert json.loads(json.dumps(verified))==tracked
print('96 original crystal-hut choice/body/carry paths passed.')
