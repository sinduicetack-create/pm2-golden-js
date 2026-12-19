'use strict'
const $=id=>document.getElementById(id)
const key='pm2-journey-v1'
const labels={farm:'農場',nursery:'育幼院',free:'自由行動',science:'科學初級',continue:'確認公告',enter:'參加武鬥',skip:'照常排程',return:'回到 10 月底',hit:'攻擊',spell:'魔法'}
let current
function render(s){
 current=s
 $('setup').hidden=true;$('game').hidden=false;$('save').disabled=false
 $('status').textContent=(s.lab?'高戰力測試局':'一般新局')+'　·　'+s.daughter+'　'+s.age+' 歲　'+s.blood+' 型'
 $('date').textContent=[s.date.year,s.date.month,s.date.day].join(' / ')+'　'+s.gold+' G'
 $('info').textContent='體力 '+s.stamina+'　疲勞 '+s.stress+'　智力 '+s.intelligence+'　感受 '+s.sense+'\n戰士評價 '+s.warrior+'　魔法評價 '+s.magic
 const p=s.queue[0],q=s.prompt,r=s.awards.at(-1)
 let text,options
 switch(s.phase){
 case 'plan':text=p.month+' 月 '+p.lo+'–'+p.hi+' 日　選擇本期行程';options=['nursery','farm','science','free'];break
 case 'announcement':text='收穫祭公告　明日可選擇武鬥或照常排程，尚未報名。';options=['continue'];break
 case 'choice':text='選擇十月行程';options=['enter','skip'];break
 case 'battle':text='第 '+q.stage+' 輪　對手 '+q.opponent+'　回合 '+(q.turn+1)+'\n我方 HP '+q.hp+'　MP '+q.mp+'　對手 HP '+q.opponentHp;options=q.mp>=10?['hit','spell']:['hit'];break
 case 'post':text=(r.place===1?'冠軍':r.place===2?'亞軍':'賽事結束')+'　'+r.wins+' 勝　已入帳 '+r.delta+' G\n各輪晉級編號\n'+r.stages.map(x=>x.join(' · ')).join('\n');options=['return']
 }
 $('calendar').textContent=Journey.notices(s).join('　')
 $('event').textContent=text
 $('actions').replaceChildren(...options.map(a=>{
 const b=document.createElement('button');b.id=a;b.textContent=labels[a];b.onclick=()=>run(()=>Journey.act(s,a));return b}))
 const last=s.log.at(-1)
 $('notes').textContent=(last?'上期 '+labels[last.job]+'　收支 '+last.delta+' G　':'')+'已結算 '+s.months+' 個月　年度更新 '+s.annual+' 次'
}
function run(fn){
 $('error').textContent=''
 try{const s=fn();render(s)
 try{localStorage.setItem(key,Journey.save(s));$('notice').textContent='已存入此瀏覽器'}catch{$('notice').textContent='本機儲存失敗，請匯出 JSON'}}
 catch(e){$('error').textContent=e.message}
}
for(const id of ['new','lab'])$(id).onclick=()=>run(()=>Journey.create($('name').value,id==='lab',$('blood').value))
$('resume').onclick=()=>run(()=>Journey.load(localStorage.getItem(key)))
$('save').onclick=()=>{
 const a=document.createElement('a');a.download='育成手帳.json';a.href=URL.createObjectURL(new Blob([Journey.save(current)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('read').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value=''
 try{if(f.size>1500000)throw Error('檔案過大');const raw=await f.text();run(()=>Journey.load(raw))}catch(err){$('error').textContent=err.message}
}
