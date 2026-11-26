// অ্যাপ লক: PIN + (ফোনে থাকলে) ফিঙ্গারপ্রিন্ট/ফেস। সেটিংস শুধু এই ফোনে থাকে।
import { openSheet, closeSheet, toast, confirmSheet } from './ui.js';
const KEY = 'ah_lock', FK = 'ah_lock_f', BN = '০১২৩৪৫৬৭৮৯';
const bn = s => String(s).replace(/\d/g, d => BN[d]);
const rd = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const wr = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const sha = async s => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h; } };
const A = () => (typeof window !== 'undefined' && window.Android) || null;
export const lockCfg = () => rd(KEY);
export const bioAvail = () => { try { const a = A(); return !!(a && a.bioAvail && a.bioAvail()); } catch (e) { return false; } };
let locked = false, hiddenAt = 0, el = null, buf = '', opts = {}, bioCb = null, tick = null;
export const isLocked = () => locked;

function bioAsk(cb) { bioCb = cb; try { A().bio(); } catch (e) { bioCb = null; cb(false); } }
window.__bio = ok => { const f = bioCb; bioCb = null; if (f) f(!!ok); else if (ok && locked) unlock(); };

function paintLock() {
  if (!el) return; const c = lockCfg(); if (!c) return;
  const f = rd(FK) || { n: 0, until: 0 }; const wait = Math.max(0, Math.ceil((f.until - Date.now()) / 1000));
  el.querySelector('.lkd').innerHTML = Array.from({ length: c.len }, (_, i) => `<i class="${i < buf.length ? 'on' : ''}"></i>`).join('');
  const m = el.querySelector('.lkm'); m.textContent = wait ? `অনেকবার ভুল হয়েছে — ${bn(wait)} সেকেন্ড পরে চেষ্টা করুন` : (m.dataset.e || 'PIN দিন'); m.classList.toggle('err', !!wait || !!m.dataset.e);
  el.querySelectorAll('.lkk button').forEach(b => b.disabled = !!wait && b.dataset.k !== 'bio' && b.dataset.k !== 'forgot');
}
function showLock() {
  const c = lockCfg(); if (!c || locked) return; locked = true; buf = '';
  if (!el) { el = document.createElement('div'); el.id = 'lockscr'; document.body.appendChild(el); }
  const FP = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 11v4c0 2 .5 3.5 1.5 5M8 16c0-1 0-2 .2-3a4 4 0 0 1 7.6-1.2M5 14c-.2-4 1.6-8 7-8 3 0 5 1.4 6 3.5M8.5 20c-.4-1-.7-2-.8-3M17 14c0 2.5.3 4.5 1 6M19.5 10c.3 1 .5 2.2.5 3.5"/></svg>';
  const BK = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/></svg>';
  const ph = (opts.photo && opts.photo()) || ''; const nm = ((opts.name && opts.name()) || '').replace(/</g, '&lt;');
  const hasBio = bioAvail();
  const USR = '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>';
  el.innerHTML = `<i class="lkc c1"></i><i class="lkc c2"></i><i class="lkc c3"></i>
  <div class="lkcard"><div class="lkph">${ph ? `<img src="${ph}" alt="">` : USR}</div>
  <h2 class="lkw2">${nm ? 'আবারও স্বাগতম ' + nm + '!' : 'আবারও স্বাগতম!'}</h2><div class="lkd"></div><p class="lkm"></p>
  <div class="lkk">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}" aria-label="${n}">${n}</button>`).join('')}<button data-k="bio" class="aux ${c.bio ? 'hot' : ''}" ${hasBio ? '' : 'style="visibility:hidden"'} aria-label="ফিঙ্গারপ্রিন্ট বা ফেস">${FP}</button><button data-k="0" aria-label="0">0</button><button data-k="del" class="aux" aria-label="মুছুন">${BK}</button></div>
  <button class="lkf" data-k="forgot">অন্যভাবে প্রবেশ করুন</button></div>`;
  el.style.display = 'flex'; el.onclick = async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.k; const m = el.querySelector('.lkm'); m.dataset.e = '';
    if (k === 'del') { buf = buf.slice(0, -1); return paintLock(); }
    if (k === 'bio') { if (!c.bio) { m.dataset.e = 'আগে PIN দিয়ে ঢুকে Settings → নিরাপত্তায় ফিঙ্গারপ্রিন্ট চালু করুন'; return paintLock(); } return bioAsk(ok => { if (ok) unlock(); }); }
    if (k === 'forgot') return altAuth();
    if (buf.length >= c.len) return; buf += k; paintLock();
    if (buf.length === c.len) {
      const f = rd(FK) || { n: 0, until: 0 }; const ok = (await sha(c.salt + buf)) === c.hash; buf = '';
      if (ok) { wr(FK, null); return unlock(); }
      f.n = (f.n || 0) + 1; if (f.n % 5 === 0) f.until = Date.now() + Math.min(30000 * Math.pow(2, f.n / 5 - 1), 900000); wr(FK, f);
      let ic = 0; try { ic = (+localStorage.getItem('ah_lock_i') || 0) + 1; localStorage.setItem('ah_lock_i', ic >= 3 ? '0' : String(ic)); } catch (x) {}
      if (ic >= 3 && opts.intruder) { hide(); try { opts.intruder(true); } catch (x) {} return; }
      m.dataset.e = ic === 1 ? '😅 উফ! PIN মেলেনি!\nভুল হয়ে গেছে নাকি?' : '🤨 আবারও ভুল?!\nআপনি কি সত্যিই মালিক তো? 😂'; el.querySelector('.lkd').classList.remove('shake'); void el.offsetWidth; paintLock(); el.querySelector('.lkd').classList.add('shake'); try { navigator.vibrate && navigator.vibrate(120); } catch (x) {}
    }
  };
  { const del = el.querySelector('[data-k=del]'); let lp; const clr = () => { clearTimeout(lp); }; del.onpointerdown = () => { lp = setTimeout(() => { buf = ''; paintLock(); }, 600); }; del.onpointerup = del.onpointerleave = del.onpointercancel = clr; }
  clearInterval(tick); tick = setInterval(() => { if (locked) paintLock(); }, 1000); paintLock();
  if (c.bio && bioAvail()) setTimeout(() => { if (locked) bioAsk(ok => { if (ok) unlock(); }); }, 350);
}

// ---------- "অন্যভাবে প্রবেশ করুন": অ্যাকাউন্টের পাসওয়ার্ড যাচাই → (ইচ্ছে হলে) নতুন PIN ----------
function lkSheet(html, init) {
  const o = el.querySelector('.lks'); if (o) o.remove();
  const s = document.createElement('div'); s.className = 'lks'; s.innerHTML = `<div class="lkv"></div><div class="lkp"><i class="lkg"></i>${html}</div>`; el.appendChild(s);
  requestAnimationFrame(() => s.classList.add('on')); const close = () => { s.classList.remove('on'); setTimeout(() => s.remove(), 220); };
  s.querySelector('.lkv').onclick = close; init(s.querySelector('.lkp'), close); return close;
}
function altAuth() {
  const c = lockCfg(); const PF = 'ah_lock_pf';
  lkSheet(`<h3>অন্যভাবে প্রবেশ করুন</h3><p class="lks-p">পরিচয় যাচাই করতে আপনার অ্যাকাউন্টের পাসওয়ার্ড দিন। যাচাই সফল না হলে অ্যাপ খুলবে না।</p>
  <input id="ap" type="password" autocomplete="current-password" placeholder="অ্যাকাউন্টের পাসওয়ার্ড"><p class="lks-e" id="ape"></p>
  <button class="lkbt pri" data-ok>যাচাই করুন</button><button class="lkbt" data-no>বাতিল</button>`, (sh, close) => {
    const err = t => sh.querySelector('#ape').textContent = t; sh.querySelector('[data-no]').onclick = close;
    const ok = sh.querySelector('[data-ok]'); ok.onclick = async () => {
      const f = rd(PF) || { n: 0, until: 0 }; const w = Math.ceil((f.until - Date.now()) / 1000); if (w > 0) return err('অনেকবার ভুল হয়েছে — ' + bn(w) + ' সেকেন্ড পরে চেষ্টা করুন');
      const pw = sh.querySelector('#ap').value; if (!pw) return err('পাসওয়ার্ড লিখুন');
      ok.disabled = true; ok.textContent = 'যাচাই হচ্ছে…';
      try { await opts.verify(pw); wr(PF, null); wr(FK, null); done2(close); }
      catch (e) { f.n = (f.n || 0) + 1; if (f.n % 5 === 0) f.until = Date.now() + 60000 * Math.pow(2, f.n / 5 - 1); wr(PF, f); err(e.message || 'যাচাই হয়নি'); ok.disabled = false; ok.textContent = 'যাচাই করুন'; }
    };
    sh.querySelector('#ap').onkeydown = e => { if (e.key === 'Enter') ok.click(); };
  });
}
function done2(close) {
  const c = lockCfg();
  lkSheet(`<h3>যাচাই সফল ✓</h3><p class="lks-p">এখন কী করবেন?</p><button class="lkbt pri" data-new>নতুন PIN সেট করুন</button><button class="lkbt" data-in>PIN না বদলে প্রবেশ করুন</button>`, (sh, cl) => {
    sh.querySelector('[data-in]').onclick = () => { cl(); unlock(); };
    sh.querySelector('[data-new]').onclick = () => {
      lkSheet(`<h3>নতুন PIN সেট করুন</h3><input id="n1" type="password" inputmode="numeric" maxlength="${c.len}" autocomplete="off" placeholder="নতুন PIN (${bn(c.len)} সংখ্যা)"><input id="n2" type="password" inputmode="numeric" maxlength="${c.len}" autocomplete="off" placeholder="আবার লিখুন"><p class="lks-e" id="ne"></p><button class="lkbt pri" data-ok>সংরক্ষণ ও প্রবেশ</button>`, (s2, c2) => {
        s2.querySelector('[data-ok]').onclick = async () => {
          const a = s2.querySelector('#n1').value, b = s2.querySelector('#n2').value, e = t => s2.querySelector('#ne').textContent = t;
          if (!new RegExp('^\\d{' + c.len + '}$').test(a)) return e('PIN ঠিক ' + bn(c.len) + 'টি সংখ্যার হতে হবে'); if (a !== b) return e('দুটি PIN মেলেনি');
          const salt = Math.random().toString(36).slice(2) + Date.now().toString(36); wr(KEY, { ...c, salt, hash: await sha(salt + a) }); wr(FK, null); c2(); unlock();
        };
      });
    };
  });
}
function hide() { locked = false; buf = ''; clearInterval(tick); if (el) el.style.display = 'none'; }
function unlock() { try { localStorage.setItem('ah_lock_i', '0'); } catch (e) {} hide(); try { opts.intruder && opts.intruder(false); } catch (e) {} }

export function initLock(o = {}) {
  opts = o; if (lockCfg()) showLock();
  document.addEventListener('visibilitychange', () => {
    const c = lockCfg(); if (!c) return;
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (!locked && hiddenAt && Date.now() - hiddenAt >= (c.to || 0) * 1000) showLock();
  });
}
export const lockOn = () => !!lockCfg();
export const relock = () => { locked = false; showLock(); };

// ---------- সেটিংস থেকে ----------
export function lockPanel(uname = '') {
  const c = lockCfg(); const av = bioAvail();
  const nameBox = `<label>লক স্ক্রিনে দেখানোর নাম (বাংলায়)</label><input id="pf_uname" type="text" value="${String(uname).replace(/"/g, '&quot;')}" placeholder="যেমন: আব্দুল্লাহ আল মামুন" autocomplete="off"><button class="btn ghost" data-act="pf-uname">নাম সংরক্ষণ করুন</button>`;
  const seg = (act, cur, l) => `<div class="seg wrap">${l.map(([v, t]) => `<button data-act="${act}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  if (!c) return `<p class="sub">অ্যাপ খুললেই PIN (এবং ফোনে থাকলে ফিঙ্গারপ্রিন্ট/ফেস) চাইবে। ফোন অন্যের হাতে গেলেও আপনার হিসাব দেখা যাবে না।</p><button class="btn pri" data-act="lk-on">অ্যাপ লক চালু করুন</button>${nameBox}`;
  return `<p class="sub">অ্যাপ লক চালু আছে (${bn(c.len)} সংখ্যার PIN)।</p>
  <label>কতক্ষণ পর আবার লক হবে (অ্যাপ থেকে বেরিয়ে গেলে)</label>${seg('lk-to', c.to || 0, [[0, 'তাৎক্ষণিক'], [60, '১ মিনিট'], [300, '৫ মিনিট']])}
  <label>ফিঙ্গারপ্রিন্ট / ফেস দিয়ে খোলা</label>${av ? `<button class="btn ${c.bio ? 'pri' : 'ghost'}" data-act="lk-bio">${c.bio ? 'চালু আছে — বন্ধ করুন' : 'চালু করুন'}</button>` : `<p class="sub">এই ফোনে বায়োমেট্রিক পাওয়া যায়নি। ফোনের সেটিংসে ফিঙ্গারপ্রিন্ট বা ফেস যোগ করে আবার দেখুন। (PIN সবসময় কাজ করবে।)</p>`}
  <button class="btn ghost" data-act="lk-chg">PIN বদলান</button><button class="btn danger-fill" data-act="lk-off">অ্যাপ লক বন্ধ করুন</button>${nameBox}`;
}
function pinSheet(title, needOld, done) {
  const c = lockCfg();
  openSheet(`<h3>${title}</h3>${needOld ? '<label>এখনকার PIN</label><input id="lk0" type="password" inputmode="numeric" maxlength="6" autocomplete="off">' : ''}
  <label>PIN কত সংখ্যার?</label><div class="seg wrap" id="lkl"><button data-l="4" class="${(c && c.len === 6) ? '' : 'on'}">৪ সংখ্যা</button><button data-l="6" class="${(c && c.len === 6) ? 'on' : ''}">৬ সংখ্যা</button></div>
  <label>নতুন PIN</label><input id="lk1" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><label>আবার লিখুন</label><input id="lk2" type="password" inputmode="numeric" maxlength="6" autocomplete="off">
  <p class="err" id="lke"></p><button class="btn ghost" data-no>বাতিল</button><button class="btn pri" data-ok>সংরক্ষণ</button>`, sh => {
    let len = (c && c.len === 6) ? 6 : 4; const err = t => sh.querySelector('#lke').textContent = t;
    sh.querySelector('#lkl').onclick = e => { const b = e.target.closest('button'); if (!b) return; len = +b.dataset.l; sh.querySelectorAll('#lkl button').forEach(x => x.classList.toggle('on', x === b)); };
    sh.querySelector('[data-no]').onclick = closeSheet;
    sh.querySelector('[data-ok]').onclick = async () => {
      if (needOld) { const o = sh.querySelector('#lk0').value; if ((await sha(c.salt + o)) !== c.hash) return err('এখনকার PIN ভুল'); }
      const a = sh.querySelector('#lk1').value, b = sh.querySelector('#lk2').value;
      if (!new RegExp('^\\d{' + len + '}$').test(a)) return err(`PIN ঠিক ${bn(len)}টি সংখ্যার হতে হবে (ইংরেজি/বাংলা সংখ্যা ছাড়া অন্য কিছু নয়)`);
      if (a !== b) return err('দুটি PIN মেলেনি');
      const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
      wr(KEY, { len, salt, hash: await sha(salt + a), to: c ? c.to : 60, bio: c ? !!c.bio : false }); wr(FK, null); closeSheet(); done();
    };
    setTimeout(() => { const f = sh.querySelector(needOld ? '#lk0' : '#lk1'); f && f.focus({ preventScroll: true }); }, 200);
  });
}
export function lockAction(act, v, done) {
  const c = lockCfg();
  if (act === 'lk-on') return pinSheet('অ্যাপ লক চালু করুন', false, () => { toast('অ্যাপ লক চালু হয়েছে'); done(); });
  if (act === 'lk-chg') return pinSheet('PIN বদলান', true, () => { toast('PIN বদলানো হয়েছে'); done(); });
  if (act === 'lk-to') { wr(KEY, { ...c, to: +v }); return done(); }
  if (act === 'lk-bio') {
    if (c.bio) { wr(KEY, { ...c, bio: false }); return done(); }
    toast('এখন আঙুল বা মুখ দিয়ে যাচাই করুন'); return bioAsk(ok => { if (ok) { wr(KEY, { ...c, bio: true }); toast('ফিঙ্গারপ্রিন্ট/ফেস চালু হয়েছে'); } else toast('যাচাই হয়নি — চালু করা হয়নি'); done(); });
  }
  if (act === 'lk-off') {
    openSheet(`<h3>অ্যাপ লক বন্ধ করবেন?</h3><label>এখনকার PIN দিন</label><input id="lk0" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><p class="err" id="lke"></p><button class="btn ghost" data-no>বাতিল</button><button class="btn danger-fill" data-ok>বন্ধ করুন</button>`, sh => {
      sh.querySelector('[data-no]').onclick = closeSheet;
      sh.querySelector('[data-ok]').onclick = async () => { if ((await sha(c.salt + sh.querySelector('#lk0').value)) !== c.hash) { sh.querySelector('#lke').textContent = 'PIN ভুল'; return; } wr(KEY, null); wr(FK, null); closeSheet(); toast('অ্যাপ লক বন্ধ হয়েছে'); done(); };
    });
  }
}
