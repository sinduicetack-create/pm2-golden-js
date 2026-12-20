"""Original restaurant menu/paid service and forced-outing dispatch (UI stubbed)."""
from itertools import product
from pathlib import Path
from struct import pack,unpack
import importlib,os,sys
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
c=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

v=c.Oracle(83)
for start,expected in [(0x205d,[(39,80,50,100,0),(40,120,30,30,0),(41,200,0,120,15)]),
    (0x31eb,[(18,120),(19,500),(20,120),(21,400),(16,30),(17,100)]),
    (0x2812,[(44,70),(45,120),(46,500),(47,2000),(48,3000),(49,2800)])]:
    v.call(start)
    keys=(0x7969,0x79cd,0x9925,0x992f,0x9939) if start==0x205d else (0x7969,0x79cd)
    found=[tuple(v.get(k+i*2) for k in keys) for i in range(v.get(0x7af9))]
    assert found==expected,(start,found)

wallet=c.Oracle(119)
addr,length,_=c.seg[1]
wallet.u.mem_write(0x50000,c.b[addr:addr+length])
for pos,t,f,m,val in c.reloc(119):
    if (t,f,m)==(3,0,1) and val in (0x386,0x3bc):
        wallet.u.mem_write(c.CODE+pos,pack('<HH',val,0x5000))
def compare(vm,entry,amount):
    for addr in [0x7d59,0x7d5b]:wallet.set(addr,vm.get(addr))
    wallet.call(entry,amount)
    for addr in [0x7d59,0x7d5b,0x7861]:vm.set(addr,wallet.get(addr))
def args(vm,n=1):
    sp=vm.u.reg_read(UC_X86_REG_SP)
    return unpack('<'+'H'*n,vm.u.mem_read(c.STACK+sp,2*n))

far={i-1:(m,n) for i,t,f,m,n in c.reloc(83) if (t,f)==(3,0) and m!=83}
choices={0x3c43:'meal',0x3c68:'general',0x3c7f:'general',0x3c86:'clothes',0x3c8d:'meal'}
calls=[]
def outing_hook(u,at,size,_):
    ip=at-c.CODE
    if ip in choices:
        calls.append(choices[ip])
        u.reg_write(UC_X86_REG_SP,u.reg_read(UC_X86_REG_SP)+2)
        u.reg_write(UC_X86_REG_IP,ip+3)
        return
    t=far.get(ip)
    if not t:return
    if t==(13,0xdb2):
        assert args(v)==(3,)
        calls.append('draw')
        v.set(0x7c93,roll)
    if t==(119,0x1040):
        assert args(v)==(250,)
        compare(v,0x1040,250)
    u.reg_write(UC_X86_REG_IP,ip+5)
v.u.hook_add(UC_HOOK_CODE,outing_hook)
for count,gold,roll in product([0,49,50],[200,249,250,251],[1,2,3]):
    calls.clear()
    for a,value in {0x7e85:count,0x7e87:50,0x7d59:gold,0x7d5b:0,0x8aa5:1,0x8a91:0,0x8a0b:0}.items():v.set(a,value)
    assert v.call(0x38d)==0x2d
    assert calls==(['meal'] if count>=50 else ['draw','meal' if roll==3 else 'clothes' if roll==2 and gold>=250 else 'general'])
    assert v.get(0x8a0b)==1 and v.get(0x8a91)==0
print('36 original event-52 selector cases and its three store tables verified; no resume latch on entry.')

meal=c.Oracle(84)
farMeal={i-1:(m,n) for i,t,f,m,n in c.reloc(84) if (t,f)==(3,0) and m!=84}
def meal_hook(u,at,size,_):
    ip=at-c.CODE
    t=farMeal.get(ip)
    if not t:return
    if t in [(119,0x1040),(119,0xff0)]:compare(meal,t[1],args(meal)[0])
    u.reg_write(UC_X86_REG_IP,ip+5)
