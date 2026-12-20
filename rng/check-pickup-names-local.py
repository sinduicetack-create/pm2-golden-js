"""Check the two consumable labels are the original shared pickup names."""
import os,sys
from pathlib import Path
study=Path(__file__).resolve().parents[2]/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
from ne import b,seg
for segment,pill,bomb in [(46,0xfd8,0x1016),(47,0xfda,0x1018),(48,0xfd8,0x1016),(49,0x1096,0x10d4)]:
    base=seg[segment][0]
    for p,name in [(pill,'快癒丸'),(bomb,'雷火彈')]:
        begin=base+p
        assert b[begin:b.index(0,begin)].decode('cp950')==name
print('Eight original names verified for four regional pickup tables.')
