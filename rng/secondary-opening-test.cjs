'use strict';
const a=require('node:assert/strict'),{event1Opening:f,event1Choice:c}=require('./secondary-opening.cjs');
let calls=[];
const low=f(199,n=>(calls.push(n),1));
a.deepEqual(calls,[26,6,61,141,3,3,3,3]);
a.deepEqual(low.combat,[40,10,60,10]);a.equal(low.eligible,false);
const high=f(200,n=>n);
a.deepEqual(high.combat,[65,15,120,150]);a.equal(high.eligible,true);
a.deepEqual(high.pointers,[0x24f8,0x24fd,0x2504,0x252d,0x2580,0x25e7,0x2644,0x2675,0x2696]);
a.equal(f(0xffff,n=>1).eligible,false);

a.deepEqual(c(1,199,()=>a.fail('no draw for dialogue below threshold')),{path:'fight',hint:0xdd});
a.deepEqual(c(1,200,()=>80),{path:'leave',hint:0xad});
a.deepEqual(c(1,200,()=>81),{path:'leave',hint:0xb4});
a.deepEqual(c(2,50,()=>70),{path:'leave',hint:0x107});
a.deepEqual(c(2,50,()=>71),{path:'fight',hint:0x158});
a.deepEqual(c(3,50,()=>50),{path:'leave',hint:0x17a});
a.deepEqual(c(3,50,()=>51),{path:'retry',hint:0x1be});
a.deepEqual(c(3,150,()=>100),{path:'leave',hint:0x17a});
