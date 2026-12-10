const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:360,height:780},colorScheme:'dark',hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);
const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');
await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));const u='users/'+L.session+'/';const d=new Date().toISOString().slice(0,8)+'02';L.docs[u+'tx']={a:{type:'income',amt:18000,date:d,cat:'বেতন',note:'',acc:'cash',ts:1},b:{type:'expense',amt:14760,date:d,cat:'বাজার',note:'',acc:'cash',ts:2}};localStorage.setItem('amar_hishab_local_v1',JSON.stringify(L))});await p.reload();await p.waitForTimeout(3000);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
await p.evaluate(()=>localStorage.setItem('ah_cover',JSON.stringify({lang:'ar'})));await p.reload();await p.waitForTimeout(1800);await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});const clip={x:0,y:230,width:360,height:330};
await p.screenshot({path:'/tmp/claude-0/c1.png',clip});
const bx=await p.locator('.cvbox').first().boundingBox();
// drag
await p.evaluate(({x,y})=>{const el=document.querySelector('.cvbox');const f=(t,cx)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:cx,clientY:y,pointerId:1,pointerType:'touch'}));f('pointerdown',x+180);f('pointermove',x+180);f('pointermove',x+250);f('pointermove',x+300);},{x:bx.x,y:bx.y+100});
await p.waitForTimeout(200);await p.screenshot({path:'/tmp/claude-0/c2.png',clip});
await p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));
await p.waitForTimeout(2200);await p.screenshot({path:'/tmp/claude-0/c3.png',clip});
console.log('opened',await p.evaluate(()=>document.querySelector('.cvbox').classList.contains('opened')));
for(const m of ['kh','hold','lat']){await p.evaluate(m=>{const c=JSON.parse(localStorage.getItem('ah_cover')||'{}');c.m=m;c.lang=m==='lat'?'ur':'ar';localStorage.setItem('ah_cover',JSON.stringify(c))},m);await p.reload();await p.waitForTimeout(3000);
await p.screenshot({path:`/tmp/claude-0/c_${m}.png`,clip});}
console.log(errs);await b.close()})();
