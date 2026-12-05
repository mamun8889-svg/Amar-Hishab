const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:900}});await c.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});const p=await c.newPage();await p.clock.install({time:new Date('2026-11-20T10:00:00')});const errs=[];p.on('pageerror',e=>errs.push(e.message));
let pass=0,fail=0;const T=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);ok?pass++:fail++};const w=ms=>p.waitForTimeout(ms);
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1500);
const base=p.url().split('#')[0];
await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const u='users/'+L.session+'/fm_wifi_';const old=Date.now()-300*864e5;L.docs[u+'ppl']={m1:{name:'করিম',monthly:100,createdAt:old,active:true},m2:{name:'রহিম',monthly:200,createdAt:old,active:true}};L.docs[u+'tx']={t1:{type:'in',amt:100,date:'2026-11-05',cat:'মাসিক বিল জমা',who:'m1',for:'2026-11',note:'',acc:'cash',ts:1},t2:{type:'in',amt:50,date:'2026-10-05',cat:'মাসিক বিল জমা',who:'m2',for:'2026-10',note:'',acc:'cash',ts:2}};localStorage.setItem('amar_hishab_local_v1',JSON.stringify(L))});
await p.reload();await w(1500);await p.goto(base+'#/fm/wifi');await w(900);
await p.click('[data-act=fm-new][data-t=in]').catch(async()=>{await p.click('[data-act=fm-new]')});await w(700);
let sh=await p.locator('#sheetRoot').innerText();T('member select first, no long month list',sh.includes('সদস্য')&&await p.locator('#sheetRoot select#f_for').count()===0);
T('month grid absent before member picked',await p.locator('#sheetRoot .mgrid').count()===0);
await p.selectOption('#sheetRoot #f_who',{label:/রহিম/}).catch(async()=>{await p.selectOption('#sheetRoot #f_who','m2')});await w(500);
await p.screenshot({path:'/tmp/claude-0/w_in.png'});sh=await p.locator('#sheetRoot').innerText();console.log(sh.slice(0,520).replace(/\n/g,'|'));
T('member card shows monthly',sh.includes('মাসিক ৳২০০')||sh.includes('মাসিক ৳২০০'.replace('৳','৳')));
T('month grid shown',await p.locator('#sheetRoot .mgrid .mgm button').count()===12);
T('nov selected (default month)',await p.locator('#sheetRoot .mgm button.on').innerText()==='নভে');
T('oct marked due',await p.locator('#sheetRoot .mgm button[data-mv="2026-10"].due').count()===1);
T('due chip for oct',await p.locator('#sheetRoot .mdue button[data-val="2026-10"]').count()===1);
T('amount prefilled with full due 200',(await p.inputValue('#sheetRoot #f_amt'))==='200');
await p.click('#sheetRoot .mdue button[data-val="2026-10"]');await w(400);
T('switch to oct, amt still, shows paid 50',(await p.locator('#sheetRoot .mst').innerText()).includes('৫০')&&await p.locator('#sheetRoot .mgm button.on').innerText()==='অক্টো');
await p.fill('#sheetRoot #f_amt','100');
// year nav
await p.click('#sheetRoot [data-yd="1"]');await w(300);T('year nav to 2027',(await p.locator('#sheetRoot .mgy b').innerText()).includes('২০২৭'));
await p.click('#sheetRoot .mgm button[data-mv="2027-03"]');await w(300);T('can pick any future month (Mar 2027)',await p.locator('#sheetRoot .mgm button.on').innerText()==='মার্চ');
await p.click('#sheetRoot [data-yd="-1"]');await p.click('#sheetRoot .mgm button[data-mv="2026-10"]');await w(300);
await p.click('#sheetRoot button[type=submit]');await w(900);
const toast=await p.locator('#toast').innerText();console.log('toast',toast);T('toast shows remaining due ৳৫০',toast.includes('বকেয়া থাকল')&&toast.includes('৫০'));
const L=await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.values(L.docs['users/'+L.session+'/fm_wifi_tx']||{})});
const nw=L.find(x=>x.amt===100&&x.who==='m2');T('saved with who/for/cat',!!nw&&nw.for==='2026-10'&&nw.cat==='মাসিক বিল জমা');
// no-member deposit still works
await p.click('[data-act=fm-new][data-t=in]').catch(async()=>{await p.click('[data-act=fm-new]')});await w(500);
T('cats grid shown without member',await p.locator('#sheetRoot .cgrid[data-cats]').count()===1);
await p.evaluate(()=>{const r=document.querySelector('#sheetRoot');r.innerHTML='';r.classList.remove('open')});
// expense form
await p.click('[data-act=fm-new][data-t=out]').catch(async()=>{await p.click('[data-act=fm-new]')});await w(500);await p.click('#sheetRoot .seg button[data-v=out]').catch(()=>{});await w(300);
T('expense form has cats, no member',await p.locator('#sheetRoot #f_who').count()===0&&await p.locator('#sheetRoot .cgrid[data-cats]').count()===1);
await p.screenshot({path:'/tmp/claude-0/w_out.png'});
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close();})();
