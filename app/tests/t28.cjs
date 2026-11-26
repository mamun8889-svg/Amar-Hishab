const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));const fs=require('fs');
const MODE=process.argv[2]||'year', DET=process.argv[3]==='1';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();p.on('console',m=>{if(/XLSXERR|PDFERR/.test(m.text()))console.log('C',m.text().slice(0,400))});const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const col=L.docs['users/'+L.session+'/tx']={};const cats=['বাজার','নাস্তা','বিদ্যুৎ বিল','পরিবারের জন্য','মেয়ের জন্য','যাতায়াত','চিকিৎসা'];let n=0;
for(let m=1;m<=11;m++){if(m===4)continue;for(let d=1;d<=24;d+=2){n++;const inc=d===1;col['s'+n]={ts:n,type:inc?'income':'expense',date:'2026-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'),amt:inc?45000+m*100:150+(n*37)%900,cat:inc?'বেতন':cats[n%7],item:'আইটেম'+n,note:'',acc:'cash'}}}localStorage.setItem(k,JSON.stringify(L))});
await p.reload();await w(1200);await p.goto(p.url().split('#')[0]+'#/reports');await w(800);
const act=MODE==='year'?'rp-xyear':MODE==='range'?'rp-xrange':'rp-xlsx';
if(MODE!=='month'){await p.click('[data-act='+act+']');await w(500);}
if(MODE==='year'&&DET){await p.click('button:has-text("বিস্তারিত লেনদেনসহ")');}
if(MODE==='range'){const dd=await p.$$('[data-datep]');console.log('datep',dd.length);}
const t0=Date.now();const [d1]=await Promise.all([p.waitForEvent('download',{timeout:120000}),(MODE==='month'?p.click('[data-act=rp-xlsx]'):p.click('button:has-text("Excel বানান")'))]);console.log('name',d1.suggestedFilename(),'ms',Date.now()-t0);
const buf=fs.readFileSync(await d1.path());T('pdf ok',buf.slice(0,2).toString()==='PK');fs.copyFileSync(await d1.path(),'/tmp/x_'+MODE+'.xlsx');
T('no errors',errs.length===0);if(errs.length)console.log(errs);console.log(pass+' pass '+fail+' fail');await b.close()})()
