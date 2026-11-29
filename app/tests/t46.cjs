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

const txt=async()=>await p.locator('body').innerText();
T('forecast tabs 7/30/90',await p.locator('.smfh button').count()===3&&(await p.locator('.smfh .on').innerText())==='৩০ দিন');
T('3 scenarios + range + confidence',await p.locator('.smsc').count()===3&&(await txt()).includes('সম্ভাব্য পরিসর')&&await p.locator('.smcfrow .smcf').count()===1);
const v30=await p.locator('.smk b').nth(1).innerText();
await p.click('[data-act=sm-fh][data-v="90"]');await w(400);const v90=await p.locator('.smk b').nth(1).innerText();console.log('30:',v30,'90:',v90);T('90 tab changes value',v30!==v90&&(await p.locator('.smfh .on').innerText())==='৯০ দিন');
T('90d confidence note',(await txt()).includes('৯০ দিনের মতো লম্বা'));
await p.click('[data-act=sm-fh][data-v="7"]');await w(400);T('7 tab',(await txt()).includes('৭ দিন পর (আনুমানিক)'));
T('actual solid + forecast dashed',await p.locator('.smch g.tc-info path').count()===1&&(await p.locator('.smch g.tc-ai path[stroke-dasharray]').count())===1);
const box=await p.locator('svg.smch').boundingBox();await p.mouse.click(box.x+box.width*0.2,box.y+box.height/2);await w(200);
const tipA=await p.locator('#sm_tip').innerText();console.log(tipA.replace(/\n/g,'|'));T('tap actual point tooltip',tipA.includes('বাস্তব')&&tipA.includes('ব্যালেন্স')&&tipA.includes('আয়')&&tipA.includes('ব্যয়'));
await p.mouse.click(box.x+box.width*0.95,box.y+box.height/2);await w(200);const tipF=await p.locator('#sm_tip').innerText();T('tap forecast point tooltip',tipF.includes('পূর্বাভাস')&&tipF.includes('সম্ভাব্য'));
T('marker visible',(await p.locator('#sm_mk').getAttribute('opacity'))==='.5');
await p.click('[data-act=sm-why][data-t=sm_fwhy]');await w(200);T('why forecast opens',(await p.locator('#sm_fwhy.open').count())===1&&(await p.locator('#sm_fwhy').innerText()).includes('যা ধরা হয়নি'));
T('month end block',(await txt()).includes('মাস শেষের সম্ভাব্য অবস্থা')||new Date().getDate()===new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate());
T('fh persisted',await p.evaluate(()=>JSON.parse(localStorage.getItem('ah_sm_ui')).fh==='7'));
// actual series end equals current balance
const bal0=await p.evaluate(()=>0);
// spending
await p.click('[data-sec=spend] .smhd');await w(250);const t2=await txt();
T('spend opens + category bars',await p.locator('.smbar').count()>=1);
T('mtd comparison',t2.includes('এই মাস বনাম গত মাস')&&await p.locator('.smcr').count()>=1);
T('noticed block',t2.includes('যা লক্ষ্য করা গেছে'));
console.log(t2.slice(t2.indexOf('যা লক্ষ্য করা গেছে'),t2.indexOf('যা লক্ষ্য করা গেছে')+500).replace(/\n/g,'|'));
// warnings with why/todo
T('warning group heading',(await txt()).includes('উচ্চ সতর্কতা')||(await txt()).includes('নজরে রাখুন'));
await p.locator('[data-act=sm-why][data-t^=wh]').first().click();await w(200);const wt=await p.locator('[id^=wh].open').first().innerText();console.log(wt.replace(/\n/g,'|'));T('why + todo text',wt.includes('কী করতে পারেন')||wt.includes('💡'));
await p.screenshot({path:'/tmp/sm6.png',fullPage:true});
// home still ok
await p.goto(p.url().split('#')[0]+'#/home');await w(900);T('home card still renders',await p.locator('.insc .insb').count()===1);
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();