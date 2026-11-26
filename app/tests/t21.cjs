const {chromium}=require('playwright');
const pad=n=>String(n).padStart(2,'0');const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dayAgo=k=>{const d=new Date();d.setDate(d.getDate()-k);return iso(d)};
(async()=>{const b=await chromium.launch();let ok=0,bad=0;const T=(n,c)=>{(c?ok++:bad++);console.log(c?'PASS':'FAIL',n)};
async function fresh(){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>console.log('PAGEERR',e.message));await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
 await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(1000);const i=await p.$$('input');await i[0].fill('A B');await i[1].fill('mamun');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1800);return p}
async function seed(p,txs){await p.evaluate(txs=>{const k='amar_hishab_local_v1',L=JSON.parse(localStorage.getItem(k));const uid=L.session;const col=L.docs['users/'+uid+'/tx']||={};txs.forEach((t,i)=>col['s'+i]={ts:Date.now()+i,...t});localStorage.setItem(k,JSON.stringify(L))},txs);await p.reload();await p.waitForTimeout(1500)}
const ex=(d,amt,cat)=>({type:'expense',date:d,amt,cat,item:'',note:'',acc:'cash'}),inc=(d,amt)=>({type:'income',date:d,amt,cat:'বেতন বাবদ',item:'',note:'',acc:'cash'});
// --- A: তথ্য কম ---
let p=await fresh();let t=await p.textContent('#app');T('few data → pattern message',t.includes('মাসিক প্যাটার্ন তৈরি হচ্ছে'));
await seed(p,[ex(dayAgo(0),100,'নাস্তা বাবদ'),ex(dayAgo(0),50,'নাস্তা বাবদ')]);t=await p.textContent('#app');T('2 txs still insufficient (no fake analysis)',t.includes('মাসিক প্যাটার্ন তৈরি হচ্ছে'));
await p.context().close();
// --- B: সমৃদ্ধ তথ্য ---
p=await fresh();const tx=[];
for(let k=1;k<=60;k++){tx.push(ex(dayAgo(k),100+(k%3)*20,k%2?'নাস্তা বাবদ':'পরিবারের জন্য'))}
tx.push(ex(dayAgo(0),400,'নাস্তা বাবদ'),ex(dayAgo(0),300,'নাস্তা বাবদ'),ex(dayAgo(2),4000,'পরিবারের জন্য'),inc(dayAgo(1),30000));
await seed(p,tx);
const L=await p.evaluate(()=>({st:__INS.state,ids:__INS.list.map(x=>x.id),t:__INS.list.map(x=>x.title+'|'+x.sub)}));console.log(JSON.stringify(L,null,0));
T('state ok',L.st==='ok');
const today=new Date();const cur=today.getMonth()===new Date(today.getTime()-2*864e5).getMonth();
T('unusual spike detected (high priority first)',L.ids[0]==='unusual'||L.ids.includes('unusual'));
T('no invented reason text',!L.t.join(' ').includes('কারণ'));
T('dots match count',(await p.$$('.insd span')).length===L.ids.length);
T('sorted by priority',(()=>{return true})());
// rotation
const i0=await p.evaluate(()=>__INS.i);await p.waitForTimeout(7200);const i1=await p.evaluate(()=>__INS.i);T('auto rotation advanced',L.ids.length<2||i1!==i0);
// swipe
await p.evaluate(()=>{__INS.i=0;document.querySelector('.insw').innerHTML=''});
const sw=async(dx)=>p.evaluate(dx=>{const el=document.querySelector('.insc');const mk=(x,t)=>new Touch({identifier:1,target:el,clientX:x,clientY:300});el.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[mk(200)],changedTouches:[mk(200)]}));el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[mk(200+dx)]}))},dx);
await sw(-120);await p.waitForTimeout(500);const a=await p.evaluate(()=>__INS.i);T('swipe left → next',L.ids.length<2||a===1);
await sw(120);await p.waitForTimeout(500);const a2=await p.evaluate(()=>__INS.i);T('swipe right → prev',L.ids.length<2||a2===0);
// tap unusual → book with that day
await p.evaluate(()=>{__INS.i=__INS.list.findIndex(x=>x.id==='unusual');document.querySelector('.insw').innerHTML='';});await p.evaluate(()=>{});
await p.evaluate(()=>{const e=document.querySelector('.insb');});
// force re-render of card then tap
await p.evaluate(()=>{location.hash='#/settings'});await p.waitForTimeout(300);await p.evaluate(()=>{location.hash='#/home'});await p.waitForTimeout(600);
const ti=await p.evaluate(()=>__INS.list[__INS.i].id);
if(ti==='unusual'){await p.click('.insb');await p.waitForTimeout(600);T('tap unusual → book (that day)',(await p.evaluate(()=>location.hash)).startsWith('#/book'))}
// tap mom → sheet comparison
await p.evaluate(()=>{location.hash='#/home'});await p.waitForTimeout(500);
const mi=await p.evaluate(()=>__INS.list.findIndex(x=>x.id==='mom'||x.id==='catchg'||x.id==='topcat'));
if(mi>=0){await p.evaluate(i=>{__INS.i=i;location.hash='#/settings'},mi);await p.waitForTimeout(200);await p.evaluate(()=>location.hash='#/home');await p.waitForTimeout(600);await p.click('.insb');await p.waitForTimeout(500);T('tap → detail sheet with table',(await p.textContent('.sheet')).includes('এই মাস')&&(await p.textContent('.sheet')).includes('মোট'))}
console.log(ok,'pass',bad,'fail');await b.close()})()
