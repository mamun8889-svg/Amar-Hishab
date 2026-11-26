const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
const pad=n=>String(n).padStart(2,'0');const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;const dayAgo=k=>{const d=new Date();d.setDate(d.getDate()-k);return iso(d)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
const mon=iso(new Date()).slice(0,7);
await p.evaluate(({dk})=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const col=L.docs['users/'+L.session+'/tx']={};for(let i=1;i<=12;i++){const n=new Date(),ym=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0');col['s'+i]={ts:Date.now()+i,type:'expense',date:ym+'-0'+Math.min(i,9),amt:400,cat:'বাজার',item:'',note:'',acc:'cash'}}
const lm=new Date();lm.setMonth(lm.getMonth()-1);lm.setDate(5);const ds=lm.getFullYear()+'-'+String(lm.getMonth()+1).padStart(2,'0')+'-05';col['r1']={ts:1,type:'expense',date:ds,amt:5000,cat:'ভাড়া',item:'ঘর ভাড়া',note:'',acc:'cash',recur:'month'};localStorage.setItem(k,JSON.stringify(L))},{});
await p.reload();await w(1500);
T('recurring prompt on home',(await p.evaluate(()=>document.querySelector('.rcsec')?.innerText||'')).includes('ঘর ভাড়া'));
await p.click('[data-act=rc-add]');await w(600);T('prefilled form opens, nothing auto-saved',await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.values(L.docs['users/'+L.session+'/tx']).length===13&&document.querySelector('.sheet #f_amt')?.value==='5000'}));
await p.click('.sheet .btn.pri');await w(800);T('saved then prompt gone',await p.evaluate(()=>!document.querySelector('.rcsec')));
await p.goto(p.url().split('#')[0]+'#/budget');await w(800);
T('budget empty state',(await p.evaluate(()=>document.body.innerText)).includes('বাজেট ঠিক করুন'));
await p.click('[data-act=pl-bud]');await w(500);await p.fill('.sheet #f_total','10000');await p.fill('.sheet #f_c0','1000');
await p.evaluate(()=>{const i=[...document.querySelectorAll('.sheet input')].find(x=>/f_c/.test(x.id)&&x.id!=='f_c0');});
await p.click('.sheet .btn.pri');await w(800);
T('budget saved + progress shown',await p.evaluate(()=>!!document.querySelector('.plb')&&document.body.innerText.includes('মোট ব্যয়')));
T('budget doc stored',await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const d=L.docs['users/'+L.session+'/plan'];return d&&d.budget&&d.budget.total===10000}));
await p.click('[data-act=pl-gnew]');await w(500);await p.fill('.sheet #f_name','হজ্জ');await p.fill('.sheet #f_target','100000');await p.click('.sheet .btn.pri');await w(800);
T('goal card',(await p.evaluate(()=>document.querySelector('.plg')?.innerText||'')).includes('হজ্জ'));
await p.click('[data-act=pl-dep]');await w(500);await p.fill('.sheet #f_amt','5000');await p.click('.sheet .btn.pri');await w(800);
T('deposit updates saved 5%',await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.values(L.docs['users/'+L.session+'/plan']).some(x=>x.kind==='goal'&&x.saved===5000)}));
T('deposit does not change transactions',await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.keys(L.docs['users/'+L.session+'/tx']).length===14}));
await p.goto(p.url().split('#')[0]+'#/home');await w(1500);
console.log(await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return JSON.stringify(L.docs['users/'+L.session+'/plan'])+' tx='+Object.values(L.docs['users/'+L.session+'/tx']).map(t=>t.date+':'+t.amt).slice(-4)}));const it=await p.evaluate(()=>window.__INS.list.map(x=>x.id+':'+x.title).join('\n'));console.log(it);
T('budget insight present (total over/near)',/^b[owf]/m.test(it));
T('no page errors',errs.length===0);if(errs.length)console.log(errs);
console.log(pass+' pass '+fail+' fail');await b.close()})()
