"""Check native tournament names from the original executable without copying it."""
from pathlib import Path
import importlib
import json
import os
import sys

root = Path(__file__).resolve().parents[1]
study = root.parent / 'PM2-Job-PoC' / 'ne-study'
sys.path.insert(0, str(study))
os.chdir(study)
oracle = importlib.import_module('calendar-oracle')
from ne import b, seg
from unicorn import UC_HOOK_CODE

machine = oracle.Oracle(28)
stop = oracle.CODE + 0x1828
machine.u.hook_add(UC_HOOK_CODE, machine.stop, begin=stop, end=stop)
machine.call(0x1778)
base, size, _ = seg[28]
actual = {}
for entrant in range(2, 19):
    offset = machine.get(0x4944 + 4 * entrant)
    segment = machine.get(0x4946 + 4 * entrant)
    assert segment == oracle.CODE >> 4 and 0 < offset < size
    end = b.index(b'\0', base + offset, min(base + size, base + offset + 64))
    actual[str(entrant)] = b[base + offset:end].decode('cp950')
assert actual == json.loads((root / 'rng/martial-names.json').read_text(encoding='utf-8'))
print('All 17 native entrant names matched.')

# The native opponent initializer jumps through 116:1C60 and sets DS:9CB5.
from struct import unpack_from

base, size, _ = seg[116]
art = {}
assets = __import__('runpy').run_path(str(root / 'rng/check-activity-animation-local.py'), run_name='manifest')['names']
for entrant in range(2, 19):
    entry = unpack_from('<H', b, base + 0x1C60 + (entrant - 2) * 2)[0]
    prologue = b[base + entry:base + entry + 12]
    assert prologue[6:10] == bytes.fromhex('c706b59c')
    rid = unpack_from('<H', prologue, 10)[0]
    name = assets[rid]
    assert name.startswith('FACE\\F') and name.endswith('.DAT')
    art[str(entrant)] = name[5:-4]
assert art == json.loads((root / 'rng/martial-portraits.json').read_text(encoding='utf-8'))
print('All 17 native opponent portrait selections matched.')

# First six isolated player idle draws, before introducing a battle visual clock.
from struct import unpack
from unicorn.x86_const import UC_X86_REG_IP, UC_X86_REG_SP

motion = oracle.Oracle(120)
draws = []
def observe(vm, address, size, _):
    ip = address - oracle.CODE
    if ip == 0x2F6B:
        sp = vm.reg_read(UC_X86_REG_SP)
        draws.append(list(unpack('<4H', vm.mem_read(oracle.STACK + sp, 8))))
    if ip in (0x26F6, 0x2F6B):
        # Isolate the player's draw sequence from the external opponent setup and graphics routines.
        vm.reg_write(UC_X86_REG_IP, ip + 5)

motion.u.hook_add(UC_HOOK_CODE, observe)
motion.set(0x65AA, 1)
motion.set(0x9F60, 1)
motion.call(0x2642)
for _ in range(6):
    motion.call(0x2F0C, 0)
assert draws == [[1, 32, 97, k] for k in (0, 0, 1, 1, 0, 0)]
print('Native player idle draw sequence matched.')
