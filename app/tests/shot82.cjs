const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const cs of ['dark','light']){const p=await b.newPage({viewport:{width:360,height:780},colorScheme:cs});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);const i=await p.$$('input');await i[0].fill('আব্দুল্লাহ');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1800);
await p.goto(p.url().split('#')[0]+'#/settings');await p.waitForTimeout(900);await p.screenshot({path:`/tmp/claude-0/s_${cs}_0.png`,fullPage:true});
await p.click('[data-g=data]');await p.waitForTimeout(500);await p.screenshot({path:`/tmp/claude-0/s_${cs}_1.png`,fullPage:true});console.log(cs,errs);await p.close()}
await b.close()})();
