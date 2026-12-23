"""Isolate the original event-23 gate and calendar expiry, never modify a save."""
from pathlib import Path
import importlib, itertools, os, sys
from struct import pack, unpack

p = Path(__file__).resolve().parents[2] / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(p))
os.chdir(p)
c = importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX, UC_X86_REG_IP, UC_X86_REG_SP

v = c.Oracle(15)
# Enter after preceding event branches with the same saved DS/SI stack shape.
v.u.mem_write(c.CODE+0xFE00, b'\x1e\x56\xe9'+pack('<h',0x5f9-0xFE05+0x10000))
# Return at the first branch after this one; never run the unrelated successors.
draws = []
roll = 0
def hook(u, address, size, _):
    ip = address-c.CODE
    if ip in (0x5e6,0x619):
        sp = u.reg_read(UC_X86_REG_SP)
        draws.append(unpack('<H', u.mem_read(c.STACK+sp, 2))[0])
        v.set(0x7c93,rolls.pop(0))
        u.reg_write(UC_X86_REG_IP, ip+5)
    if ip == 0x62c:
        u.reg_write(UC_X86_REG_AX,0)
        u.reg_write(UC_X86_REG_IP,0x82d)
v.u.hook_add(UC_HOOK_CODE,hook,begin=c.CODE+0x5e6,end=c.CODE+0x62c)
n = 0
for age, flag, plan, charm, roll in itertools.product([13,14,15],[0,1],[1,2,3],[99,100,101],[1,2,10]):
    for addr in range(0x7d23,0x7d35,2):
        v.set(addr,100)
    for addr,value in {0x7d91:age,0x7dd9:flag,0x9969:plan,0x7d2b:charm}.items():
        v.set(addr,value)
    draws.clear()
    rolls=[roll]
    eligible = age>=14 and not flag and plan!=3 and charm>=100
    assert v.call(0xfe00)==(0x17 if eligible and roll==1 else 0)
    assert draws==([10] if eligible else [])
    n += 1
print(f'{n} original late-event branch cases: age, active flag, schedule, charm tie and exact draw gate.')

# Start at the immediately preceding event-20 branch, not the whole dispatcher.
v.u.mem_write(c.CODE+0xfd00, b'\x1e\x56\xe9'+pack('<H',(0x5bf-0xfd05)&0xffff))
n=0
for gate20,first,second in itertools.product([False,True],[1,2,10],[1,2,10]):
    for addr,value in {0x7d91:15,0x7dd9:0,0x9969:1,0x8a97:0 if gate20 else 1,0x7d2b:101}.items():
        v.set(addr,value)
    draws.clear()
    rolls=[first,second] if gate20 else [second]
    actual=v.call(0xfd00)
    assert actual==(0x14 if gate20 and first==1 else 0x17 if second==1 else 0),(gate20,first,second,actual,draws,rolls)
    assert draws==([10,10] if gate20 and first!=1 else [10])
    n+=1
print(f'{n} preceding event priority cases; event 20 can suppress event 23 and its roll.')

v=c.Oracle(12)
n=0
for flag,mspan,charm,family in itertools.product([0,1],[0,2,3,4],[99,100,101],[59,60,61]):
    y,m=divmod(1210*12+10+mspan,12)
    for addr,value in {0x7dd9:flag,0x7ce9:y,0x7ceb:m+1,0x8b2b:1210,0x8b2d:11,0x8a65:family}.items():
        v.set(addr,value)
    for addr in range(0x7d23,0x7d35,2):
        v.set(addr,100)
    v.set(0x7d2b,charm)
    expires = bool(flag and mspan>=3 and (charm>100 or family>=60))
    assert v.call(0x91e)==expires
    n+=1
print(f'{n} original expiry cases across the year; ties differ from the event gate.')

# Run the complete status suffix up to the unrelated 12:0899 body refresh.
v.u.mem_write(c.CODE+0xFE00, b'\x1e\xe9'+pack('<H',(0x7e9-0xfe04)&0xffff))
def skip_body_refresh(u, address, size, _):
    u.reg_write(UC_X86_REG_IP,0x83b)
v.u.hook_add(UC_HOOK_CODE,skip_body_refresh,begin=c.CODE+0x836,end=c.CODE+0x836)
n=0
relationships=[0x8a63,0x8a65,0x8a67]
for flag,mspan,charm,r in itertools.product([0,1],[2,3],[99,101],[0,1,2,59,60,61,100]):
    for addr,value in {0x7dd9:flag,0x7ce9:1211,0x7ceb:mspan-1,0x8b2b:1210,0x8b2d:11}.items():
        v.set(addr,value)
    for addr in range(0x7d23,0x7d35,2):
        v.set(addr,100)
    v.set(0x7d2b,charm)
    for addr in relationships:
        v.set(addr,r)
    v.call(0xfe00)
    active=bool(flag and not(mspan>=3 and (charm>100 or r>=60)))
    assert v.get(0x7dd9)==active
    assert [v.get(addr) for addr in relationships]==[max(0,r-2) if active else r]*3
    n+=1
print(f'{n} original status suffix cases: expiry precedes the three relationship deductions.')
