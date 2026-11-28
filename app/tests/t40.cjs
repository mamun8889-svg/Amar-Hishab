const {chromium}=require('playwright');const fs=require('fs');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:900},acceptDownloads:true});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const u=L.session;const d=new Date().toISOString().slice(0,10);L.docs['users/'+u+'/tx']={a:{type:'expense',date:d,amt:50,cat:'খাবার',att:1,ts:1}};L.docs['users/'+u+'/att']={a:{img:'data:image/jpeg;base64,/9j/AAAA',ts:1}};localStorage.setItem(k,JSON.stringify(L))});
await p.reload();await w(1500);await p.goto(p.url().split('#')[0]+'#/settings');await w(600);await p.click('[data-act=sg][data-g=data]');await w(300);
const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=export]')]);const path=await d.path();const j=JSON.parse(fs.readFileSync(path,'utf8'));
T('backup has photo',j.photos&&j.photos.length===1&&j.photos[0].w==='p');
// wipe att and restore
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const u=L.session;delete L.docs['users/'+u+'/att'];localStorage.setItem(k,JSON.stringify(L))});
await p.setInputFiles('#file',path);await w(600);await p.click('#sheetRoot >> text=না — সরাসরি');await w(500);await p.click('#sheetRoot button:has-text("ফেরান")');await w(1500);
const has=await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.keys(L.docs['users/'+L.session+'/att']||{}).length});
T('photo restored',has===1);T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();
