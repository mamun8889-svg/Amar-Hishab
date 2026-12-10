const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const sch of ['light','dark']){const p=await b.newPage({viewport:{width:360,height:780},colorScheme:sch});
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
await p.goto(p.url().split('#')[0]+'#/settings');await p.waitForTimeout(600);
await p.click('[data-g=look]');await p.waitForTimeout(600);
await p.evaluate(()=>document.querySelector('.cvh4').scrollIntoView({block:'start'}));await p.waitForTimeout(300);
await p.screenshot({path:`/tmp/claude-0/st_${sch}.png`});
if(sch==='light'){await p.click('[data-act=cv-m][data-v=hold]');await p.waitForTimeout(400);
const bx=await p.locator('.cvprev').boundingBox();await p.mouse.move(bx.x+100,bx.y+50);await p.mouse.down();await p.waitForTimeout(700);await p.screenshot({path:'/tmp/claude-0/st_hold.png'});await p.mouse.up();
await p.click('[data-act=cv-on]');await p.waitForTimeout(300);console.log('off ok',await p.evaluate(()=>JSON.parse(localStorage.ah_cover).on))}
await p.close()}
await b.close()})();
