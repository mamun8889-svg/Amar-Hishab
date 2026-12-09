const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:2,colorScheme:'dark'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{globalThis.__AH_FORCE_LOCAL=true});let pass=0,fail=0;const T=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);ok?pass++:fail++};
await p.goto('file://'+__dirname+'/index_apk.html');await p.waitForTimeout(800);const i=await p.$$('input');await i[0].fill('Test User');await i[1].fill('tuser');await i[2].fill('pass1234');await p.click('button:has-text("অ্যাকাউন্ট খুলুন")');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=document.getElementById('sheetRoot');s.innerHTML='';s.classList.remove('open')});
// merge test
const r=await p.evaluate(()=>{const I=window.__INS;return typeof window.__INS_R});T('hook',r==='function');
// fill chip layout: open wifi member payment form
const base=p.url().split('#')[0];await p.goto(base+'#/fm/wifi');await p.waitForTimeout(800);
await p.screenshot({path:'/tmp/claude-0/w1.png'});
T('no errors',!errs.length);console.log(errs,pass,fail);await b.close()})();
