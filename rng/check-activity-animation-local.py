"""Extract representative activity frame and timing data from original NE instructions."""
from pathlib import Path
import importlib,json,os,re,sys
from struct import unpack,unpack_from,pack
root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from ne import b,h,seg,w
from rel import reloc
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX,UC_X86_REG_DX,UC_X86_REG_IP,UC_X86_REG_SP,UC_X86_REG_CS,UC_X86_REG_DS,UC_X86_REG_SS
def strings():
    table={}
    r=h+w(h+0x24);scale=1<<w(r);r+=2
    while w(r):
        t,n=w(r),w(r+2);r+=8
        for _ in range(n):
            off,count,flag,rid,*_=unpack_from('<6H',b,r);r+=12
            if t!=0x8006:continue
            p=off*scale
            for j in range(16):
                ll=b[p];p+=1
                table[((rid&0x7fff)-1)*16+j]=b[p:p+ll].decode('cp950','replace');p+=ll
    return table
names=strings()
rows=[
 ('housework',32,0x1a4c,0x1bb9),('nursery',33,0xbcb,0xd32),('job34',34,0xc47,0xddb),('farm',35,0xbb9,0xd19),('church',36,0xc82,0xdf6),('job37',37,0xce9,0xe63),
 ('job38',38,0xb48,0xc31),('hairdresser',38,0x1b3d,0x1bf4),('job39',39,0xc71,0xdc8),('job40',40,0xcf5,0xe18),
 ('job41',41,0xeed,0x104c),('job42',42,0xa89,0xb40),('job43',43,0xcd2,0xe46),('job44',44,0xc1a,0xcd1),('nightclub',45,0xd29,0xde0),
 ('science',52,0xf98,0x1058),('poetry',53,0xe51,0xf11),('theology',54,0xe1e,0xede),('strategy',55,0xd34,0xdf4),
 ('sword',56,0xdc4,0xede),('combat',57,0xd82,0xe42),('magic',58,0xcde,0xd9e),('etiquette',59,0xd55,0xe15),('painting',60,0xcc9,0xd89),('dance',61,0xd53,0xe13)]
