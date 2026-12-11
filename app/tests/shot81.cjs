const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:360,height:780},colorScheme:'dark'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1800);
for(const l of ['off','ur']){
 await p.evaluate(l=>localStorage.setItem('ah_cover',JSON.stringify({design:'jali',anim:'fade',lang:l})),l);await p.reload();await p.waitForTimeout(2500);
 console.log(l,await p.evaluate(async()=>{await document.fonts.load("700 20px Amiri","ال");await document.fonts.load("700 20px 'Noto Nastaliq Urdu'","ال");return [document.fonts.check("700 20px Amiri","ال"),document.fonts.check("700 20px 'Noto Nastaliq Urdu'","ال"),[...document.fonts].filter(f=>/Amiri|Nastaliq/.test(f.family)).map(f=>f.family+':'+f.status)]}));
 await p.screenshot({path:`/tmp/claude-0/f_${l}.png`,clip:{x:0,y:200,width:360,height:260}});}
console.log(errs);await b.close()})();
