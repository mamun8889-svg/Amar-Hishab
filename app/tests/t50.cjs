const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:900}});await c.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
let pass=0,fail=0;const T=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);ok?pass++:fail++};const w=ms=>p.waitForTimeout(ms);
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1200);
await p.goto(p.url().split('#')[0]+'#/settings');await w(700);
await p.click('[data-g=gen]').catch(()=>{});await w(300);
T('email option visible',(await p.locator('body').innerText()).includes('ইমেইল দিয়ে লগইন করুন'));
await p.click('[data-act=chem]');await w(400);
await p.fill('#sheetRoot input >> nth=0','bad-email');await p.fill('#sheetRoot input >> nth=1','pass1234');await p.click('#sheetRoot [data-ok], #sheetRoot button[type=submit]');await w(500);
T('invalid email rejected',(await p.locator('#sheetRoot').innerText()).includes('সঠিক ইমেইল'));
await p.fill('#sheetRoot input >> nth=0','mamun@example.com');await p.fill('#sheetRoot input >> nth=1','wrongpass');await p.click('#sheetRoot [data-ok], #sheetRoot button[type=submit]');await w(500);
T('wrong password rejected',(await p.locator('#sheetRoot').innerText()).includes('পাসওয়ার্ড ভুল'));
await p.fill('#sheetRoot input >> nth=1','pass1234');await p.click('#sheetRoot [data-ok], #sheetRoot button[type=submit]');await w(700);
const keys=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('amar_hishab_local_v1')).acc));console.log(keys);
T('account re-keyed to email',keys.includes('mamun@example.com')&&!keys.some(k=>k.startsWith('tuser')));
// logout & login with email
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));L.session=null;localStorage.setItem(k,JSON.stringify(L))});await p.reload();await w(1200);
const j=await p.$$('input');await j[0].fill('mamun@example.com');await j[1].fill('pass1234');await p.click('button[type=submit]');await w(1200);
T('login with email works',await p.evaluate(()=>!!JSON.parse(localStorage.getItem('amar_hishab_local_v1')).session));
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();
