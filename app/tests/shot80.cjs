const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:360,height:780},colorScheme:'dark',hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1800);
await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const u='users/'+L.session+'/';const ym=new Date().toISOString().slice(0,8);L.docs[u+'tx']={a:{type:'income',amt:18000,date:ym+'02',cat:'বেতন',note:'',acc:'cash',ts:1},b:{type:'expense',amt:14760,date:ym+'03',cat:'বাজার',note:'',acc:'cash',ts:2}};localStorage.setItem('amar_hishab_local_v1',JSON.stringify(L))});
const clip={x:0,y:100,width:360,height:260};
for(const [d,a] of [['jali','roll'],['jali','roll'],['kheroo','roll'],['jali','fold'],['jali','slide'],['plain','fade']]){
 await p.evaluate(([d,a])=>localStorage.setItem('ah_cover',JSON.stringify({design:d,anim:a})),[d,a]);await p.reload();await p.waitForTimeout(2200);
 await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
 await p.screenshot({path:`/tmp/claude-0/k_${d}_${a}_0.png`,clip});
 await p.evaluate(()=>{const b=document.querySelector('.cvbox');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:300,clientY:200,pointerId:1}));b.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:300-60,clientY:200,pointerId:1}));b.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:300-150,clientY:200,pointerId:1}))});
 await p.waitForTimeout(150);console.log('p',await p.evaluate(()=>document.querySelector('.cvbox')._p));await p.screenshot({path:`/tmp/claude-0/k_${d}_${a}_5.png`,clip});
 await p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await p.waitForTimeout(2800);
 console.log(d,a,await p.evaluate(()=>{const b=document.querySelector('.cvbox');return [b.className,b._p,b.offsetWidth]}));
 await p.screenshot({path:`/tmp/claude-0/k_${d}_${a}_1.png`,clip});}
console.log(errs);await b.close()})();
