const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const sch of ['dark','light']){const p=await b.newPage({viewport:{width:360,height:780},colorScheme:sch});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true;localStorage.setItem('ah_cover',JSON.stringify({on:false}))});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1800);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
const base=p.url().split('#')[0];
await p.goto(base+'#/fm/wifi/ppl');await p.waitForTimeout(800);await p.click('[data-act=quick][data-k^="fmpn"]');await p.waitForTimeout(500);
const tx=await p.$$('#sheetRoot input[type=text]');await tx[0].fill('আব্দুল্লাহ');
const mo=await p.$('#sheetRoot input[id*=monthly], #sheetRoot input[inputmode=decimal]');if(mo)await mo.fill('150');
await p.click('#sheetRoot button[type=submit]');await p.waitForTimeout(1200);
await p.goto(base+'#/fm/wifi/dash');await p.waitForTimeout(900);
// add in-tx via plus
await p.click('.bfab');await p.waitForTimeout(500);await p.fill('#f_amt','150');
await p.click('#sheetRoot button[type=submit]');await p.waitForTimeout(1200);
await p.screenshot({path:`/tmp/claude-0/fd_${sch}.png`});
const a=await p.$('a[href*="/person/"]');if(a){await a.click();}else{await p.goto(base+'#/fm/wifi/ppl');await p.waitForTimeout(500);await (await p.$('a.lrow')).click()}
await p.waitForTimeout(900);await p.screenshot({path:`/tmp/claude-0/fp_${sch}.png`});console.log(errs);await p.close()}
await b.close()})();
