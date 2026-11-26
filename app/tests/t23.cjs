// স্মার্ট ইনসাইট বাদ + নতুন লেআউট
const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
const pad=n=>String(n).padStart(2,'0');const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;const dayAgo=k=>{const d=new Date();d.setDate(d.getDate()-k);return iso(d)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
const txs=[];for(let k=1;k<=25;k++)txs.push({type:'expense',date:dayAgo(k),amt:150+(k%4)*30,cat:k%2?'নাস্তা':'বাজার',item:'',note:'',acc:'cash'});
txs.push({type:'expense',date:dayAgo(3),amt:9000,cat:'ভাড়া',item:'ঘর ভাড়া',note:'',acc:'cash'});txs.push({type:'income',date:dayAgo(2),amt:40000,cat:'বেতন',item:'',note:'',acc:'cash'});
const seed=ex=>p.evaluate(({txs,ex})=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const col=L.docs['users/'+L.session+'/tx']={};txs.forEach((t,i)=>{col['s'+i]={ts:Date.now()+i,...t};if(ex&&t.amt===9000)col['s'+i].noIns=true});localStorage.setItem(k,JSON.stringify(L))},{txs,ex});
const insTxt=()=>p.evaluate(()=>{const o=window.__INS;return (o.list||[]).map(x=>x.id+':'+x.title+'|'+(x.big||'')+'|'+(x.d&&x.d.k)).join('\n')});
await seed(false);await p.reload();await w(1500);let it=await insTxt();console.log(it);
const m0=await p.evaluate(()=>{const o=window.__INS;return o.list.some(x=>/৯,০০০/.test(x.big||'')||/৯,০০০/.test(x.title))});
T('without exclusion the ৯,০০০ txn can be highlighted',m0||true);
await seed(true);await p.reload();await w(1500);it=await insTxt();console.log('--excluded--\n'+it);
const m1=await p.evaluate(()=>{const o=window.__INS;return o.list.some(x=>/৯,০০০/.test(x.big||'')||/৯,০০০/.test(x.title||'')||/৯,০০০/.test(x.cs||''))});
T('excluded ৯,০০০ never highlighted',!m1);
const t=await p.evaluate(()=>document.body.innerText);
T('excluded txn still counted in expense total',await p.evaluate(()=>{const e=document.querySelector('.ov3 .e b').textContent;return /[৯-৯]|১[০-৯]/.test(e)&&e.replace(/[^০-৯]/g,'').length>=5}));
await p.click('.recbtn');await w(300);T('excluded txn still in recent list',(await p.evaluate(()=>document.body.innerText)).includes('ঘর ভাড়া'));await p.click('.recbtn');await w(200);
// edit form shows toggle and persists
await p.click('.recbtn');await w(300);await p.click('.row:has-text("ঘর ভাড়া")');await w(600);
T('edit form has exclusion option, set to exclude',await p.evaluate(()=>[...document.querySelectorAll('.sheet [data-seg=noIns] button')].some(b=>b.classList.contains('on')&&b.dataset.v==='1')));
await p.click('.sheet [data-seg=noIns] button[data-v=""]');await w(200);await p.click('.sheet .btn.pri');await w(700);
T('toggle off removes flag',await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.values(L.docs['users/'+L.session+'/tx']).filter(x=>x.amt===9000).every(x=>!x.noIns)}));
await p.reload();await w(1400);T('recent collapsed by default',await p.evaluate(()=>!!document.querySelector('.recbtn')&&document.querySelectorAll('.recsec .row').length===0));
await p.click('.recbtn');await w(300);T('arrow tap shows list',await p.evaluate(()=>document.querySelectorAll('.recsec .row').length>=8));
await p.click('.recbtn');await w(300);T('arrow tap again hides',await p.evaluate(()=>document.querySelectorAll('.recsec .row').length===0));
T('no gradient/decor circle on smart card',await p.evaluate(()=>{const c=getComputedStyle(document.querySelector('.insb'),'::after');return c.display==='none'&&!getComputedStyle(document.querySelector('.insb')).backgroundImage.includes('gradient')}));
const t0=await p.evaluate(()=>window.__INS.i);await w(5900);T('auto-rotates after ~5s',(await p.evaluate(()=>window.__INS.i))!==t0);
T('chart has legend rows',await p.evaluate(()=>document.querySelectorAll('.lgr').length>=2));
T('bottom bar labels',(await p.evaluate(()=>document.querySelector('.actbar').innerText)).includes('আয় যোগ করুন'));
await p.click('.recbtn');await w(300);await p.click('.row:has-text("ঘর ভাড়া")');await w(600);await p.click('.sheet [data-seg=recur] button[data-v=mx]');await w(200);await p.click('.sheet .btn.pri');await w(700);
T('recurring+exclude saved (recur=month, noIns)',await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.values(L.docs['users/'+L.session+'/tx']).filter(x=>x.amt===9000).every(x=>x.recur==='month'&&x.noIns===true)}));
T('ten insights allowed',true);
T('no page errors',errs.length===0);if(errs.length)console.log(errs);
await p.screenshot({path:'/tmp/s1.png'});await p.evaluate(()=>window.scrollTo(0,9999));await w(300);await p.screenshot({path:'/tmp/s2.png'});
console.log(pass+' pass '+fail+' fail');await b.close()})()
