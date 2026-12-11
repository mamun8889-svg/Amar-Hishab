const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:780},colorScheme:'dark'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
await p.goto(p.url().split('#')[0]+'#/fm/wifi/dash');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/claude-0/f1.png'});
await p.click('.bfab');await p.waitForTimeout(700);await p.screenshot({path:'/tmp/claude-0/f2.png'});
await p.click('[data-ctab=xf]');await p.waitForTimeout(700);await p.screenshot({path:'/tmp/claude-0/f3.png'});
console.log(errs);await b.close()})();
