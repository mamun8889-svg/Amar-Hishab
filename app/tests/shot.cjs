const {chromium}=require('playwright');const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
await p.goto(p.url().split('#')[0]+'#/settings');await w(700);
for(const g of ['gen','look','ntf','data']){await p.click(`[data-act=sg][data-g=${g}]`);await w(400);await p.screenshot({path:`/tmp/s_${g}.png`,fullPage:true});}
console.log(errs);await b.close();})();
