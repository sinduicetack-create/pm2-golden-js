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