starts=re.compile(rb'\x8c\xd8\x90(?:\x45\x55\x8b\xec)?\x1e\x8e\xd8')
def inspect(segment,setup,loop,variant=0):
    v=a.Oracle(segment)
    base,size,_=seg[segment]
    major=[m.start() for m in starts.finditer(b[base:base+size])]
    preludes=[m.start() for m in re.finditer(rb'\xc7\x06\xf9\x9a',b[base:base+setup])]
    if segment==45:counters=0xb90
    elif preludes:counters=max(x for x in major if x<preludes[-1])
    else:raise ValueError('no counters')
    skip={i-1:(t,f,m,n) for i,t,f,m,n in reloc(segment) if i and b[base+i-1]==0x9a and not(t==3 and f==0 and m==segment)}
    frames=[];layers=[];delays=[];atlases={};backdrop=[];rect=[]
    def call(offset,*args):
        v.stopped=False
        for reg,val in [(UC_X86_REG_CS,a.CODE>>4),(UC_X86_REG_DS,a.DATA>>4),
                        (UC_X86_REG_SS,a.STACK>>4),(UC_X86_REG_SP,0xF000)]:
            v.u.reg_write(reg,val)
        stack=[a.RET,a.CODE>>4,*args]
        v.u.mem_write(a.STACK+0xF000,pack('<'+'H'*len(stack),*stack))
        v.u.emu_start(a.CODE+offset,a.CODE+a.RET+1,count=12000)
        if not v.stopped:raise ValueError(('instruction bound',hex(offset),hex(v.u.reg_read(UC_X86_REG_IP))))
    def hook(u,addr,size,ignored):
        ip=addr-a.CODE
        if ip not in skip:return
        t,f,m,n=skip[ip]
        # Resource strings are represented by their IDs in the AX:DX pointer pair.
        sp=u.reg_read(UC_X86_REG_SP)
        words=unpack('<6H',u.mem_read(a.STACK+sp,12))
        signed=lambda x:x-65536 if x>=32768 else x
        if (m,n)==(10,0x8b):
            u.reg_write(UC_X86_REG_AX,words[0]);u.reg_write(UC_X86_REG_DX,0)
        elif (m,n)==(30,0xf24):rect[:]=list(words[:4])
        elif (m,n)==(30,0x1092):backdrop.append(names[words[0]])
        elif m==30 and n in (0x11a4,0x1362):
            slot=1 if n==0x11a4 else words[5]
            atlases[slot]=[words[0],names[words[1]],names[words[3]]]
        elif (m,n)==(30,0x11cb):layers.append([1,signed(words[0])*8,signed(words[1]),signed(words[2])])
        elif (m,n)==(30,0x14d4):layers.append([words[0],signed(words[1])*8,signed(words[2]),signed(words[3])])
        elif (m,n)==(30,0x1190):
            if layers:frames.append(layers[:]);layers.clear()
        elif (m,n)==(29,0x128c):delays.append(words[0])
        elif m in (11,13):
            # Representative legal low outcome for visual calls only.
            for field in [0x7c93,0x7861]:v.set(field,1)
            u.reg_write(UC_X86_REG_AX,1)
        u.reg_write(UC_X86_REG_IP,ip+5)
    v.u.hook_add(UC_HOOK_CODE,hook)
    call(counters)
    call(setup)
    frames.clear();delays.clear();layers.clear()
    for field,value in ((0x9ad9,1),(0x7dbd,0),(0x7dbf,0)):
        v.set(field,value)
    call(loop,variant)
    if not frames or not atlases or not backdrop:raise ValueError(('insufficient',rect,backdrop,atlases,len(frames),delays))
    for frame in frames:
        if any(slot not in atlases or tile>200 for slot,x,y,tile in frame):raise ValueError(('slot/tile',frame,atlases))
    if not all(re.fullmatch(r'(SCHOOL|JOB)\\[A-Z0-9]+\.DAT',s) for s in backdrop+sum(([im,mask] for _,im,mask in atlases.values()),[])):
        raise ValueError(('unexpected resource',backdrop,atlases))
    return {'src':f'{segment}:{loop:04X}','backdrop':backdrop[-1],'atlases':atlases,'frames':frames,'delays':delays}
def job_dispatch(segment,run,renderer,passed,burden,returned,prior=None):
    # Execute the original daily presentation dispatcher, not the five-frame renderer.
    v=a.Oracle(segment)
    base,size,_=seg[segment]
    draws={i-1 for i,t,f,m,n in reloc(segment) if (t,f,m,n)==(3,0,13,0xdb2)}
    used=[];called=[]
    def hook(u,addr,size,_):
        ip=addr-a.CODE
        sp=u.reg_read(UC_X86_REG_SP)
        if ip in draws:
            lo=1
            hi=unpack('<H',u.mem_read(a.STACK+sp,2))[0]
            value=returned[len(used)]
            assert lo<=value<=hi
            used.append(hi);v.set(0x7c93,value)
            u.reg_write(UC_X86_REG_IP,ip+5)
        elif ip==renderer:
            ret,cs,arg=unpack('<3H',u.mem_read(a.STACK+sp,6))
            assert cs==a.CODE>>4
            called.append(arg)
            u.reg_write(UC_X86_REG_SP,sp+4);u.reg_write(UC_X86_REG_IP,ret)
    v.u.hook_add(UC_HOOK_CODE,hook)
    words=(0x9be1,0x9bdf,0x9be3,0x9be5)
    for word,value in [(0x9ad9,passed),(0x7dbf,burden),(0x9af3,0),*zip(words,prior or [0,0,0,0])]:
        v.set(word,value)
    v.call(run)
    assert len(called)==1,(called,used)
    return called[0],used,[v.get(x) for x in words]

