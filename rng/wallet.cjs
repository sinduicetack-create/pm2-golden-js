'use strict'
// Golden PM2 Win16 wallet primitives. Amount is a signed 16-bit word; balance
// is the signed result of 32-bit guest arithmetic. Read-only GNX stays separate.
function signedWalletBalance(value){
 if(!Number.isSafeInteger(value)||value< -2147483648||value>4294967295)throw RangeError('wallet balance word pair')
 return value|0
}
function signedWalletAmount(value){
 if(!Number.isSafeInteger(value)||value< -32768||value>65535)throw RangeError('wallet argument word')
 return value<<16>>16
}
function moveWallet(balance,amount,direction){
 return (signedWalletBalance(balance)+direction*signedWalletAmount(amount))|0
}
function creditWallet(balance,amount){return Math.min(99999,moveWallet(balance,amount,1))}
function debitWalletFloor(balance,amount){return Math.max(0,moveWallet(balance,amount,-1))}
function debitWalletRaw(balance,amount){return moveWallet(balance,amount,-1)}
module.exports={creditWallet,debitWalletFloor,debitWalletRaw}
