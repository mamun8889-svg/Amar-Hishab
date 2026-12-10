const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const sch of ['dark','light']){const p=await b.newPage({viewport:{width:360,height:780},colorScheme:sch});
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
await p.click('[data-act=menu].hb');await p.waitForTimeout(600);await p.screenshot({path:`/tmp/claude-0/d_${sch}.png`});
await p.click('.dscrim',{position:{x:5,y:300}});await p.waitForTimeout(400);
await p.click('.bfab');await p.waitForTimeout(400);await p.click('#sheetRoot [data-i="0"]');await p.waitForTimeout(600);
await p.screenshot({path:`/tmp/claude-0/e_${sch}.png`});await p.close();}
await b.close()})();
