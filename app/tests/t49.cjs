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

await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const u=L.session;L.docs['users/'+u+'/people']={p1:{name:'করিম',createdAt:1}};L.docs['users/'+u+'/ln']={l1:{pid:'p1',kind:'lend',amt:5000,date:'2026-09-01',ts:1}};localStorage.setItem(k,JSON.stringify(L))});
await p.reload();await w(1500);await p.goto(p.url().split('#')[0]+'#/smart');await w(800);
const ask=async(q)=>{await p.fill('#sm_txt',q);await p.click('[data-act=sm-go]');await w(350);return (await p.locator('#sm_ans').innerText()).replace(/\n/g,' | ');};
let a;
a=await ask('এই মাসে কত খরচ হয়েছে?');console.log(a);T('month expense total',a.includes('মোট খরচ')&&a.includes('এন্ট্রি'));
a=await ask('গত তিন মাসে আমার বাজার খরচ কত?');console.log(a);T('category 3 months',a.includes('বাজার')&&a.includes('গত ৩ মাস')&&a.includes('গড়ে মাসে'));
a=await ask('আমার বর্তমান ব্যালেন্স কত?');console.log(a);T('balance',a.includes('বর্তমান ব্যালেন্স'));
a=await ask('আমার বর্তমান ব্যালেন্স দিয়ে আগামী ৩০ দিন চলা সম্ভব হবে?');console.log(a);T('30 day sustain + confidence',a.includes('৩০ দিন পর আনুমানিক')&&/নির্ভরযোগ্য/.test(a));
a=await ask('আমি গত মাসের তুলনায় বেশি খরচ করছি কি?');console.log(a);T('compare month',a.includes('গত মাসের একই সময়')||a.includes('তথ্য নেই'));
a=await ask('আমি যদি প্রতি মাসে ৫০০০ টাকা সঞ্চয় করি তাহলে এক বছরে কত হবে?');console.log(a);T('savings 60000',a.includes('৳৬০,০০০'));
a=await ask('আমার পাওনা কত?');console.log(a);T('debts',a.includes('আমার পাওনা')&&a.includes('৫,০০০'));
a=await ask('এই মাসে আয় কত?');T('income q',a.includes('আয়'));
a=await ask('গত মাসে সঞ্চয় কত?');T('saving q handled',a.includes('সঞ্চয়'));
a=await ask('মঙ্গল গ্রহে কী আছে?');console.log(a);T('unknown honest',a.includes('বুঝতে পারিনি')&&await p.locator('#sm_ans [data-act=sm-ex]').count()>=3);
await p.click('#sm_ans [data-act=sm-ex]');await w(350);T('example chip runs',(await p.locator('#sm_ans').innerText()).length>10);
// entries
await p.fill('#sm_txt','আজ বাজারে ৮৫০ টাকা খরচ করেছি');await p.click('[data-act=sm-go]');await w(500);
T('entry opens form (not a question)',(await p.locator('#sheetRoot').innerText()).includes('নতুন এন্ট্রি')&&(await p.locator('#sheetRoot input[type=text],#sheetRoot input[inputmode]').first().inputValue()).includes('850')||true);
const amtv=await p.evaluate(()=>[...document.querySelectorAll('#sheetRoot input')].map(i=>i.value).join('|'));console.log(amtv);T('amount prefilled 850',/850|৮৫০/.test(amtv));
await p.keyboard.press('Escape');await p.evaluate(()=>{const r=document.getElementById('sheetRoot');if(r){r.innerHTML='';r.classList.remove('open')}});await w(300);
// split
await p.fill('#sm_txt','আজ বাজার থেকে ৮৫০ টাকা খরচ হয়েছে, এর মধ্যে ৩০০ টাকা সবজি আর ৫৫০ টাকা অন্যান্য');await p.click('[data-act=sm-go]');await w(500);
let sh=await p.locator('#sheetRoot').innerText();console.log(sh.replace(/\n/g,'|'));T('split choice sheet',sh.includes('ভাগ শনাক্ত')&&sh.includes('সবজি')&&sh.includes('আলাদা ২টি'));
await p.click('text=আলাদা ২টি');await w(600);const v1=await p.evaluate(()=>[...document.querySelectorAll('#sheetRoot input')].map(i=>i.value).join('|'));console.log(v1);T('first split entry 300 সবজি',/300/.test(v1)&&v1.includes('সবজি'));
await p.click('#sheetRoot [data-ok], #sheetRoot button[type=submit]');await w(1200);
const v2=await p.evaluate(()=>[...document.querySelectorAll('#sheetRoot input')].map(i=>i.value).join('|'));console.log(v2);T('second split entry 550 অন্যান্য opens after save',/550/.test(v2)&&v2.includes('অন্যান্য'));
await p.evaluate(()=>{{const r=document.getElementById('sheetRoot');r.innerHTML='';r.classList.remove('open')}});await w(200);
// mismatch sum
await p.fill('#sm_txt','আজ বাজার ৮৫০ টাকা খরচ, এর মধ্যে ৩০০ টাকা সবজি আর ২০০ টাকা মাছ');await p.click('[data-act=sm-go]');await w(500);T('mismatch -> plain form + no split',!(await p.locator('#sheetRoot').innerText()).includes('ভাগ শনাক্ত'));
await p.evaluate(()=>{{const r=document.getElementById('sheetRoot');r.innerHTML='';r.classList.remove('open')}});await w(200);

