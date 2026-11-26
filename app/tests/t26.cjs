const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
const pad=n=>String(n).padStart(2,'0');const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;const dayAgo=k=>{const d=new Date();d.setDate(d.getDate()-k);return iso(d)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
const salt='s1';const hash=await p.evaluate(async s=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')},salt+'1234');
await p.evaluate(({salt,hash})=>localStorage.setItem('ah_lock',JSON.stringify({salt,hash,len:4,to:0})),{salt,hash});
await p.reload();await w(1500);
T('lock screen shown',await p.evaluate(()=>getComputedStyle(document.querySelector('#lockscr')).display!=='none'));
const press=async s=>{for(const c of s){await p.click(`#lockscr .lkk button[data-k="${c}"]`);await w(60)}await w(500)};
await press('9999');await press('8888');
T('2 wrong: still lock screen',await p.evaluate(()=>getComputedStyle(document.querySelector('#lockscr')).display!=='none'));
await press('7777');await w(300);
T('3rd wrong: intruder page',await p.evaluate(()=>document.body.innerText.includes('ধরা খেয়ে গেলেন')));
T('no data/menu visible',await p.evaluate(()=>!document.querySelector('.ov3,.insc,.drawer,.actbar,.ab')));
T('lock hidden',await p.evaluate(()=>getComputedStyle(document.querySelector('#lockscr')).display==='none'));
await p.click('[data-act=intr-owner]');await w(500);await press('1234');await w(500);
T('correct PIN restores app',await p.evaluate(()=>!document.body.innerText.includes('ধরা খেয়ে গেলেন')&&!!document.querySelector('.ov3')));
T('no errors',errs.length===0);if(errs.length)console.log(errs);console.log(pass+' pass '+fail+' fail');await b.close()})()
