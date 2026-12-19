"""Capture resource filenames selected by original PM2 standing render, not art."""
from pathlib import Path
import importlib,json,os,re,sys
from struct import unpack_from
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from ne import b,h,seg,w
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP
r=h+w(h+0x24);scale=1<<w(r);r+=2
strings={}
while w(r):
    t,n=w(r),w(r+2);r+=8
    for i in range(n):
        off,count,flag,rid,*_=unpack_from('<6H',b,r);r+=12
        if t!=0x8006:continue
        p=off*scale
        for j in range(16):
            ll=b[p];p+=1
            strings[((rid&0x7fff)-1)*16+j]=b[p:p+ll].decode('cp950','replace');p+=ll
calls={i-1:(m,x) for i,t,f,m,x in reloc(30) if t==3 and f==0 and m!=30}
sbase=seg[30][0]
def resources(age,body,clothes):
    v=a.Oracle(30)
    for off,n in [(0x4a3c,age),(0x4a3e,body),(0x4a40,1),(0x4a42,0),(0x4a44,clothes-42),(0x4a46,body),(0x4a48,0)]:
        v.set(off,n)
    v.call(0xdc1);v.call(0xdf0)
    ids=[]
    def hook(u,addr,size,ignored):
        ip=addr-a.CODE
        if ip==0xa53:v.stopped=True;u.emu_stop();return
        if ip in calls:
            if calls[ip]==(10,0x8b):
                k=unpack_from('<H',u.mem_read(a.STACK+u.reg_read(UC_X86_REG_SP),2))[0]
                ids.append(strings[k])
            u.reg_write(UC_X86_REG_IP,ip+5)
        elif b[sbase+ip:sbase+ip+1]==b'\xe8' and ((ip+3+unpack_from('<h',b,sbase+ip+1)[0])&65535)==0xadf:
            u.reg_write(UC_X86_REG_IP,ip+3)
    v.u.hook_add(UC_HOOK_CODE,hook,begin=a.CODE+0x38d,end=a.CODE+0xa53)
    v.call(0x38d)
    assert len(ids) in [4,6],ids
    files=[]
    for mask,art in zip(ids[::2],ids[1::2]):
        kind,fn=art.split('\\')
        stem=fn.split('.')[0]
        assert mask==kind+'\\'+stem+'M.DAT',(mask,art)
        assert re.fullmatch(r'(GIRL\\A\d{3}B?|DRESS\\D\d{3})\.DAT',art),art
        files.append(stem)
    assert files[1]==files[0]+'B'
    return files[0],files[2] if len(files)==3 else None
rows=[]
catalog=json.loads((root/'rng/wardrobe-catalog.json').read_text(encoding='utf-8'))
for age in range(10,18):
    forms=[]
    for body in (1,2):
        body_stems=set()
        outfits={}
        for row in catalog:
            stem,dress=resources(age,body,row['id']);body_stems.add(stem)
            outfits[row['id']]=dress
            if body==1:assert dress==row['dressByAge'][age-10],(age,row['id'])
        assert len(body_stems)==1
        forms.append({'body':body_stems.pop(),'outfits':outfits})
    rows.append({'age':age,'forms':forms})
out=root/'rng/wardrobe-portrait-oracle.json'
raw=json.dumps(rows,ensure_ascii=True,separators=(',',':'))
if '--write' in sys.argv:out.write_bytes((raw+'\n').encode('ascii'))
else:assert json.loads(raw)==json.loads(out.read_text(encoding='ascii'))
print('Original standing branches: 8 ages x 2 body slots x 11 outfits.')
