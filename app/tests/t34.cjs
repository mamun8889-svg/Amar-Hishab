const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
const buf=Buffer.from(await p.evaluate(()=>{const c=document.createElement('canvas');c.width=900;c.height=700;const x=c.getContext('2d');x.fillStyle='#a84';x.fillRect(0,0,900,700);return c.toDataURL('image/png').split(',')[1]}),'base64');
await p.goto(p.url().split('#')[0]+'#/fm/mosque');await w(900);
await p.locator('[data-act=fm-new][data-t=in]').first().click();await w(500);
T('fm photo field',await p.locator('[data-photo]').count()===1);
await p.fill('#f_amt','500');
await p.click('text=আরও তথ্য');await w(300);const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-ph=gal]')]);await fc.setFiles({name:'a.png',mimeType:'image/png',buffer:buf});await w(700);
await p.click('#sheetRoot button[type=submit]');await w(900);
const st=await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const u=L.session;return Object.keys(L.docs).filter(k=>k.includes('fm_mosque')).map(k=>k+':'+Object.keys(L.docs[k]).length+':'+JSON.stringify(Object.values(L.docs[k])[0]||{}).slice(0,60))});console.log(st);
T('fm att saved',st.some(s=>s.includes('att:1')));
await p.goto(p.url().split('#')[0]+'#/fm/mosque/tx');await w(800);
T('fm 📎',await p.locator('.atic').count()>=1);
if(await p.locator('.atic').count()){await p.locator('.atic').first().click();await w(500);T('fm viewer',await p.locator('.phbig').count()===1);}
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();
