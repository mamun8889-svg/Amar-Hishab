const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const sch of ['dark','light']){const p=await b.newPage({viewport:{width:360,height:780},deviceScaleFactor:2,colorScheme:sch});
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
for(const [k,a] of [[1,'500'],[1,'300'],[0,'2000']]){await p.click('.bfab');await p.waitForTimeout(300);await p.click(`#sheetRoot [data-i="${k}"]`);await p.waitForTimeout(500);
await p.fill('#f_amt',a);await p.click('#sheetRoot button:has-text("সংরক্ষণ")').catch(()=>{});await p.waitForTimeout(700);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});}
await p.waitForTimeout(1200);await p.screenshot({path:`/tmp/claude-0/h_${sch}.png`,fullPage:true});await p.close();}
await b.close()})();
