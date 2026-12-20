'use strict';
const a=require('node:assert/strict'),{dragonBountyGate:g,dragonBounty:b}=require('./dragon-bounty.cjs');
a.equal(g([0,0,2]),false);a.equal(g([2,1,2]),true);
a.throws(()=>b({flags:[2,2,2]}));
const all=b({flags:[1,1,1],warrior:700,magic:535,gold:400});
a.deepEqual([all.flags,all.pay,all.gold,all.warrior,all.magic,all.visits],[[2,2,2],5500,5900,790,535,1]);
const next=b({flags:[2,1,0],warrior:700,magic:535,gold:99910,martialMarks:0,magicMarks:2,visits:1});
a.deepEqual([next.flags,next.pay,next.gold,next.warrior,next.magic,next.visits],[[2,2,0],1500,99999,700,565,2]);
a.equal(b({flags:[1,0,0],warrior:100,magic:100,gold:0}).kind,1);
