"""Original restaurant menu/paid service and forced-outing dispatch (UI stubbed)."""
from itertools import product
from pathlib import Path
from struct import unpack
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
for idx,stress,discount in product(range(3),[0,18,30,49,50,95],[0,5,25,50]):
    base,relief,weight,stamina=[(80,50,100,0),(120,30,30,0),(200,0,120,15)][idx]
    cost=base-base*discount//100
    for a,value in {0x7d35:stress,0x7dab:3000,0x7d23:40,0x7d59:cost,
                    0x7d5b:0,0x98f1:1,0x7dd5:0,0x8aad:0,0x991d:discount,
                    0x991f:cost,0x9943:base,0x9925:relief,0x992f:weight,0x9939:stamina,0x9945:idx}.items():
        meal.set(a,value)
    meal.call(0x379)
    assert [meal.get(a) for a in (0x7d35,0x7dab,0x7d23,0x7d59,0x8aad)]==[max(0,stress-relief),3000+weight,40+stamina,0,0]
print('72 original paid restaurant cases: floor, weight, stamina, discount charge, exact balance.')
