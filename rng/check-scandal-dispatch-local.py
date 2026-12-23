"""Run original 15:0450–065C; stub the upstream refresh and decision draws, not the event gates."""
from itertools import product
from pathlib import Path
from struct import unpack
import importlib, os, sys

study = Path(__file__).resolve().parents[2] / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study))
os.chdir(study)
c = importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_AX, UC_X86_REG_IP, UC_X86_REG_SP

v = c.Oracle(15)
wallet = c.Oracle(119)
wallet_checks = []
draws, upstream = [], []
rolls = iter(())

def hook(u, addr, size, _):
    ip = addr - c.CODE
    if ip in (0x457, 0x45c):
        upstream.append(ip)
        u.reg_write(UC_X86_REG_IP, ip + 5)
    elif ip in (0x52c, 0x541, 0x5e6, 0x619):
        cap = unpack('<H', u.mem_read(c.STACK + u.reg_read(UC_X86_REG_SP), 2))[0]
        roll = next(rolls)
        assert 1 <= roll <= cap
        draws.append((ip, cap, roll))
        v.set(0x7c93, roll)
        u.reg_write(UC_X86_REG_IP, ip + 5)
    elif ip == 0x643:
        amount = unpack('<H', u.mem_read(c.STACK + u.reg_read(UC_X86_REG_SP), 2))[0]
        assert amount == 200
        for word in (0x7d59,0x7d5b):
            wallet.set(word,v.get(word))
        wallet.call(0x1040,amount)
        v.set(0x7861,wallet.get(0x7861))
        wallet_checks.append(amount)
        u.reg_write(UC_X86_REG_IP,ip+5)
    elif ip == 0x65c:
        u.reg_write(UC_X86_REG_AX, 0)
        u.reg_write(UC_X86_REG_IP, 0x82d)

v.u.hook_add(UC_HOOK_CODE, hook, begin=c.CODE + 0x453, end=c.CODE + 0x65c)
defaults = {
    0x7c8f: 2, 0x8a91: 0, 0x7d91: 15, 0x8ab7: 15, 0x7d93: 35, 0x8aaf: 35,
    0x8a65: 60, 0x7c6d: 3, 0x7c6f: 2, 0x7c77: 52, 0x9969: 0xffff, 0x996b: 0xffff,
    0x7dd5: 0, 0x7d37: 0, 0x7d39: 0, 0x7d3b: 0, 0x7d3d: 0,
    0x8a6d: 0, 0x8a97: 0, 0x7dd9: 0, 0x8ad9: 0, 0x8aa5: 0,
    0x7dbd: 0, 0x7d59: 0, 0x7d5b: 0,
}
def run(patch, values, event, expected_calls, loaded=True):
    global rolls
    for addr in range(0x7d23, 0x7d35, 2):
        v.set(addr, 100)
    for addr, value in (defaults | patch).items():
        v.set(addr, value)
    draws.clear()
    upstream.clear()
    wallet_checks.clear()
    rolls = iter(values)
    assert v.call(0x450) == event, (patch, values, event, draws)
    assert upstream == [0x457, 0x45c]
    assert [(ip, cap) for ip, cap, _ in draws] == expected_calls
    assert list(rolls) == []
    assert v.get(0x9969) == ((defaults | patch)[0x7c6f] if loaded else 0xffff)
    assert v.get(0x996b) == (52 if loaded else 0xffff)

n = 0
for index, latch, age, flag, plan in product([0,2], [0,1], [13,14,15], [0,1], [0,1,2,3]):
    loaded = index > 0 and not latch
    gate20 = loaded and age >= 15 and plan == 1
    gate23 = loaded and age >= 14 and not flag and plan != 3
    for first in ([1,2] if gate20 else [None]):
        for last in ([1,2] if gate23 and first != 1 else [None]):
            run({0x7c8f:index, 0x8a91:latch, 0x7d91:age, 0x7c6f:plan, 0x7dd9:flag},
                [i for i in (first,last) if i is not None], 0x14 if first == 1 else 0x17 if last == 1 else 0,
                ([(0x5e6,10)] if first is not None else []) + ([(0x619,10)] if last is not None else []), loaded)
            n += 1
for current_age, father_age, relationship in product([15,16], [35,36], [59,60]):
    if current_age == 16 and father_age == 36 and relationship == 60:
        event = 0x37
    elif current_age == 16:
        event = 0x38
    elif father_age == 36 and relationship == 60:
        event = 0x39
    else:
        event = 0
    run({0x7d91:current_age,0x7d93:father_age,0x8a65:relationship},[] if event else [2],event,
        [] if event else [(0x619,10)], not event)
    n += 1
for score in [199,200,299,300]:
    cap = 0 if score < 200 else 20 if score < 300 else 10
    for roll in ([1,2] if cap else [None]):
        base = [(0x52c if cap == 20 else 0x541,cap)] if cap else []
        run({0x7d37:score},[2] if roll == 2 else ([roll] if cap else [])+[1],0x15 if roll == 2 else 0x17,
            base + ([] if roll == 2 else [(0x619,10)]))
        n += 1
for score in [149,150]:
    run({0x7d91:14,0x7c6f:0,0x7d3b:score},[1] if score == 149 else [],0x17 if score == 149 else 0x18,
        [(0x619,10)] if score == 149 else [])
    n += 1
print(f'{n} native dispatch cases: skip latch, current slot, age changes and events 21, 24, 20 before 23.')

# 15:062C is not the surveillance-only random branch: it runs after
# higher-priority events, consumes only the allowance flag, and never rolls.
m=0
for flag,illness,gold,scandal in product([0,1,2],[0,89,90],[199,200,201,99999],[1,2]):
    higher=scandal==1
    event=bool(not higher and flag==1 and illness<90 and gold>=200)
    run({0x8ad9:flag,0x7dbd:illness,0x7d59:gold&0xffff,0x7d5b:gold>>16},
        [scandal], 0x17 if higher else 0x34 if event else 0,[(0x619,10)])
    assert v.get(0x8ad9)==(flag if higher or flag!=1 else 0)
    assert v.get(0x8aa5)==int(event)
    assert (v.get(0x7d5b)<<16)+v.get(0x7d59)==gold
    assert wallet_checks==([200] if not higher and flag==1 and illness<90 else [])
    m+=1
print(f'{m} original post-period allowance routes: event 23 takes priority, exact 200G, no extra draw.')
