const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
await p.evaluate(()=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const base='users/'+L.session+'/';L.docs[base+'notes']={n1:{type:'shop',title:'আজকের বাজার',ic:'',color:'',body:'',items:[{id:'i1',t:'বাজার',done:false},{id:'i2',t:'হাদিয়া',done:false}],arc:false,createdAt:1,updatedAt:1}};localStorage.setItem(k,JSON.stringify(L))});
await p.reload();await w(1200);
const txs=()=>p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const c=L.docs['users/'+L.session+'/tx']||{};return Object.entries(c).map(([id,v])=>({id,...v}))});
await p.goto(p.url().split('#')[0]+'#/note/n1');await w(800);
// tick item1 -> sheet
await p.click('.ntchk >> nth=0');await w(500);
T('confirm sheet opens',await p.locator('text=এন্ট্রি নিশ্চিত করুন').count()>0);
await p.fill('#f_amt','500');await p.click('button:has-text("নিশ্চিত করুন")');await w(900);
let t=await txs();T('1 expense tx created',t.length===1&&t[0].type==='expense'&&+t[0].amt===500&&t[0].src==='note');
T('done row shows amount+type',(await p.locator('.ntfin.expense').innerText()).includes('৫০০'));
// edit amount
await p.click('.ntab[data-act=nt-ed]');await w(500);await p.fill('#f_amt','700');await p.click('button:has-text("সংরক্ষণ করুন")');await w(900);
t=await txs();T('edit updates same record (no dup)',t.length===1&&+t[0].amt===700);
// type change to income
await p.click('.ntab[data-act=nt-ed]');await w(500);await p.click('[data-seg=kind] button:has-text("আয়")');await w(300);await p.click('button:has-text("সংরক্ষণ করুন")');await w(900);
t=await txs();T('type change moves (still 1, income)',t.length===1&&t[0].type==='income'&&+t[0].amt===700);
// second item tick -> none
await p.click('.ntchk:not(.on) >> nth=0');await w(500);await p.click('[data-seg=kind] button:has-text("শুধু সম্পন্ন")');await p.click('button:has-text("নিশ্চিত করুন")');await w(900);
t=await txs();T('plain done adds no tx',t.length===1);
// untick first -> tx removed
await p.click('.ntchk.on >> nth=0');await w(500);await p.click('button:has-text("হ্যাঁ, বাকি করুন")');await w(900);t=await txs();T('untick removes tx',t.length===0);
// retick and delete
await p.click('.ntchk:not(.on) >> nth=0');await w(500);await p.fill('#f_amt','300');await p.click('button:has-text("নিশ্চিত করুন")');await w(900);
T('retick -> exactly 1',(await txs()).length===1);
await p.click('.ntab[data-act=nt-rm] >> nth=0');await w(500);T('remove menu has both choices',await p.locator('text=নোট থেকে সরিয়ে দিন').count()>0&&await p.locator('text=হিসাবসহ মুছে ফেলুন').count()>0);
await p.click('text=নোট থেকে সরিয়ে দিন');await w(900);t=await txs();T('remove from note keeps tx',t.length===1&&+t[0].amt===300);
T('item gone from note',await p.locator('.nti2.dn').count()===0||!(await p.locator('.nti2.dn').first().innerText()).includes('বাজার'));
// delete note keeps tx
await p.click('[data-act=nt-menu]');await w(400);await p.click('text=মুছে ফেলুন');await w(400);await p.click('button:has-text("মুছে ফেলুন")');await w(900);t=await txs();T('delete note keeps tx',t.length===1);
T('no errors',errs.length===0);if(errs.length)console.log(errs);console.log(pass+' pass '+fail+' fail');await b.close()})()
