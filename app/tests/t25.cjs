const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();p.on('console',m=>console.log('C',m.text().slice(0,200)));const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const col=L.docs['users/'+L.session+'/tx']={};const m=new Date().toISOString().slice(0,7);const N=%N%;for(let i=1;i<=N;i++)col['s'+i]={ts:i,type:i%9?'expense':'income',date:m+'-'+String(1+i%20).padStart(2,'0'),amt:100+i,cat:i%2?'বাজার':'নাস্তা',item:'আইটেম'+i,note:'',acc:'cash'};localStorage.setItem(k,JSON.stringify(L))});
await p.reload();await w(1200);await p.goto(p.url().split('#')[0]+'#/reports');await w(800);
const t0=Date.now();const [d1]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('[data-act=rp-pdf]')]);const f1=await d1.path();console.log('ms',Date.now()-t0);const fs=require('fs');const buf=fs.readFileSync(f1);
T('pdf header+eof',buf.slice(0,5).toString()==='%PDF-'&&buf.slice(-6).toString().includes('%%EOF'));T('pdf >1 page',/\/Count [2-9]/.test(buf.toString('latin1')));
fs.copyFileSync(f1,'/tmp/r.pdf');
const [d2]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('[data-act=rp-xlsx]')]);const b2=fs.readFileSync(await d2.path());T('xlsx zip',b2.slice(0,2).toString()==='PK');
T('no errors',errs.length===0);if(errs.length)console.log(errs);console.log(pass+' pass '+fail+' fail');await b.close()})()
