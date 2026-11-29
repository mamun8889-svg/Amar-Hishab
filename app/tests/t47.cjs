const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:900},deviceScaleFactor:2});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
await p.goto(p.url().split('#')[0]+'#/smart');await w(600);
T('empty state ok',(await p.locator('body').innerText()).includes('অন্তত একটি পূর্ণ মাসের'));
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const u=L.session;const now=new Date();const mk=(o,d)=>{const x=new Date(now.getFullYear(),now.getMonth()-o,d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};const tx={};let n=0;
for(let o=1;o<=3;o++){tx['i'+o]={type:'income',date:mk(o,1),amt:30000,cat:'বেতন',ts:++n};tx['r'+o]={type:'expense',date:mk(o,5),amt:5000,cat:'বাসা ভাড়া',recur:'month',item:'ভাড়া',ts:++n};for(let d=2;d<=28;d+=3)tx['e'+o+'_'+d]={type:'expense',date:mk(o,d),amt:600,cat:'বাজার',ts:++n};}
tx.big={type:'expense',date:mk(0,Math.max(1,now.getDate()-1)),amt:9000,cat:'বাজার',item:'অনেক বাজার',ts:++n};
for(let d=1;d<=now.getDate();d+=2)tx['c'+d]={type:'expense',date:mk(0,d),amt:900,cat:'বাজার',ts:++n};
L.docs['users/'+u+'/tx']=tx;L.docs['users/'+u+'/plan']={g1:{kind:'goal',name:'হজ্জ',target:100000,saved:20000,hist:[],createdAt:1}};localStorage.setItem(k,JSON.stringify(L))});
await p.reload();await w(1500);await p.goto(p.url().split('#')[0]+'#/smart');await w(700);

await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const u=L.session;const now=new Date();const d=(n)=>{const x=new Date(now);x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
L.docs['users/'+u+'/people']={p1:{name:'করিম',createdAt:1},p2:{name:'রহিম',createdAt:2}};
L.docs['users/'+u+'/ln']={l1:{pid:'p1',kind:'lend',amt:5000,date:d(60),ts:1},l2:{pid:'p1',kind:'repay_in',amt:1000,date:d(40),ts:2},l3:{pid:'p1',kind:'lend',amt:2000,date:d(5),ts:3},b1:{pid:'p2',kind:'borrow',amt:3000,date:d(10),ts:4}};
const g=L.docs['users/'+u+'/plan'];g.g1.due=(()=>{const x=new Date(now);x.setMonth(x.getMonth()+6);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')})();g.g1.hist=[{d:d(70),a:10000},{d:d(35),a:5000},{d:d(3),a:5000}];g.g1.saved=20000;
L.docs['users/'+u+'/plan'].g2={kind:'goal',name:'পূর্ণ লক্ষ্য',target:1000,saved:1000,hist:[],createdAt:2};
localStorage.setItem(k,JSON.stringify(L))});
await p.reload();await w(1500);await p.goto(p.url().split('#')[0]+'#/smart');await w(800);
const all=async()=>await p.locator('body').innerText();
for(const k of ['goal','debt','fund','ins','wif','recs'])await p.click('[data-sec='+k+'] .smhd');await w(300);
const t=await all();console.log(t.slice(t.indexOf('লক্ষ্য ও সঞ্চয়'),t.indexOf('লক্ষ্য ও সঞ্চয়')+900).replace(/\n/g,'|'));
T('goal card with progress/ETA',(await p.locator('.smgc').count())===2&&t.includes('মাস')&&t.includes('দিন লাগতে পারে'));
T('goal due: required monthly',t.includes('সঞ্চয় দরকার')&&t.includes('লক্ষ্যের তারিখ'));
T('completed goal trophy',t.includes('লক্ষ্য পূরণ হয়েছে'));
T('goal buttons present',(await p.locator('.smgc [data-act=pl-dep]').count())===1&&(await p.locator('[data-sec=goal] [data-act=pl-gnew]').count())===1);
// debts: karim lent 5000, repaid 1000 (FIFO -> first lend left 4000, 60 days) + 2000 (5 days) => get 6000; give 3000
T('debt totals',t.includes('আমার পাওনা')&&t.includes('৳৬,০০০')&&t.includes('৳৩,০০০'));
T('old receivable (60 days) flagged',t.includes('৩০ দিনের বেশি পুরোনো'));
T('forecast with receivable',t.includes('সবটা ফেরত পেলে'));
// funds
T('fund section shows separation note',t.includes('প্রতিটি ফান্ড আলাদা হিসাব'));
// simulator
await p.fill('#smw_amt','৫০০০');await w(300);const so=await p.locator('#sm_simout').innerText();console.log(so.replace(/\n/g,'|').slice(0,400));
T('sim result rows',so.includes('৭ দিন পর')&&so.includes('৯০ দিন পর')&&so.includes('৬ মাসে'));
const pa=await p.locator('#sm_simout path').nth(1).getAttribute('d');await p.click('[data-act=sm-wi][data-v=once]');await w(250);const pb=await p.locator('#sm_simout path').nth(1).getAttribute('d');T('chart changes with mode',pa!==pb);
await p.click('[data-act=sm-wi][data-v=inc]');await w(200);T('income mode note',(await p.locator('#sm_simout').innerText()).includes('এই আয় যোগ হলে'));
await p.fill('#smw_amt','');await w(200);T('empty amount prompt',(await p.locator('#sm_simout').innerText()).includes('একটি পরিমাণ লিখুন'));
// insights, recs
T('AI insights present',(await p.locator('[data-sec=ins] .smbr').count())>=1);
T('recommendations with priority',(await p.locator('[data-sec=recs] .smbr').count())>=1&&/জরুরি|গুরুত্বপূর্ণ|সাধারণ|ইতিবাচক/.test(await p.locator('[data-sec=recs]').innerText()));
await p.screenshot({path:'/tmp/sm7.png',fullPage:true});
// goal form has due select
await p.click('[data-sec=goal] [data-act=pl-gnew]');await w(500);const hasDue=await p.locator('#sheetRoot select').count();T('goal form has due select',hasDue>=1&&(await p.locator('#sheetRoot').innerText()).includes('লক্ষ্যের তারিখ'));
const ins=await p.$$('#sheetRoot input');await ins[0].fill('নতুন লক্ষ্য');await ins[1].fill('60000');await p.selectOption('#sheetRoot select','6');await p.click('#sheetRoot [data-ok], #sheetRoot button[type=submit]');await w(700);
const due=await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const g=Object.values(L.docs['users/'+L.session+'/plan']).find(x=>x.name==='নতুন লক্ষ্য');return g&&g.due});console.log('due',due);T('goal saved with due date ~6 months',!!due&&/^\d{4}-\d\d-\d\d$/.test(due));
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();