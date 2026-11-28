// রিমাইন্ডার + নতুন হোম লেআউট
const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:360,height:780}});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true;window.__calls=[];window.Android={ready(){},pendingGo(){return localStorage.getItem('__pg')||''},remind(...a){window.__calls.push(['remind',...a]);return true},unremind(i){window.__calls.push(['un',i]);return true},askNotif(){window.__calls.push(['ask'])}}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
const txt=()=>p.evaluate(()=>document.body.innerText);let t=await txt();
T('header has date inline',await p.evaluate(()=>!!document.querySelector('.hbrand .bdt')&&document.querySelector('.hbrand .bdt').textContent.includes('আজ')));
T('no separate .hdate',await p.evaluate(()=>!document.querySelector('.hdate')));
T('order: insight → 3 cards → chart → notes → recent',await p.evaluate(()=>{const q=s=>document.querySelector(s);const a=q('.insc'),h=q('.chsec'),b=q('.ov3'),c=q('.ntsec'),r=q('.recsec');return a&&h&&b&&c&&r&&(a.compareDocumentPosition(b)&4)&&(b.compareDocumentPosition(h)&4)&&(h.compareDocumentPosition(c)&4)&&(c.compareDocumentPosition(r)&4)}));
T('3 summary cards in order হাতে/আয়/ব্যয়',await p.evaluate(()=>{const d=[...document.querySelectorAll('.ov3>div span')].map(x=>x.textContent);return d.length===3&&d[0].includes('বর্তমানে হাতে')&&d[1].includes('আয়')&&d[2].includes('ব্যয়')}));
T('3 cards same row & height',await p.evaluate(()=>{const r=[...document.querySelectorAll('.ov3>div')].map(x=>x.getBoundingClientRect());return r.length===3&&r.every(x=>Math.abs(x.top-r[0].top)<1&&Math.abs(x.height-r[0].height)<1)}));
T('no old balance card',await p.evaluate(()=>!document.querySelector('.hbal')));
// create note with reminder via composer
await p.click('.ntq button:has-text("বাজার")');await w(400);
await p.fill('.sheet input[type=text]','সাপ্তাহিক বাজার');await p.fill('.sheet textarea','চাল\nডাল');
await p.click('.seg[data-seg=rem] button[data-v=on]');await w(300);
T('reminder fields appear',await p.evaluate(()=>!!document.querySelector('#f_rt')&&!!document.querySelector('[data-datep]')&&document.querySelectorAll('[data-seg=rr] button').length===4));
// past time today → error
const today=await p.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
await p.evaluate(t=>{document.querySelector('#f_rd').value=t;document.querySelector('#f_rt').value='00:00'},today);
await p.click('.sheet .btn.pri');await w(400);
T('past once-reminder rejected',(await p.evaluate(()=>document.querySelector('.sheet .err')?.textContent||'')).includes('ভবিষ্যতের'));
const tm=new Date(Date.now()+864e5);const tmr=tm.getFullYear()+'-'+String(tm.getMonth()+1).padStart(2,'0')+'-'+String(tm.getDate()).padStart(2,'0');
await p.evaluate(t=>{document.querySelector('#f_rd').value=t;document.querySelector('#f_rt').value='18:30'},tmr);
await p.click('.sheet .btn.pri');await w(900);
t=await txt();T('home preview shows reminder tomorrow 06:30 PM',t.includes('আগামীকাল • ০৬:৩০ PM')&&t.includes('২টি আইটেম বাকি'));
const calls=await p.evaluate(()=>window.__calls);
const rc=calls.filter(c=>c[0]==='remind'&&c[1]!=='ah_monthend');T('native alarm scheduled once with go-hash & ms',rc.length>=1&&/^#\/note\//.test(rc[0][4])&&Math.abs(+rc[0][6]-new Date(tmr+'T18:30').getTime())<1000&&rc[0][5]===0);
await w(900);T('permission prompt shown',(await txt()).includes('নোটিফিকেশনের অনুমতি'));await p.click('.sheet .btn.pri, .sheet button:has-text("অনুমতি দিন")');await w(400);T('permission requested after tap',(await p.evaluate(()=>window.__calls)).some(c=>c[0]==='ask'));
const n1=rc.length;await p.evaluate(()=>location.hash='#/home');await w(300);await p.evaluate(()=>location.hash='#/notes');await w(300);T('no duplicate scheduling on re-render',(await p.evaluate(()=>window.__calls.filter(c=>c[0]==='remind'&&c[1]!=='ah_monthend').length))===n1);
// due-now + ack: write a past reminder directly
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const col=L.docs['users/'+L.session+'/notes'];const id=Object.keys(col)[0];col[id].rem={d:'2026-11-20',t:'09:00',rep:'once',ack:0};localStorage.setItem(k,JSON.stringify(L))});
await p.reload();await w(1500);t=await txt();T('due-now badge shown',t.includes('এখন করার সময়')&&!!(await p.$('.ntp.due')));
await p.click('.ntp.due');await w(900);await p.evaluate(()=>location.hash='#/home');await w(600);t=await txt();T('opening note clears badge',!t.includes('এখন করার সময়')&&t.includes('সময় পার হয়েছে'));
// repeat: daily in the past → next occurrence in future, scheduled with rep=1
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const col=L.docs['users/'+L.session+'/notes'];const id=Object.keys(col)[0];col[id].rem={d:'2026-11-01',t:'07:15',rep:'day',ack:Date.now()};localStorage.setItem(k,JSON.stringify(L));window.__calls.length=0});
await p.reload();await w(1500);const rc2=await p.evaluate(()=>window.__calls.filter(c=>c[0]==='remind'&&c[1]!=='ah_monthend'));
T('daily repeat scheduled for next future occurrence (rep=1)',rc2.length===1&&rc2[0][5]===1&&+rc2[0][6]>Date.now()&&+rc2[0][6]-Date.now()<=864e5+1000);
// disable reminder → unremind
await p.click('.ntp >> nth=0');await w(500);await p.click('[data-act=nt-menu]');await w(300);await p.click('.sheet button:has-text("রিমাইন্ডার পরিবর্তন")');await w(400);await p.click('.seg[data-seg=rem] button[data-v=off]');await w(200);await p.click('.sheet .btn.pri');await w(800);
T('reminder off → native alarm cancelled',await p.evaluate(()=>window.__calls.some(c=>c[0]==='un')));
// archive cancels; delete cancels
// notification tap → pendingGo opens note
const id=await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.keys(L.docs['users/'+L.session+'/notes'])[0]});
await p.evaluate(i=>{localStorage.setItem('__pg','#/note/'+i)},id);await p.reload();await w(1800);
T('notification tap opens that note',(await p.evaluate(()=>location.hash)).startsWith('#/note/'+id));
T('no page errors',errs.length===0);if(errs.length)console.log(errs);
console.log(pass+' pass '+fail+' fail');await b.close()})()