meal.u.hook_add(UC_HOOK_CODE,meal_hook)
for idx,stress,discount,under in product(range(3),[0,18,30,49,50,95],[0,5,25,50],[0,1]):
    base,relief,weight,stamina=[(80,50,100,0),(120,30,30,0),(200,0,120,15)][idx]
    cost=base-base*discount//100
    gold=cost-under
    for a,value in {0x7d35:stress,0x7dab:3000,0x7d23:40,0x7d59:gold,
                    0x7d5b:0,0x98f1:1,0x7dd5:0,0x8aad:0,0x8a37:4,0x991d:discount,
                    0x991f:cost,0x9943:base,0x9925:relief,0x992f:weight,0x9939:stamina,0x9945:idx}.items():
        meal.set(a,value)
    meal.call(0x379)
    assert [meal.get(a) for a in (0x7d35,0x7dab,0x7d23,0x7d59,0x8aad,0x8a37)]==[
        max(0,stress-relief),3000+weight,40+stamina,gold if under else 0,under,4+under]
print('144 original restaurant cases: fatigue, weight, stamina, exact balance, and alternate unpaid state.')

# After the final worked date, debt clears after the experience increment
# and jumps over both positive-pay branches regardless of the outcome count.
work=c.Oracle(37)
far_work={i-1:(m,n) for i,t,f,m,n in c.reloc(37) if (t,f)==(3,0) and m!=37}
paid=[]
def work_hook(u,at,size,_):
    ip=at-c.CODE
    if ip==0x7f5:  # closing the work status window
        u.reg_write(UC_X86_REG_IP,ip+3)
    if ip in far_work:
        if far_work[ip]==(119,0xfb9):
            paid.append(args(work)[0])
        u.reg_write(UC_X86_REG_IP,ip+5)
work.u.hook_add(UC_HOOK_CODE,work_hook)
for wins,debt in product([0,1,7],[0,1]):
    paid.clear()
    for a,value in {0x894d:5,0x8959:9,0x8aad:debt,0x9ad1:7,0x9ad3:wins,0x9ae1:wins*4}.items():
        work.set(a,value)
    work.call(0x7f3)
    assert work.get(0x8aad)==0 and work.get(0x894d)==6
    assert work.get(0x8959)==9+int(wins>0)
    assert bool(paid)==(wins>0 and not debt)
print('Six original restaurant closes: experience increment, no wages if pending meal, flag clear.')


# Full event-52 branch through 83:3F08. UI and string rendering are stubbed;
# 119 runs the real wallet compares, discount multiplication and debit.
settle=c.Oracle(83)
bag_vm=c.Oracle(12)
bag_vm.u.mem_write(c.CODE+0x0da0,pack('<HH',0x10f7,c.CODE>>4))
carry_vm=c.Oracle(13)
def skip_bag_label_copies(u,at,size,_):
    ip=at-c.CODE
    if ip==0x0db6:
        for field in (0x7d27,0x7d29,0x7d33):carry_vm.set(field,bag_vm.get(field))
        carry_vm.call(0x324,args(bag_vm)[0])
        for field in (0x7d27,0x7d29,0x7d33):bag_vm.set(field,carry_vm.get(field))
    if ip in (0x0d73,0x0d8e,0x0db6):u.reg_write(UC_X86_REG_IP,ip+5)
bag_vm.u.hook_add(UC_HOOK_CODE,skip_bag_label_copies)
def full_hook(u,at,size,_):
    ip=at-c.CODE
    t=far.get(ip)
    if not t:return
    if t==(13,0xdb2):
        bound=args(settle)[0]
        value=next(stream)
        assert 1<=value<=bound
        trace.append(bound)
        settle.set(0x7c93,value)
    if t in [(119,0x1040),(119,0xff0)]:
        compare(settle,t[1],args(settle)[0])
    if t==(119,0xf06):
        wallet.call(t[1],*args(settle,2))
        settle.set(0x7861,wallet.get(0x7861))
    if t==(82,0x1423):
        item=args(settle,7)
        insertions.append(item[:3])
        count=settle.get(0x7e85)
        bag_vm.set(0x7e85,count)
        bag_vm.set(0x7e87,50)
        assert bag_vm.call(0x0d20,*item)==0 and bag_vm.get(0x7e85)==count+1
        assert bag_vm.get(0x7e89+2*count)==item[0],(item,bag_vm.get(0x3179))
        assert bag_vm.get(0x3179)==int(item[0] in (18,19,20,21))*4 or item[0]>=44
        settle.set(0x7e85,count+1)
    u.reg_write(UC_X86_REG_IP,ip+5)
