const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
const log=[];let polls=0,files=[];
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
await p.route(/googleapis\.com/,async r=>{const q=r.request(),u=q.url();log.push(q.method()+' '+u.replace(/\?.*/,''));
 if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 const j=o=>r.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(o)});
 if(u.includes('/device/code'))return j({device_code:'dc',user_code:'ABCD-EFGH',verification_url:'https://www.google.com/device',expires_in:600,interval:1});
 if(u.includes('/token')){const d=q.postData()||'';if(d.includes('device_code')){polls++;return polls<2?r.fulfill({status:428,headers:{...cors,'content-type':'application/json'},body:JSON.stringify({error:'authorization_pending'})}):j({access_token:'AT',refresh_token:'RT',expires_in:3600})}return j({access_token:'AT2',expires_in:3600})}
 if(u.includes('uploadType=multipart')){files.push(q.postData());return j({id:'f1'})}
 if(q.method()==='POST'&&u.includes('/drive/v3/files'))return j({id:'fold1'});
 if(u.includes('orderBy'))return j({files:[]});
 return j({});});
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
await p.goto(p.url().split('#')[0]+'#/settings');await w(800);await p.click('[data-g=data]');await w(500);
T('connect option',await p.locator('[data-act=gd-conn]').count()===1);
await p.locator('[data-act=gd-conn]').click({force:true});await w(1500);
T('code shown',(await p.locator('#sheetRoot').innerText()).includes('ABCD-EFGH'));
await w(4500);
T('connected toast/state',await p.evaluate(()=>!!JSON.parse(localStorage.getItem('ah_gd')||'null')?.rt));
await p.goto(p.url().split('#')[0]+'#/home');await w(300);await p.goto(p.url().split('#')[0]+'#/settings');await w(800);if(!await p.locator('[data-act=gd-up]').count()){await p.click('[data-g=data]');await w(500)}
T('upload option',await p.locator('[data-act=gd-up]').count()===1);
await p.locator('[data-act=gd-up]').click({force:true});await w(2500);
T('file uploaded with json body',files.length===1&&files[0].includes('"app"')&&files[0].includes('parents'));
T('lastfile set',await p.evaluate(()=>!!localStorage.getItem('ah_lastfile')));
console.log(log.join('\n'));T('no errors',!errs.length);console.log(errs,pass,fail);await b.close()})();
