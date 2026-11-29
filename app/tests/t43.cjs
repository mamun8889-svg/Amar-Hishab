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
await p.reload();await w(1500);await p.goto(p.url().split('#')[0]+'#/home');await w(1200);
const h=await p.locator('.insc').innerText();console.log(h.replace(/\n/g,'|'));
const seen=new Set();for(let k=0;k<8;k++){seen.add((await p.locator('.insc .ins-h').innerText()));await p.evaluate(()=>{});await p.locator('.insc').click({position:{x:5,y:5}}).catch(()=>{});await w(10);await p.evaluate(()=>{window.__INS.i=(window.__INS.i+1)%window.__INS.list.length;document.querySelector('.insw').innerHTML=document.querySelector('.insw').innerHTML});await p.reload();await w(400);}
const kinds=await p.evaluate(()=>window.__INS.list.map(x=>x.d&&x.d.k+':'+x.title));console.log(kinds);
T('smart items on home card',kinds.some(k=>k.startsWith('smart:')));
T('forecast item present',kinds.some(k=>k.includes('ব্যালেন্স')));
T('anomaly item present',kinds.some(k=>k.startsWith('smart:')&&k.includes('বাজার')));
T('goal item present',kinds.some(k=>k.includes('হজ্জ')));
await p.evaluate(()=>{window.__INS.i=window.__INS.list.findIndex(x=>x.d&&x.d.k==='smart');});await p.goto(p.url().split('#')[0]+'#/home');await w(800);
await p.evaluate(()=>{const i=window.__INS.list.findIndex(x=>x.d&&x.d.k==='smart');window.__INS.i=i;document.querySelector('.insw').innerHTML=''});
await p.evaluate(()=>{const b=document.querySelector('.insb');});
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();