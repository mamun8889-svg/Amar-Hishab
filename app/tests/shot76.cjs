const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:360,height:780},colorScheme:'dark'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
await p.goto(p.url().split('#')[0]+'#/settings');await p.waitForTimeout(600);await p.click('[data-g=look]');await p.waitForTimeout(400);
await p.click('[data-act=cv-bg][data-v=img]');await p.waitForTimeout(400);
await p.setInputFiles('#cv_bf','/tmp/claude-0/t.jpg');await p.waitForTimeout(800);
await p.fill('.cvcrop input','2');await p.dispatchEvent('.cvcrop input','input');
await p.screenshot({path:'/tmp/claude-0/cr.png'});
await p.click('.cvcrop [data-ok]');await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('.cvh4').scrollIntoView());await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/claude-0/cr2.png'});
for(const m of ['kh','hold']){await p.click(`[data-act=cv-m][data-v=${m}]`);await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('.cvh4').scrollIntoView());await p.screenshot({path:`/tmp/claude-0/cr_${m}.png`,clip:{x:0,y:0,width:360,height:260}});}
console.log(errs,await p.evaluate(()=>JSON.parse(localStorage.ah_cover)));await b.close()})();