def main():
    data={}
    for id,k,init,loop in rows:
        try:
            item=inspect(k,init,loop)
            data[id]=item
            print(id,len(item['frames']),item['delays'],item['backdrop'])
        except Exception as exc:
            print(id,'UNVERIFIED',repr(exc))
    assert len(data)==len(rows),set(x[0] for x in rows)-data.keys()
    if '--check-dispatch' in sys.argv:
        dispatch={
            'nursery':[(0xce6,0),(0xcf5,1),(0xd06,4),(0xd1d,2),(0xd2c,3)],
            'farm':[(0xccd,0),(0xcdc,1),(0xced,4),(0xd04,2),(0xd13,3)],
            'church':[(0xdaa,0),(0xdb9,1),(0xdca,4),(0xde1,2),(0xdf0,3)]
        }
        extracted={}
        for id,k,init,loop in rows:
            if id not in dispatch and not 53<=k<=61:continue
            base,size,_=seg[k]
            for caller,v in dispatch.get(id,[]):
                assert b[base+caller-4:base+caller+1]==bytes([0x6a,v,0x90,0x0e,0xe8])
                assert caller+3+unpack_from('<h',b,base+caller+1)[0]==loop
            limit=3 if 53<=k<=61 else 5
            if 53<=k<=61:
                # All nine non-science renderers are preceded by the same dispatcher.
                assert b[base+loop-41:base+loop-3]==bytes.fromhex('83 3e d9 9a 00 74 04 6a 00 eb 16 83 3e bd 7d 1e 7c 02 eb 0b 83 3e bf 7d 1e 7c 04 6a 02 eb 02 6a 01 90 0e e8 03 00'),id
            variants=[inspect(k,init,loop,v) for v in range(limit)]
            assert all(len(v['frames'])==5 for v in variants)
            assert len({json.dumps(v['frames']) for v in variants})==limit
            extracted[id]=variants
            print(id,'verified original dispatch and distinct clips:',limit)
        starts={'nursery':(33,0xc5c,0xd32,3),'farm':(35,0xc4a,0xd19,2),'church':(36,0xd13,0xdf6,2)}
        sequences={}
        for id,(k,run,loop,cap) in starts.items():
            for result in (0,1):
                for burden in (0,9,10,90):
                    for first in (1,2):
                        for second in (1,2):
                            for third in range(1,cap+1):
                                chosen,used,_=job_dispatch(k,run,loop,result,burden,[first,second,third])
                                assert used==[2,2,cap]
                                assert chosen==(second-1 if result else 4 if burden>=10 else 2)
            print(id,'isolated first attended day dispatch verified')
            tape=[
                (1,0,[1,2,cap]),(0,0,[2,1,1]),(0,0,[2,1,1]),(1,0,[2,1,cap]),
                (0,10,[1,2,1]),(0,0,[2,1,1]),(0,0,[1,2,cap]),(0,0,[2,1,1]),
                (1,90,[1,2,cap]),(0,0,[2,1,cap]),(1,0,[1,2,1]),(0,0,[1,1,1])
            ]
            prior=[0,0,0,0]
            sequences[id]=[]
            for passed,burden,rng in tape:
                clip,used,prior=job_dispatch(k,run,loop,passed,burden,rng,prior)
                sequences[id].append([passed,burden,rng,clip,used,prior])
        sequence_out=root/'rng/job-animation-sequences.json'
        payload=(json.dumps(sequences,separators=(',',':'))+'\n').encode('ascii')
        if '--write' in sys.argv:sequence_out.write_bytes(payload)
        else:assert sequence_out.read_bytes()==payload
        variant_out=root/'rng/activity-variants-oracle.json'
        if '--write' in sys.argv:
            variant_out.write_bytes((json.dumps(extracted,separators=(',',':'))+'\n').encode('ascii'))
        else:assert json.dumps(extracted,sort_keys=True)==json.dumps(json.loads(variant_out.read_text(encoding='ascii')),sort_keys=True)
    out=root/'rng/activity-animation-oracle.json'
    if '--write' in sys.argv:
        out.write_bytes((json.dumps(data,separators=(',',':'))+'\n').encode('ascii'))
    else:assert json.dumps(data,sort_keys=True)==json.dumps(json.loads(out.read_text(encoding='ascii')),sort_keys=True)
if __name__=='__main__':main()
