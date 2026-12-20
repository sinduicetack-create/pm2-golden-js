'use strict';
const a=require('node:assert/strict'),{southSecondaryPool:p,southSecondary:f}=require('./south-secondary.cjs');
a.deepEqual(p(61,35),[]);a.deepEqual(p(61,36),[1]);
a.deepEqual(p(123,129),[2,1]);a.deepEqual(p(141,129),[23,1]);
a.deepEqual(p(20,91),[13,22,1]);a.deepEqual(p(20,91,-1),[13,24,22]);
a.deepEqual(p(140,110,0xffff),[25,24]);
a.equal(f({x:20,y:91},n=>(a.equal(n,3),2)),22);
a.equal(f({x:20,y:91,blocked:true},()=>a.fail('blocked')),0);
a.equal(f({x:61,y:35},()=>a.fail('empty')),0);
