const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:860}});await c.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true;window.__v=0;navigator.vibrate=()=>{window.__v++;return true}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let pass=0,fail=0;const T=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);ok?pass++:fail++};const w=ms=>p.waitForTimeout(ms);
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1500);
const base=p.url().split('#')[0];
T('search button in header',await p.locator('header.top a[href="#/search"]').count()===1);
await p.click('header.top a[href="#/search"]');await w(500);T('search page opens, no search btn there',p.url().includes('#/search')&&await p.locator('header.top a[href="#/search"]').count()===0);
const v0=await p.evaluate(()=>window.__v);await p.goto(base+'#/home');await w(400);await p.click('.bn2:has-text("হিসাব")');await w(300);const v1=await p.evaluate(()=>window.__v);T('haptic fires on tap',v1>v0);
T('pgin class on main',await p.locator('main.pgin').count()===1);
T('empty state has CTA',await p.locator('.empty3 [data-act=qa]').count()===1);
await p.click('.empty3 [data-act=qa]');await w(400);T('CTA opens quick-add',await p.locator('#sheetRoot [data-i]').count()===6);
await p.evaluate(()=>{const r=document.querySelector('#sheetRoot');r.innerHTML='';r.classList.remove('open')});
// haptic off
await p.goto(base+'#/settings');await w(500);if(!await p.locator('[data-act=pf][data-k=haptic]').count()){await p.click('[data-act=sg][data-g=look]');await w(300)}
await p.click('[data-act=pf][data-k=haptic][data-v=off]');await w(400);const v2=await p.evaluate(()=>window.__v);await p.click('.bn2 >> nth=0').catch(()=>{});await p.goto(base+'#/home').catch(()=>{});await w(300);await p.click('header.top a[href="#/search"]').catch(()=>{});await w(300);
const v3=await p.evaluate(()=>window.__v);T('haptic off stops vibration',v3===v2);
// count-up
await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const u='users/'+L.session+'/';L.docs[u+'tx']={a:{type:'income',amt:20000,date:new Date().toISOString().slice(0,8)+'01',cat:'বেতন',note:'',acc:'cash',ts:1}};localStorage.setItem('amar_hishab_local_v1',JSON.stringify(L))});
await p.reload();await w(120);const early=await p.locator('.ov3 b').allInnerTexts().catch(()=>[]);await w(1400);const late=await p.locator('.ov3 b').allInnerTexts();console.log(early.join(' / '),'=>',late.join(' / '));
T('final value correct',late.some(x=>x.includes('২০,০০০')));
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();
