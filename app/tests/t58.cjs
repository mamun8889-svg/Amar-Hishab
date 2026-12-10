const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true;localStorage.setItem('ah_cover',JSON.stringify({lang:'ar',m:'hold'}))});await p.route(/fonts\.g/,r=>r.abort());
let pass=0,fail=0;const T=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);ok?pass++:fail++};const w=ms=>p.waitForTimeout(ms);
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
const t0=await p.evaluate(()=>document.querySelector('.cvmt')?.textContent);T('bundled quote shown',!!t0&&t0.length>3);
await p.goto(p.url().split('#')[0]+'#/admin');await w(800);
const has=await p.$('[data-act=q-new]');T('admin quote button',!!has);
if(has){await p.click('[data-act=q-new]');await w(500);
const d=new Date(),ymd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ids=await p.$$eval('#sheetRoot textarea, #sheetRoot input[type=text]',e=>e.map(x=>x.id));
const ta=await p.$$('#sheetRoot textarea');await ta[0].fill('<b>اختبار</b> نص');await ta[1].fill('পরীক্ষা অনুবাদ');
const tx=await p.$$('#sheetRoot input[type=text]');await tx[0].fill('সূত্র ১');await tx[2].fill(ymd);
await p.click('#sheetRoot button[type=submit]');await w(1500);
await p.goto(p.url().split('#')[0]+'#/home');await w(1500);
const t1=await p.evaluate(()=>document.querySelector('.cvmt')?.textContent);T('remote quote shown (escaped)',t1==='<b>اختبار</b> نص');
T('no html injected',await p.evaluate(()=>!document.querySelector('.cvmt b')));}
console.log(errs);console.log('[]',pass,fail);await b.close()})();
