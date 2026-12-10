const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [sch,fs] of [['dark',0],['light',0],['light',1]]){const p=await b.newPage({viewport:{width:360,height:780},colorScheme:sch});
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const u='users/'+L.session+'/';const d=new Date().toISOString().slice(0,8)+'02';L.docs[u+'tx']={a:{type:'income',amt:18000,date:d,cat:'বেতন',note:'',acc:'cash',ts:1},b:{type:'expense',amt:14760,date:d,cat:'বাজার',note:'',acc:'cash',ts:2}};localStorage.setItem('amar_hishab_local_v1',JSON.stringify(L))});await p.reload();await p.waitForTimeout(1800);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
if(fs)await p.evaluate(()=>{document.documentElement.style.fontSize='22px'});
await p.screenshot({path:`/tmp/claude-0/r_${sch}${fs}.png`,clip:{x:0,y:480,width:360,height:300}});
if(sch==='dark'){await p.click('.heye');await p.waitForTimeout(300);await p.screenshot({path:`/tmp/claude-0/rh.png`,clip:{x:0,y:480,width:360,height:300}});console.log(await p.evaluate(()=>localStorage.getItem('ah_hide_bal')))}
await p.close();}
await b.close()})();
