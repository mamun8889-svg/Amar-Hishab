const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:860}});await c.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});const p=await c.newPage();await p.clock.install({time:new Date('2026-11-20T10:00:00')});const errs=[];p.on('pageerror',e=>errs.push(e.message));
let pass=0,fail=0;const T=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);ok?pass++:fail++};const w=ms=>p.waitForTimeout(ms);
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1500);
const base=p.url().split('#')[0];
const order=()=>p.evaluate(()=>[...document.querySelectorAll('main > section, main > .skel')].map(e=>e.className.split(' ')[0]).join(','));
console.log('home order',await order());
T('smart card shown by default',await p.locator('.insc, .ins, #insCard, [data-act=ins-open]').count()>0);
await p.goto(base+'#/settings');await w(600);await p.click('[data-act=sg][data-g=look]');await w(500);
const rows=await p.locator('.slist .srow b').allInnerTexts();console.log(rows.join(' | '));
T('6 dash rows + smart-card row',rows.length>=7&&rows.some(x=>x.includes('সাম্প্রতিক'))&&rows.some(x=>x.includes('নোট'))&&rows.some(x=>x.includes('বকেয়া')));
T('default order chart,due,notes,recent,loan,funds',['খাত','বকেয়া','আমার নোট','সাম্প্রতিক','ঋণ ও','ফান্ড'].every((k,q)=>rows[q+1].includes(k)));
// hide recent
const idx=rows.findIndex(x=>x.includes('সাম্প্রতিক'))-1;
await p.click('[data-act=dash-tg][data-i="'+idx+'"]');await w(400);
await p.goto(base+'#/home');await w(700);T('recent hidden on home',!(await p.locator('body').innerText()).includes('সাম্প্রতিক লেনদেন'));
// hide smart card
await p.goto(base+'#/settings');await w(500);if(!await p.locator('.slist').count()){await p.click('[data-act=sg][data-g=look]');await w(300)}await p.click('[data-act=ins-tg]');await w(400);
await p.goto(base+'#/home');await w(700);T('smart card hidden',!(await p.locator('body').innerText()).includes('স্মার্ট আর্থিক বিশ্লেষণ'));
// move notes up
await p.goto(base+'#/settings');await w(500);if(!await p.locator('.slist').count()){await p.click('[data-act=sg][data-g=look]');await w(300)}
const r2=await p.locator('.slist .srow b').allInnerTexts();const ni=r2.findIndex(x=>x.includes('আমার নোট'))-1;await p.click('[data-act=dash-up][data-i="'+ni+'"]');await w(300);
const r3=await p.locator('.slist .srow b').allInnerTexts();T('notes moved above due',r3.findIndex(x=>x.includes('আমার নোট'))<r3.findIndex(x=>x.includes('বকেয়া')));
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();
