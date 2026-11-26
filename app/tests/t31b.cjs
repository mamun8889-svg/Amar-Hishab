const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:900},acceptDownloads:true});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();ctx.setDefaultTimeout(60000);const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
const TD=await p.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
await p.evaluate(td=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const u=L.session;L.docs['funds']={};const mk=(id,n,ic,txs)=>{L.docs['funds'][id]={name:n,icon:ic,heads:['জেনারেল'],groups:[],createdBy:u,createdAt:1,members:{[u]:{r:'editor',n:'T',u:'tuser'}},memberIds:[u]};L.docs['funds/'+id+'/tx']=txs};
mk('f1','মক্তব','🕌',{a:{type:'in',date:td,head:'জেনারেল',name:'আয়',amt:5000,ts:1},b:{type:'out',date:td,head:'জেনারেল',name:'ব্যয়',amt:7000,ts:2}});mk('f2','ওয়াইফাই','📶',{c:{type:'in',date:td,head:'জেনারেল',name:'x',amt:3000,ts:3}});
L.docs['users/'+u+'/fm_mosque_tx']={m1:{type:'in',amt:4000,date:td,cat:'',who:'',for:'',note:'',ts:1}};localStorage.setItem(k,JSON.stringify(L))},TD);
await p.reload();await w(1500);
const ct=await p.locator('.ftot').innerText();console.log(ct.replace(/\n/g,' | '));
T('total = positive only (3000+4000)',ct.includes('৭,০০০'));T('deficit line shows maktab',ct.includes('ঘাটতি')&&ct.includes('মক্তব'));
await p.screenshot({path:'/tmp/n1.png'});
const cnt=()=>p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));return Object.keys(L.docs['funds/f1/tx']).length});
await p.goto(p.url().split('#')[0]+'#/fund/f1/in');await w(800);await p.click('[data-act=quick]');await w(500);await p.fill('#f_name','নতুন');await p.fill('#f_amt','5000');await p.click('#sheetRoot button[type=submit]');await w(600);
T('maktab dup warns, not saved',(await p.locator('#sheetRoot .err').innerText()).includes('আগেই আছে')&&await cnt()===2);await p.screenshot({path:'/tmp/n2.png'});
await p.click('#sheetRoot button[type=submit]');await w(800);T('second save goes through',await cnt()===3);
await p.fill?.call;
// fm dup
await p.goto(p.url().split('#')[0]+'#/fm/mosque');await w(900);
const nb=p.locator('[data-act=fm-new][data-t=in]').first();T('fm add button',await nb.count()>0);await nb.click();await w(500);await p.fill('#f_amt','4000');await p.click('#sheetRoot button[type=submit]');await w(600);
const e2=await p.locator('#sheetRoot .err').innerText();T('fm dup warns',e2.includes('আগেই আছে'));
await p.keyboard.press('Escape');await p.mouse.click(5,5);await w(300);
// reports
await p.goto(p.url().split('#')[0]+'#/fm/mosque');await w(600);await p.evaluate(()=>{location.hash='#/fm/mosque/rep'});await w(900);
T('fm rep has 6 fund-report buttons',await p.locator('[data-act=frp]').count()===6);
let [d2]=await Promise.all([p.waitForEvent('download',{timeout:120000}),p.click('[data-act=frp][data-m=month][data-x]')]);console.log(d2.suggestedFilename());T('mosque xlsx',d2.suggestedFilename().startsWith('Fund-mosque-'));
[d2]=await Promise.all([p.waitForEvent('download',{timeout:120000}),p.click('[data-act=frp][data-m=month]:not([data-x])')]);T('mosque pdf',d2.suggestedFilename().startsWith('Fund-mosque-')&&d2.suggestedFilename().endsWith('.pdf'));
console.log('PASS',pass,'FAIL',fail,'errs',errs.slice(0,3));await b.close()})();
