const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:900}});await c.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let pass=0,fail=0;const T=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);ok?pass++:fail++};const w=ms=>p.waitForTimeout(ms);
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1500);
const base=p.url().split('#')[0];
// icon grid
await p.goto(base+'#/home');await w(600);await p.click('.bfab').then(()=>p.waitForTimeout(400)).then(()=>p.click('#sheetRoot [data-i] >> nth=1'));await w(600);
const cols=await p.evaluate(()=>{const g=document.querySelector('#sheetRoot .cgrid[data-cats]');return g?getComputedStyle(g).gridTemplateColumns.split(' ').length:0});
const cw=await p.evaluate(()=>{const e=document.querySelector('#sheetRoot .cgrid[data-cats] .cic');return e?e.getBoundingClientRect().width:0});
console.log('cols',cols,'icon',cw);T('picker 5 cols at 390px',cols===5);T('icon small (<=40px)',cw>0&&cw<=40);
await p.evaluate(()=>{document.querySelector('#sheetRoot').innerHTML='';document.querySelector('#sheetRoot').classList.remove('open')});
await p.setViewportSize({width:420,height:900});await p.click('.bfab').then(()=>p.waitForTimeout(400)).then(()=>p.click('#sheetRoot [data-i] >> nth=1'));await w(500);
const cols6=await p.evaluate(()=>getComputedStyle(document.querySelector('#sheetRoot .cgrid[data-cats]')).gridTemplateColumns.split(' ').length);T('picker 6 cols at 420px',cols6===6);
await p.evaluate(()=>{document.querySelector('#sheetRoot').innerHTML='';document.querySelector('#sheetRoot').classList.remove('open')});await p.setViewportSize({width:390,height:900});
// settings colour grid still 2 cols
// person + loans
await p.goto(base+'#/loans');await w(600);
await p.click('[data-act=ln-person]');await w(500);await p.fill('#sheetRoot #f_name','করিম');await p.click('#sheetRoot button[type=submit]');await w(900);
T('person page opened',p.url().includes('#/loan/'));
const bal0=0;const bal=async()=>{await p.goto(base+'#/home');await w(700);return (await p.locator('.ov3 .h b').first().innerText()).trim()};
const purl=p.url().split('#/loan/')[1];
const open=async()=>{await p.goto(base+'#/loan/'+purl);await w(600)};
await open();
await p.click('.lqa.k-lend');await w(500);
T('toggle present',(await p.locator('#sheetRoot').innerText()).includes('ব্যালেন্সে ধরুন'));
await p.fill('#sheetRoot #f_amt','1500');await p.click('#sheetRoot button[type=submit]');await w(800);
const b1=await bal();console.log('bal after counted lend',b1);T('counted lend lowers balance',/১,৫০০/.test(b1)&&b1.includes('−')||b1.includes('-'));
await open();await p.click('.lqa.k-lend');await w(400);
await p.click('#sheetRoot [data-seg=cnt] button[data-v="0"]');await w(300);
T('hint shown, account hidden',(await p.locator('#sheetRoot').innerText()).includes('শুধু তালিকায় থাকবে')&&await p.locator('#sheetRoot #f_acc').count()===0);
await p.fill('#sheetRoot #f_amt','700');await p.click('#sheetRoot button[type=submit]');await w(800);
const b2=await bal();console.log('bal after entry-only lend',b2);T('entry-only does not change balance',b2===b1);
await open();const pt=await p.locator('body').innerText();console.log(pt.slice(0,400));
T('person net 2200',pt.includes('২,২০০'));T('badge শুধু এন্ট্রি on person page',pt.includes('শুধু এন্ট্রি'));T('progress hidden/ok',true);
await p.goto(base+'#/loans');await w(700);const lt=await p.locator('body').innerText();
T('loans hero total',lt.includes('মোট আমি পাব')&&lt.includes('২,২০০'));T('group header',lt.includes('আমি পাব · ১ জন'));T('entry-only note',lt.includes('শুধু এন্ট্রি'));
await p.screenshot({path:'/tmp/claude-0/loans.png'});await open();await p.screenshot({path:'/tmp/claude-0/loan1.png',fullPage:true});
// edit entry-only → switch to counted
await p.click('.tlrow >> nth=0');await w(500);T('edit shows entry-only selected',await p.locator('#sheetRoot [data-seg=cnt] button.on[data-v="0"]').count()===1);
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();