settle.u.hook_add(UC_HOOK_CODE,full_hook)
general=[(18,120),(19,500),(20,120),(21,400),(16,30),(17,100)]
clothes=[(44,70),(45,120),(46,500),(47,2000),(48,3000),(49,2800)]
meals=[(39,80,50,100,0),(40,120,30,30,0),(41,200,0,120,15)]
rows=[]
for gold,bag,discount,roll in product([200,249,250,2999,3300],[0,50],[0,100,999],[1,2,3]):
    for choice in range(1,4 if bag==50 or roll==3 else 7):
        first=3 if bag==50 else roll
        if first==2 and gold<250:first=1
        options=general if first==1 else clothes if first==2 else meals
        targets=[choice,1] if first==2 and gold<options[choice-1][1] else [choice]
        expected=options[targets[-1]-1]
        given=([roll] if bag<50 else [])+targets
        stream=iter(given)
        trace=[];insertions=[]
        for field in (0x7d27,0x7d29,0x7d33):bag_vm.set(field,0)
        for a,value in {0x7e85:bag,0x7e87:50,0x7d59:gold,0x7d5b:0,0x8aa5:1,0x8ad9:1,
                        0x8a91:0,0x8a0b:0,0x7dc1:discount,0x7d35:21,0x7dab:3000,0x7d23:40}.items():
            settle.set(a,value)
        assert settle.call(0x38d)==0x2d
        actual_id=settle.get(0x7969)
        price=settle.get(0x991f)
        net=settle.get(0x7d59)+65536*settle.get(0x7d5b)
        assert next(stream,None) is None
        assert len(trace)==len(given)
        assert (actual_id,price,net)==(expected[0],expected[1]-expected[1]*(discount//100*5)//100,max(0,gold-price))
        assert (settle.get(0x8a0b),settle.get(0x8aa5),settle.get(0x8ad9),settle.get(0x8a91))==(1,0,0,0)
        assert len(insertions)==int(first!=3) and (not insertions or insertions[0][0]==actual_id)
        assert settle.get(0x7e85)==bag+int(first!=3)
        if first==3:
            assert [settle.get(a) for a in (0x7d35,0x7dab,0x7d23)]==[max(0,21-expected[2]),3000+expected[3],40+expected[4]]
        rows.append([gold,bag,discount,given,trace,first,actual_id,price,net,
                     settle.get(0x7d35),settle.get(0x7dab)-3000,settle.get(0x7d23),*[bag_vm.get(k) for k in (0x7d27,0x7d29,0x7d33)]])
print(f'{len(rows)} native event-52 receipts: selections, rerolls, actual bag insertion, deductions, body effects and resume flags.')

import json,subprocess
root=Path(__file__).resolve().parents[1]
js=r"""
const a=require('node:assert/strict'),{finishAllowanceOuting:f}=require('./rng/allowance-outing.cjs')
for(const [gold,bag,discountWord,rolls,trace,kind,id,cost,net,stress,weight,stamina,intelligence,temperament,sense] of JSON.parse(require('node:fs').readFileSync(0,'utf8'))){
 const date={year:1210,month:2,day:28},s={gold,discountWord,bag:Array(bag).fill(17),stress:21,stamina:40,date}
 let i=0
 const r=f(s,(lo,hi)=>{a.deepEqual([lo,hi],[1,trace[i]]);return rolls[i++]})
 a.deepEqual([i,s.gold,s.stress,s.mealWeightDelta??0,s.stamina,r.kind,r.id,r.cost,r.paid],
 [rolls.length,net,stress,weight,stamina,[null,'general','clothes','meal'][kind],id,cost,gold-net])
 a.deepEqual(s.bag,kind===3?Array(bag).fill(17):[...Array(bag).fill(17),id])
 a.equal(s.allowanceOutings,1)
 a.deepEqual([s.intelligence??0,s.temperament??0,s.sense??0],[intelligence,temperament,sense])
}
"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
