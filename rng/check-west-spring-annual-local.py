"""Isolated original West spring, map patch and GNX round-trip; no writes to files."""
import importlib, os,sys
from pathlib import Path
from itertools import product
from struct import unpack
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
a=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

def vals(v, **kw):
    for k,x in kw.items():v.set(int(k[1:],16),x)
def run(v,start,sites=(),patch=None,*args):
    def cb(u,addr,_,__):
        ip=addr-a.CODE
        if ip in sites:
            hits.append(ip);v.stopped=True;u.emu_stop()
        elif patch:
            nxt=patch(u,ip)
            if nxt is not None:u.reg_write(UC_X86_REG_IP,nxt)
    hits=[]
    hk=v.u.hook_add(UC_HOOK_CODE,cb)
    try:out=v.call(start,*args)
    finally:v.u.hook_del(hk)
    if sites:assert len(hits)==1
    return hits[0] if hits else out

def core():
    v=a.Oracle(7);annual=0
    for p,dy,mo,day in product((0,1,2),(0,1,2),(8,9,10),(1,15,29)):
        vals(v,x8a95=p,x7ce9=1211+dy,x7ceb=mo,x7cef=day,x8b37=1211,x8b39=9,x8b3b=15)
        out=run(v,0x159,(0x196,0x19c),lambda u,ip:0x196 if ip==0x192 else None)
        assert (out==0x196)==(p!=0 and 12*dy+mo-9>=12)
        annual+=1
    for begin,kept in product((0,1,2),(0,1,9,12)):
        vals(v,x8ac5=begin,x8ac9=kept)
        run(v,0xd0,(0xe4,))
        assert v.get(0x8ac5)==(begin or int(kept!=0))
    v=a.Oracle(63);w=a.Oracle(119)
    ext={i-1:(m,n) for i,t,f,m,n in a.reloc(63) if (t,f)==(3,0) and m!=63}
    lines=[];payments=[]
    def intercept(u,ip):
        if ip not in ext:return
        t=ext[ip]
        args=unpack('<6H',u.mem_read(a.STACK+u.reg_read(UC_X86_REG_SP),12))
        if ip in (0x195d,0x1a6a,0x1df4):lines.append(args[2])
        if t==(10,0x2604) and args[2]==a.CODE>>4 and 0x15cb<=args[1]<0x1936:lines.append(args[1])
        if t==(119,0xfb9):
            payments.append(args[0]);w.set(0x7d59,v.get(0x7d59));w.set(0x7d5b,v.get(0x7d5b))
            w.call(0xfb9,args[0]);v.set(0x7d59,w.get(0x7d59));v.set(0x7d5b,w.get(0x7d5b))
        return ip+5
    n=0
    for money,sense,dry in product((1,98000,99999),(0,900,999),(0,1)):
        lines.clear();payments.clear()
        vals(v,x7d59=money&65535,x7d5b=money>>16,x7d33=sense,x89fd=0,x8a95=1,x8ac5=dry,x8ac9=9*dry,x8acb=28,x8b51=1)
        assert run(v,0x155a,(),intercept)==6 and payments==[2000]
        assert v.get(0x7d59)+(v.get(0x7d5b)<<16)==min(99999,money+2000)
        assert [v.get(k) for k in (0x7d33,0x89fd,0x8a95,0x8ac5,0x8ac9,0x8acb,0x8b51)]==[sense+100,1,0,dry,9*dry,28,1]
        assert lines==[0x15cb,0x15e8,0x1611,0x164e,0x1665,0x1688,0x16a9,0x16ee,0x1723,0x1792,0x17a3,0x17ca,0x17fd,0x182e,0x1867,0x1896,0x18b1,0x18e0,0x1905]
        n+=1
    return annual,n

