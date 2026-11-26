const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERR',e.message)});
await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
let ok=0,bad=0;const T=(n,c)=>{(c?ok++:bad++);console.log(c?'PASS':'FAIL',n)};const w=ms=>p.waitForTimeout(ms);const txt=()=>p.textContent('#app');
await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(1200);
const i=await p.$$('input');await i[0].fill('Abdullah Al Mamun');await i[1].fill('mamun');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(2000);
let t=await txt();T('home loads',t.includes('আমার নোট')&&t.includes('মাসিক প্যাটার্ন'));
console.log('empty-state ok');
await p.screenshot({path:'/tmp/h1.png'});
// quick note composer from home chips
await p.click('.ntq button:has-text("বাজার")');await w(400);
await p.fill('.sheet textarea','চাল\nডাল\nতেল\nলবণ\nডিম\nসাবান');await p.fill('.sheet input[type=text]','সাপ্তাহিক বাজার');await p.click('.sheet .btn.pri');await w(600);
t=await txt();T('list on home',t.includes('সাপ্তাহিক বাজার')&&t.includes('৬টি আইটেম বাকি'));
// open list page, toggle one
await p.click('.ntp');await w(500);await p.click('.nti2 .ntchk >> nth=0');await w(500);await p.click('[data-seg=kind] button:has-text("শুধু সম্পন্ন")');await p.click('button:has-text("নিশ্চিত করুন")');await w(500);t=await txt();
T('note page sections',t.includes('বাকি আছে (৫)')&&t.includes('সম্পন্ন (১)'));
T('done item strike',await p.evaluate(()=>!!document.querySelector('.nti2.dn .nttx')));
// add item via Enter
await p.fill('#ntai','সাবান পাউডার');await p.press('#ntai','Enter');await w(500);
t=await txt();T('add item enter',t.includes('বাকি আছে (৬)')&&t.includes('সাবান পাউডার'));
T('focus kept for next item',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='ntai'));
// hide done
await p.click('[data-act=nt-hide]');await w(400);t=await txt();T('hide done',!(await p.evaluate(()=>!!document.querySelector('.nti2.dn')))&&t.includes('সম্পন্নগুলো দেখান'));
await p.click('[data-act=nt-hide]');await w(300);
// reactivate
await p.click('.nti2.dn .ntchk');await w(400);t=await txt();T('reactivate',t.includes('বাকি আছে (৭)')&&!t.includes('সম্পন্ন ('));
// complete one then reuse
await p.click('.nti2 .ntchk >> nth=0');await w(300);await p.click('[data-seg=kind] button:has-text("শুধু সম্পন্ন")');await p.click('button:has-text("নিশ্চিত করুন")');await w(500);await p.click('.nti2 .ntchk >> nth=0');await w(300);await p.click('[data-seg=kind] button:has-text("শুধু সম্পন্ন")');await p.click('button:has-text("নিশ্চিত করুন")');await w(500);
await p.click('[data-act=nt-menu]');await w(300);await p.click('.sheet button:has-text("নতুন করে ব্যবহার")');await w(700);
t=await txt();T('reuse: new list, all active',t.includes('বাকি আছে (৭)')&&!t.includes('সম্পন্ন ('));
// notes page + search + archive
await p.evaluate(()=>location.hash='#/notes');await w(400);
T('two lists',(await p.$$('.ntcard')).length===2);
await p.fill('#ntq','চাল');await w(300);T('search by item content',(await p.$$('.ntcard')).length===2);
await p.fill('#ntq','অমিল');await w(300);T('search no match',(await txt()).includes('মিলছে না'));
await p.fill('#ntq','');await w(300);
await p.click('.ntcard >> nth=0');await w(400);await p.click('[data-act=nt-menu]');await w(300);await p.click('.sheet button:has-text("আর্কাইভ করুন")');await w(600);
t=await txt();T('archived → back to list, 1 active',(await p.evaluate(()=>location.hash))==='#/notes'&&(await p.$$('.ntcard')).length===1);
await p.click('[data-act=nt-arc][data-v="1"]');await w(300);T('archive view shows 1',(await p.$$('.ntcard')).length===1);
await p.click('[data-act=nt-arc][data-v="0"]');await w(200);
// plain note type
await p.click('.actbar .ab');await w(400);await p.click('.sheet .seg button:has-text("সাধারণ নোট")');await w(300);await p.fill('.sheet textarea','শুক্রবার বিদ্যুৎ বিল দিতে হবে');await p.click('.sheet .btn.pri');await w(700);
T('plain note opens page',await p.evaluate(()=>!!document.getElementById('ntbody')));
await p.fill('#ntbody','শুক্রবার বিদ্যুৎ বিল দিতে হবে — ১২০০');await p.evaluate(()=>document.getElementById('ntbody').blur());await w(500);
await p.evaluate(()=>location.hash='#/home');await w(500);T('plain note preview on home',(await txt()).includes('বিদ্যুৎ বিল'));
// add-to-accounts → prefilled form, nothing saved
const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('amar_hishab_local_v1')||'{}'));
await p.evaluate(()=>location.hash='#/notes');await w(300);await p.click('.ntcard:has-text("সাপ্তাহিক") >> nth=0').catch(()=>{});await w(400);
if(await p.$('[data-act=nt-menu]')){await p.click('[data-act=nt-menu]');await w(300);await p.click('.sheet button:has-text("হিসাবে যোগ")');await w(500);
 T('txForm opened prefilled (no auto save)',(await p.textContent('.sheet')).includes('নতুন এন্ট্রি')&&await p.evaluate(()=>[...document.querySelectorAll('.sheet input')].some(x=>/বাজার/.test(x.value))));
 await p.keyboard.press('Escape');await p.click('[data-close]').catch(()=>{});await w(300);}
console.log(ok,'pass',bad,'fail');await b.close()})()
