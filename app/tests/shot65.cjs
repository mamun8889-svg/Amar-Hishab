const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:2,colorScheme:'dark'});
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
for(const a of ['500','300']){await p.click('.bfab');await p.waitForTimeout(300);await p.click('#sheetRoot [data-i="1"]');await p.waitForTimeout(500);
await p.fill('#f_amt',a);await p.click('#sheetRoot button:has-text("সংরক্ষণ")').catch(()=>{});await p.waitForTimeout(700);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});}
await p.waitForTimeout(900);await p.screenshot({path:'/tmp/claude-0/n3.png',clip:{x:0,y:100,width:390,height:260}});
await b.close()})();
