'use strict';
// Match guest word stores and signed reads; choose the width at the original instruction.
const u16 = value => value & 0xffff;
const i16 = value => (value << 16) >> 16;
const add16 = (a,b) => i16(i16(a)+i16(b));
const sub16 = (a,b) => i16(i16(a)-i16(b));
const clampSigned16 = (value,min,max) => Math.max(min,Math.min(max,i16(value)));
// 119:0F06 sign-extends each operand, multiplies as a signed doubleword
// and truncates division toward zero. Caller stores only the low result word.
const percentLong16 = (value,percent) => i16(Math.trunc(i16(value)*i16(percent)/100));
// 113:1E97 (wage tier) and 13:0E0C (martial variation) discard DX
// with CWD before dividing. This is intentionally not interchangeable.
const percentLow16 = (value,percent) => i16(Math.trunc(i16(i16(value)*i16(percent))/100));
module.exports={i16,u16,add16,sub16,clampSigned16,percentLong16,percentLow16};