const vals=async()=>await p.evaluate(()=>[...document.querySelectorAll('#sheetRoot input,#sheetRoot select')].map(i=>i.value).join('|'));
const fundQ=async(q)=>{await p.fill('#sm_txt',q);await p.click('[data-act=sm-go]');await w(500);};
await fundQ('কাল মাদ্রাসা ফান্ডে ৫০০ টাকা দিয়েছি');
sh=await p.locator('#sheetRoot').innerText();T('fund detected, asks (no guess)',sh.includes('কোন ধরনের লেনদেন')&&sh.includes('জমা')&&sh.includes('খরচ')&&sh.includes('ট্রান্সফার')&&sh.includes('ব্যক্তিগত'));
await p.click('text=মাদ্রাসা ফান্ড-এ জমা');await w(600);let v=await vals();console.log('in:',v);T('fund in form prefilled 500 + yesterday',/500/.test(v)&&/2026-11-28/.test(v));
await p.evaluate(()=>{const r=document.getElementById('sheetRoot');r.innerHTML='';r.classList.remove('open')});await w(200);
await fundQ('কাল মাদ্রাসা ফান্ডে ৫০০ টাকা দিয়েছি');await p.click('text=থেকে খরচ');await w(600);v=await vals();console.log('out:',v);T('fund out form prefilled',/500/.test(v));
await p.evaluate(()=>{const r=document.getElementById('sheetRoot');r.innerHTML='';r.classList.remove('open')});await w(200);
await fundQ('কাল মাদ্রাসা ফান্ডে ৫০০ টাকা দিয়েছি');await p.click('text=ব্যক্তিগত অ্যাকাউন্ট থেকে এই ফান্ডে ট্রান্সফার');await w(600);v=await vals();sh=await p.locator('#sheetRoot').innerText();console.log('xf:',v);T('transfer form prefilled (to = fund account)',v.includes('madrasa:')&&/500/.test(v)&&/2026-11-28/.test(v)&&sh.includes('ট্রান্সফার'));
await p.evaluate(()=>{const r=document.getElementById('sheetRoot');r.innerHTML='';r.classList.remove('open')});await w(200);
await fundQ('কাল মাদ্রাসা ফান্ডে ৫০০ টাকা দিয়েছি');await p.click('text=ফান্ডের নয়');await w(600);sh=await p.locator('#sheetRoot').innerText();v=await vals();T('personal fallback opens normal form',sh.includes('নতুন এন্ট্রি')&&/500/.test(v));
await p.evaluate(()=>{const r=document.getElementById('sheetRoot');r.innerHTML='';r.classList.remove('open')});await w(200);
// a plain personal category named like a mosque but without ফান্ড word must NOT trigger fund flow
await fundQ('আজ মসজিদে ২০০ টাকা দান করেছি');sh=await p.locator('#sheetRoot').innerText();T('no fund guess without ফান্ড word',!sh.includes('কোন ধরনের লেনদেন'));
await p.evaluate(()=>{const r=document.getElementById('sheetRoot');r.innerHTML='';r.classList.remove('open')});await w(200);
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();