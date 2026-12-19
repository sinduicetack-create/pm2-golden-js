'use strict'
const el=x=>document.getElementById(x),core=globalThis.PM2Core
let state, rand, log=[], blobUrl, identity
const seed=0x504d3202
function show(){
 el('game').hidden=false;el('girl').textContent=state.daughter+'・'+state.blood+' 型'
 const {year,month,day}=state.date
 el('stats').textContent=year+'/'+month+'/'+day+' ｜ '+state.age+' 歲 ｜ '+state.gold+'G ｜ 疲勞 '+state.stress+' ｜ 道德 '+state.moral+' ｜ 感受 '+state.sense
 el('next').disabled=el('finish').disabled=!state.plan;el('plan').disabled=!!state.plan||state.monthClosed
}
el('birth').onchange=()=>{el('customBirth').hidden=el('birth').value!=='custom'}
el('setup').onsubmit=e=>{e.preventDefault();try{
 const [birthMonth,birthDay]=el('birth').value==='custom'?[+el('bm').value,+el('bd').value]:el('birth').value.split('/').map(Number);
 identity={parent:el('parent').value,daughter:el('daughter').value,parentAge:+el('age').value,parentMonth:+el('pm').value,parentDay:+el('pd').value,birthMonth,birthDay,blood:el('blood').value}
 state=core.start(identity);rand=core.seeded(seed);log=[];el('days').replaceChildren();el('status').textContent='';show()
}catch(err){el('status').textContent=err.message}}
el('plan').onclick=()=>{const d=el('schedule');d.returnValue='cancel';d.showModal()}
el('schedule').onclose=()=>{if(el('schedule').returnValue==='plan'){({state}=core.replay(state,{type:'plan'},[]));show()}}
function displayOutcome(o){
 const li=document.createElement('li');li.textContent=o.month+'/'+o.day+'・'+o.result+(o.payout?'・入帳 '+o.payout+'G':'')+(o.monthClosed?'・月末結算':'');el('days').append(li)
}
function next(){
 const r=core.day(state,{type:'day'},rand);state=r.state;const o=r.outcome;log.push(o);displayOutcome(o);show()
}
el('next').onclick=next;el('finish').onclick=()=>{while(state.plan)next()}
el('export').onclick=()=>{
 const u=URL.createObjectURL(new Blob([JSON.stringify({format:'pm2-nursery-preview',version:1,identity,seed,scheduled:Boolean(state.plan||state.monthClosed),log,state},null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=u;a.download='PM2-nursery-preview.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)
}
el('saveFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
  if(f.size>32768)throw Error('存檔大小不符')
  const data=JSON.parse(await f.text())
  if(data.format!=='pm2-nursery-preview'||data.version!==1||data.seed!==seed||typeof data.scheduled!=='boolean'||!Array.isArray(data.log)||data.log.length>29||(!data.scheduled&&data.log.length))throw Error('不是這個試作版的存檔')
  let candidate=core.start(data.identity),candidateRand=core.seeded(seed)
  if(data.scheduled)candidate=core.replay(candidate,{type:'plan'},[]).state
  const days=[]
  for(const expected of data.log){
   const r=core.day(candidate,{type:'day'},candidateRand)
   if(!expected||Object.keys(r.outcome).some(k=>k==='month'&&!Object.hasOwn(expected,k)?false:JSON.stringify(r.outcome[k])!==JSON.stringify(expected[k])))throw Error('存檔重播結果不符')
   candidate=r.state;days.push(r.outcome)
  }
  state=candidate;rand=candidateRand;identity=data.identity;log=days
  el('days').replaceChildren();days.forEach(displayOutcome);el('status').textContent='已透過重播讀回進度。';show()
 }catch(err){el('status').textContent='無法匯入：'+err.message}
 finally{e.target.value=''}
}

const database=new Promise((res,rej)=>{const q=indexedDB.open('pm2-nursery-preview',1);q.onupgradeneeded=()=>q.result.createObjectStore('assets');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})
async function asset(mode,value){
 const db=await database
 return new Promise((resolve,reject)=>{
  const t=db.transaction('assets',mode==='get'?'readonly':'readwrite'),s=t.objectStore('assets')
  const r=mode==='get'?s.get('portrait'):mode==='put'?s.put(value,'portrait'):s.delete('portrait')
  t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)
 })
}
function showAsset(blob){
 if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null}
 const im=el('portrait')
 if(blob){blobUrl=URL.createObjectURL(blob);im.src=blobUrl}else im.removeAttribute('src')
 im.hidden=!blob;el('assetStatus').textContent=blob?'已從這個瀏覽器載入原版圖檔。':'尚未載入素材。'
}
async function importAsset(f){if(!f)return
 try{
  if(!/^f001[.]bmp$/i.test(f.name)||f.size!==11062)throw Error('請選擇黃金版 F001.bmp。')
  const head=new DataView(await f.slice(0,54).arrayBuffer())
  if(head.getUint16(0,false)!==0x424d||head.getUint32(2,true)!==f.size)throw Error('BMP 格式不符。')
  const blob=f.slice(0,f.size,'image/bmp'),u=URL.createObjectURL(blob)
  try{const probe=new Image();probe.src=u;await probe.decode()}finally{URL.revokeObjectURL(u)}
  await asset('put',blob);showAsset(blob)
 }catch(e){el('assetStatus').textContent=e.message||'無法保存素材。'}
}
el('file').onchange=e=>importAsset(e.target.files[0])
el('asset').ondragover=e=>e.preventDefault()
el('asset').ondrop=e=>{e.preventDefault();importAsset(e.dataTransfer.files[0])}
el('remove').onclick=async()=>{try{await asset('delete');showAsset(null)}catch{el('assetStatus').textContent='無法清除素材。'}}
asset('get').then(showAsset).catch(()=>{el('assetStatus').textContent='此瀏覽器無法使用本機素材儲存。'})

el('gnx').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
  if(f.size!==8192)throw Error('不是已確認版型的 GNX')
  const s=globalThis.PM2Core.readGoldenSave(new Uint8Array(await f.arrayBuffer()))
  const {year,month,day}=s.date
  el('gnxStatus').textContent=year+'/'+month+'/'+day+' ｜ '+s.age+' 歲 ｜ '+s.blood+' 型 ｜ '+s.gold+'G ｜ 道德 '+s.stats.moral+' ｜ 疲勞 '+s.stats.stress+'。僅預覽，未改動原檔或試作進度。'
 }catch(err){el('gnxStatus').textContent='無法辨識：'+err.message}
 finally{e.target.value=''}
}
