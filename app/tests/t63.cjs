const {chromium}=require('playwright');let pass=0,fail=0;const T=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});await p.route(/fonts\.g/,r=>r.abort());
let up=0;const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
await p.route(/googleapis\.com/,async r=>{const q=r.request(),u=q.url();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 const j=o=>r.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(o)});
 if(u.includes('/token'))return j({access_token:'AT',expires_in:3600});if(u.includes('uploadType=multipart')){up++;return j({id:'f'})}
 if(q.method()==='POST')return j({id:'fo'});if(u.includes('orderBy'))return j({files:[]});return j({});});
await p.goto('file://'+__dirname+'/index_apk.html');await w(900);const i=await p.$$('input');await i[0].fill('T');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await w(1800);
const ym=new Date().toISOString().slice(0,8);
await p.evaluate(ym=>{const L=JSON.parse(localStorage.getItem('amar_hishab_local_v1'));L.docs['users/'+L.session+'/tx']={a:{type:'income',amt:900,date:ym+'02',cat:'বেতন',note:'',acc:'cash',ts:1}};localStorage.setItem('amar_hishab_local_v1',JSON.stringify(L));
localStorage.setItem('ah_gd',JSON.stringify({rt:'RT',last:Date.now()-8*864e5}))},ym);
await p.reload();await w(12000);
T('auto uploaded once after 8 days',up===1);
await p.reload();await w(12000);T('no re-upload (fresh)',up===1);
await p.evaluate(()=>{localStorage.setItem('ah_gdauto','0');const s=JSON.parse(localStorage.getItem('ah_gd'));s.last=Date.now()-30*864e5;localStorage.setItem('ah_gd',JSON.stringify(s))});
await p.reload();await w(12000);T('off → no upload',up===1);
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close()})();
