const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const sch of ['dark','light']){const p=await b.newPage({viewport:{width:360,height:780},deviceScaleFactor:1,colorScheme:sch});
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
await p.click('.bfab');await p.waitForTimeout(600);await p.screenshot({path:`/tmp/claude-0/q_${sch}.png`});
await p.click('#sheetRoot [data-i="1"]');await p.waitForTimeout(700);
await p.fill('#f_amt','500');await p.click('[data-qamt] button >> nth=1');await p.waitForTimeout(500);
await p.screenshot({path:`/tmp/claude-0/s_${sch}.png`});await p.close();}
await b.close()})();