def field():
    v=a.Oracle(47);n=0
    for x,y,last,dry,kept,visited in product((7,8,16,17),(3,4,5),(0,0x1c,0x23),(0,1),(0,9),(0,1)):
        vals(v,x9f27=x,x9f29=y,x8acb=last,x8ac5=dry,x8ac9=kept,x8b51=visited,x9f39=0)
        branch=run(v,0x11c3,(0x129d,0x1201))
        can=8<=x<=16 and y==4 and last!=0x1c and (dry==1 or kept==0)
        assert (branch==0x129d)==can
        assert v.get(0x9f39)==(0x1c if can and not visited else 0)
        n+=1
    for x,want in ((0x1c,0x19),(0x23,0x20)):
        vals(v,x9f39=x,x8acb=0)
        # Stop before return because this slice omits the parent function's DS push.
        run(v,0x6e2,(0x6ee,))
        assert v.get(0x8acb)==x
    v=a.Oracle(70)
    ext={i-1:(m,n) for i,t,f,m,n in a.reloc(70) if (t,f)==(3,0) and m!=70}
    info=[]
    def intercept(u,ip):
        if ip not in ext:return
        t=ext[ip]
        args=unpack('<6H',u.mem_read(a.STACK+u.reg_read(UC_X86_REG_SP),12))
        if t==(82,0x1451):assert args[0]==22;v.set(0x7861,0)
        if ip in (0xcbc,0xd99,0xdde):info.append(args[1])
        if ip==0xd16:info.append(args[2])
        return ip+5
    for dry in (0,1):
        info.clear()
        vals(v,x8ac5=dry,x8ac9=9*dry,x8a95=0,x8b51=0,x7d33=33)
        run(v,0x106,(),intercept)
        assert info==([0xd55,0xd6e] if dry else [0xc46,0xc76])
        assert (v.get(0x8b51),v.get(0x7d33))==(1,33+(0 if dry else 2))
    return n

def tiles():
    v=a.Oracle(31);ptr=0x50000; seen=[]
    vals(v,x4b12=200,x4b34=0,x4b36=(ptr>>4),x8ac5=1)
    def intercept(u,ip):
        if ip==0x2bc1:return ip+5
        if ip==0x2be1 or (0x2be1<=ip<=0x2d58 and u.mem_read(a.CODE+ip,1)==b'\xe8'):
            sp=u.reg_read(UC_X86_REG_SP)
            x,y,tile=unpack('<3H',u.mem_read(a.STACK+sp+2,6))
            seen.append((x,y,tile))
    # Real selector -> near case 1 -> exact tile stores; skip unused 10-word scratch copy only.
    run(v,0x35ea,(0x35f8,),intercept)
    assert len(seen)==26
    assert len({(x,y) for x,y,t in seen})==26
    for x,y,t in seen:assert unpack('<H',v.u.mem_read(ptr+2*(200*y+x),2))[0]==t
    print('dry map case tiles',seen)

def save():
    g=importlib.import_module('pm2-rng-gnx-oracle')
    fields={0x8a95:0xdac,0x8b37:0xe4e,0x8b39:0xe50,0x8b3b:0xe52,0x8ac5:0xddc,0x8ac9:0xde0,0x8acb:0xde2,0x8b51:0xe68,0x89fd:0xd14}
    for f,i in fields.items():
        v=a.Oracle(21)
        screens=[]
        for val in (0,0x23):
            v.set(f,val);g.buffer(v,b'\0'*8192);g.execute(v,0x293b,0x309f)
            screens.append(bytes(v.u.mem_read(g.FAR_BUFFER,8192)))
        assert [j for j,(p,q) in enumerate(zip(*screens)) if p!=q]==[i,0x1114]
        v.set(f,0x9999);g.buffer(v,screens[-1]);g.execute(v,0x1d68,0x2572)
        assert v.get(f)==0x23
    print('GNX in-memory write/read fields:',[('%04X'%f,'%04X'%p) for f,p in fields.items()])
if __name__=='__main__':
    print('annual gate/payload:',core())
    print('field latch and behavior:',field())
    tiles()
    save()
