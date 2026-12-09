const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:2,colorScheme:'dark'});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
for(const [k,a] of [[1,'500'],[1,'300'],[0,'2000']]){await p.click('.bfab');await p.waitForTimeout(300);await p.click(`#sheetRoot [data-i="${k}"]`);await p.waitForTimeout(500);
await p.fill('#f_amt',a);await p.click('#sheetRoot button:has-text("সংরক্ষণ")').catch(()=>{});await p.waitForTimeout(700);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});}
const ids=[['mom','cmp','📈'],['save','good','💰'],['topcat','cat','📌'],['trend','cmp','📈'],['fc','info','🔮'],['bo1','warn','🚨','৯০% খরচ হয়েছে'],['debt','warn','💳'],['goal0','good','🏁','৪০%'],['sm','info','🔮']];
const tones={};
for(let n=0;n<ids.length;n++){const [id,tone,ic,cs]=ids[n];
await p.evaluate(([id,tone,ic,cs])=>{const I=window.__INS;I.list=[{id,tone,ic,title:'পরীক্ষা কার্ড',big:'৳১,৫০০',cs:cs||'বিবরণ লেখা',d:{k:'none'}}];I.i=0;I.state='ok';window.__INS_R();},[id,tone,ic,cs]);
await p.waitForTimeout(1400);await (await p.$('.insc')).screenshot({path:'/tmp/claude-0/c'+n+'.png'});}
await b.close();console.log(errs.slice(0,5))})();
