'''Isolated encounter and settlement for East event 29; not the combat loop.'''
import importlib
import itertools
import json
import os
from pathlib import Path
from struct import pack, unpack
import subprocess
import sys

root=Path(__file__).resolve().parents[1]
study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study))
os.chdir(study)
n=importlib.import_module('calendar-oracle')
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import UC_X86_REG_IP,UC_X86_REG_SP

guest=n.Oracle(71)
wallet=n.Oracle(119)
addr,length,_=n.seg[1]
wallet.u.mem_write(0x50000,n.b[addr:addr+length])
for pos,t,f,m,val in n.reloc(119):
    if (t,f,m)==(3,0,1) and val in (902,956):
        wallet.u.mem_write(n.CODE+pos,pack('<HH',val,0x5000))
calls={pos-1:(m,val) for pos,t,f,m,val in n.reloc(71) if (t,f)==(3,0)
       and pos and n.b[n.seg[71][0]+pos-1]==0x9a}
profile_fields=(0x9cc3,0x9cc5,0x9cc7,0x9cc9,0x9ccf,0x9cd1,0x9cd3,0x9cd5,0x9cd7,0x9cd9,
                0x9cdb,0x9cdd,0x9cdf,0x6300,0x6302,0x9ce9,0x9ceb,0x9cb9,0x6304,0x6308,0x630c,0x6310)
def control(vm,address,size,_):
    ip=address-n.CODE
    if ip==0x71d:  # Native combat result is injected here; no combat is claimed.
        sp=vm.reg_read(UC_X86_REG_SP)
        guest.set(0x9c93,status)
        vm.reg_write(UC_X86_REG_SP,sp+2)
        vm.reg_write(UC_X86_REG_IP,ip+3)
        return
    if size!=5 or vm.mem_read(address,1)[0]!=0x9a:
        return
    target=calls.get(ip)
    if not target or target[0]==71:
        return
    args=unpack('<5H',vm.mem_read(n.STACK+vm.reg_read(UC_X86_REG_SP),10))
    if target==(119,0xfb9):
        wallet.call(0xfb9,args[0])
    if ip==0x317:
        guest.set(0x789d,0 if choice=='spare' else 1)
    if ip==0xbca:
        draws.append(args[0])
        guest.set(0x7c93,100)
    if ip==0xcc9:
        items.append(args[0])
    if ip==0x56b:
        guest.set(0x7861,direction)
    if ip==0x581:
        sidestep.append(args[4])
    vm.reg_write(UC_X86_REG_IP,ip+5)
guest.u.hook_add(UC_HOOK_CODE,control)

profiles=[]
offices=(0x8ab9,0x8abb,0x8abd)
for flags in itertools.product([0,1],repeat=3):
    for offset,value in zip(offices,flags):guest.set(offset,value)
    guest.call(0x1d66)
    index=guest.get(0x9cb3)
    profiles.append([flags,dict(stage=index,words=[guest.get(o) for o in profile_fields] if index else None)])
rows=[]
for stage,region,case,bag,butler,wallet_gold,direction in itertools.product(
    (1,2,3),range(4),[('spare',0),*(('fight',i) for i in range(1,5))],(49,50),(0,99),(400,99999),(0,4)
):
    choice,status=case
    flags=[int(i<stage-1) for i in range(3)]
    for offset,value in zip(offices,flags):guest.set(offset,value)
    for offset,value in [(0x7863,region),(0x8a21,1),(0x8b4f,0),(0x7e85,bag),(0x7e87,50),(0x8a67,butler),(0x7d2b,99)]:
        guest.set(offset,value)
    wallet.set(0x7d59,wallet_gold&65535)
    wallet.set(0x7d5b,wallet_gold>>16)
    draws,items,sidestep=[],[],[]
    guest.set(0x8b5f,8);guest.set(0x8b61,3)
    route=guest.call(0xab)
    assert (guest.get(0x8b5f),guest.get(0x8b61))==(8,3)
    newly=[i+1 for i,o in enumerate(offices) if not flags[i] and guest.get(o)]
    assert len(newly)<=1 and len(items)<=1 and len(sidestep)<=1
    args=dict(choice=choice,status=status,region=region,gold=wallet_gold,bag=bag,butler=butler,encounters=1,direction=direction)
    expected=dict(gold=wallet.get(0x7d59)+(wallet.get(0x7d5b)<<16),item=items[0] if items else 0,draws=draws,
          butler=guest.get(0x8a67),marked=newly[0] if newly else 0,encounters=guest.get(0x8a21),
          tripLock=bool(guest.get(0x8b4f)),route=route,sidestep=sidestep[0] if sidestep else 0)
    rows.append([stage,args,expected])

js='''
const a=require('node:assert/strict');
const {eastDragonProfile:p,eastDragonSettlement:s}=require('./rng/east-dragons-study.cjs');
const [profiles,rows]=JSON.parse(require('fs').readFileSync(0,'utf8'));
for(const [input,result] of profiles)a.deepEqual(p(...input),result);
for(const [stage,input,result] of rows)a.deepEqual(s(stage,input),result,JSON.stringify([stage,input]));
console.log(profiles.length+' original profiles/flags; '+rows.length+' original scene outcomes matched.');
'''
subprocess.run(['node','-e',js],cwd=root,input=json.dumps([profiles,rows]),text=True,check=True)
