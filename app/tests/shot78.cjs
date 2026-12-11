const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [sch,days] of [['dark',1],['light',1],['dark',0]]){const p=await b.newPage({viewport:{width:360,height:780},colorScheme:sch});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true;localStorage.setItem('ah_cover',JSON.stringify({on:false}))});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate((days)=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const u='users/'+L.session+'/';const ym=new Date().toISOString().slice(0,8);const t={};const add=(k,ty,a,d)=>t[k]={type:ty,amt:a,date:ym+d,cat:'বেতন',note:'',acc:'cash',ts:+d};
add('a','income',18000,'01');add('b','expense',3000,'02');if(days){add('c','expense',4000,'03');add('d','expense',2760,'04');add('e','expense',5000,'05')}else{add('c','expense',4000,'02')}
L.docs[u+'tx']=t;localStorage.setItem('amar_hishab_local_v1',JSON.stringify(L))},days);await p.reload();await p.waitForTimeout(2600);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
await p.screenshot({path:`/tmp/claude-0/hc_${sch}${days}.png`,clip:{x:0,y:240,width:360,height:330}});console.log(errs);await p.close()}
await b.close()})();
