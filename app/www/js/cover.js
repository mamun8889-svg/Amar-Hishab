// ব্যালেন্স কার্ড "কভার" — শুধু UI; আয়-ব্যয়/সিঙ্ক/লক লজিক ছোঁয়া হয়নি।
// সংরক্ষণ: localStorage "ah_cover" (JSON); লোগো: IndexedDB (শুধু ফোনে)।
import { QUOTES } from './quotes.js';
const KEY = 'ah_cover', AUTO = 8000;
const DEF = { on: true, m: 'lat', color: '#14452f', bg: 'd', lang: 'off', topics: [], title: '' };
const PRE = [['#14452f', 'গাঢ় সবুজ'], ['#12304a', 'নীল'], ['#2d1b4e', 'বেগুনি'], ['#4a2a14', 'বাদামি'], ['#8e1b1b', 'খেরো লাল']];
const TYPES = [['lat', 'জালি পর্দা'], ['kh', 'খেরোর খাতা'], ['hold', 'ধরে রাখুন']];
const HEX = /^#[0-9a-f]{6}$/i;
let CFG = { ...DEF }, LOGO = '', BG = '', uid = 0;
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') CFG = { ...DEF, ...j }; } catch (e) {}
if (!HEX.test(CFG.color)) CFG.color = DEF.color;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(CFG)); } catch (e) {} };

// ---- IndexedDB (লোগো/ছবি) ----
const idb = () => new Promise((ok, no) => { try { const r = indexedDB.open('ah_cover', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
const idbGet = k => idb().then(d => new Promise(ok => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result || ''); q.onerror = () => ok(''); })).catch(() => '');
const idbSet = (k, v) => idb().then(d => new Promise(ok => { const t = d.transaction('kv', 'readwrite'); v ? t.objectStore('kv').put(v, k) : t.objectStore('kv').delete(k); t.oncomplete = () => ok(true); t.onerror = () => ok(false); })).catch(() => false);

const LANGS = [['off', 'বন্ধ'], ['ar', 'আরবি'], ['en', 'ইংরেজি'], ['fa', 'ফারসি'], ['ur', 'উর্দু']];
const TOPICS = [...new Set(QUOTES.map(q => q.topic))];
let REMOTE = [];
try { const j = JSON.parse(localStorage.getItem('ah_quotes_c') || 'null'); if (j && Array.isArray(j.items)) REMOTE = j.items; } catch (e) {}
const ymd = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
function todayQ() {
  if (CFG.lang !== 'off') { const r = REMOTE.find(x => x && x.date === ymd() && x.lang === CFG.lang && x.text && x.bn); if (r) return { text: String(r.text), bn: String(r.bn), source: String(r.source || ''), topic: String(r.topic || ''), lang: r.lang, long: String(r.text).length > 70 }; }
  if (CFG.lang === 'off' || !LANGS.some(l => l[0] === CFG.lang)) return null;
  let L = QUOTES.filter(q => !(CFG.topics || []).length || CFG.topics.includes(q.topic)); if (!L.length) L = QUOTES;
  const n = new Date(), doy = Math.floor((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(n.getFullYear(), 0, 0)) / 864e5);
  const q = L[doy % L.length]; return { ...q, text: q[CFG.lang], lang: CFG.lang };
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sq = (c, r) => `<rect x="9" y="9" width="26" height="26" class="${c}"${r ? ' transform="rotate(45 22 22)"' : ''}/>`;
const star = sz => `<svg viewBox="0 0 44 44" width="${sz}" height="${sz}" aria-hidden="true" class="cvst">${sq('cvs')}${sq('cvs', 1)}</svg>`;
const tile = (flip) => { const id = 'cvp' + (++uid); return `<svg class="cvt${flip ? ' fl' : ''}" width="100%" height="100%" aria-hidden="true"><defs><pattern id="${id}" width="44" height="44" patternUnits="userSpaceOnUse">${sq('cvs')}${sq('cvs', 1)}<circle cx="0" cy="0" r="2.2" class="cvg"/><circle cx="44" cy="0" r="2.2" class="cvg"/><circle cx="0" cy="44" r="2.2" class="cvg"/><circle cx="44" cy="44" r="2.2" class="cvg"/></pattern></defs><rect width="100%" height="100%" fill="url(#${id})"/></svg>`; };
const FP = '<svg viewBox="0 0 24 24" class="cvfp" aria-hidden="true"><path d="M12 3a7 7 0 0 0-7 7v3M19 10v6a7 7 0 0 1-3 5.7M8 20.5A8 8 0 0 1 8 12a4 4 0 0 1 8 0v4.5M12 12v6M8.5 12v4.5"/></svg>';

export function install({ getName, repaint, fetchQuotes }) {
  // দিনে একবার অনলাইন বাণী নামিয়ে ক্যাশ; ব্যর্থ হলে ভেতরের ৩০টিই চলে
  const syncQ = async () => { try { const d = localStorage.getItem('ah_quotes_d'); if (d === ymd() || !fetchQuotes) return; const l = await Promise.race([fetchQuotes(), new Promise((_, no) => setTimeout(no, 8000))]); if (!Array.isArray(l)) return; REMOTE = l.filter(x => x && typeof x.text === 'string' && ['ar', 'en', 'fa', 'ur'].includes(x.lang)).map(x => ({ lang: x.lang, text: x.text, bn: x.bn || '', source: x.source || '', topic: x.topic || '', date: x.date || '' })); localStorage.setItem('ah_quotes_c', JSON.stringify({ items: REMOTE })); localStorage.setItem('ah_quotes_d', ymd()); repaint(); } catch (e) {} };
  setTimeout(syncQ, 4000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncQ(); });
  const logoImg = sz => LOGO ? `<img class="cvlg" src="${LOGO}" alt="" width="${sz}" height="${sz}">` : `<span class="cvlg df" style="width:${sz}px;height:${sz}px">${star(Math.round(sz * .72))}</span>`;
  const quote = () => { const q = todayQ(); return q ? `<div class="cvqb l-${q.lang}${q.long ? ' lg' : ''}"><span dir="auto" class="cvmt">${esc(q.text)}</span><span class="cvbn">${esc(q.bn)}</span><small class="cvsr">${esc(q.source)}</small></div>` : ''; };
  const phrase = () => quote() || '<span dir="auto" class="cvar">بِسْمِ اللَّهِ</span>';
  const useImg = () => CFG.bg === 'img' && BG;
  const ov = 'linear-gradient(rgba(0,0,0,.42),rgba(0,0,0,.42))';
  const full = () => useImg() ? ` style="background-image:${ov},url(${BG});background-size:100% 100%,cover;background-position:center"` : '';
  const half = side => useImg() ? ` style="background-image:${ov},url(${BG});background-size:100% 100%,200% 100%;background-position:center,${side} center"` : '';
  const cover = () => {
    const m = CFG.m;
    if (m === 'kh') return `<div class="cvc cvk${useImg() ? ' cvim' : ''}" role="button" tabindex="0" aria-label="খাতা খুলুন"${full()}><i class="cvsp"></i><i class="cvsw"></i><div class="cvkm">${quote() ? logoImg(26) + quote() : logoImg(38) + `<b>${esc(CFG.title || getName())}</b>`}<small>খাতা খুলতে ট্যাপ করুন</small></div></div>`;
    if (m === 'hold') return `<div class="cvc cvh${useImg() ? ' cvim' : ''}" role="button" tabindex="0" aria-label="ধরে রেখে দেখুন"${full()}>${quote() ? quote() : FP}<b>${quote() ? 'ধরে রাখুন' : 'ধরে রাখলে দেখা যাবে'}</b></div>`;
    const pl = '<div class="cvq">' + phrase() + '</div>';
    return `<div class="cvc cvlt" role="button" tabindex="0" aria-label="পর্দা খুলুন"><div class="cvl"${half('left')}>${useImg() ? '' : tile(1)}<div class="cvw L">${pl}</div></div><div class="cvr"${half('right')}>${useImg() ? '' : tile(0)}<div class="cvw R">${pl}</div></div><i class="cvseam"></i><small class="cvhint">টেনে বা ট্যাপে খুলুন</small></div>`;
  };
  const wrap = inner => !CFG.on ? inner : `<div class="cvbox cv-${CFG.m}${todayQ() ? ' cvqt' : ''}" data-cv="${CFG.m}" style="--cc:${CFG.color}"><div class="cvin" aria-hidden="true">${inner}</div>${cover()}<i class="cvcd"></i></div>`;

  // ---- খোলা/বন্ধ ----
  const T = new WeakMap(), rm = () => window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function setOpen(box, on, auto = true) {
    clearTimeout(T.get(box)); box.classList.remove('drag');
    if (rm()) box.classList.add('rm');
    box.style.setProperty('--p', on ? 1 : 0); box.classList.toggle('opened', on);
    const inn = box.querySelector('.cvin'); if (inn) inn.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on && auto && box.dataset.cv !== 'hold') T.set(box, setTimeout(() => setOpen(box, false), AUTO + (rm() ? 0 : 1300)));
  }
  const closeAll = () => document.querySelectorAll('.cvbox.opened').forEach(b => { b.classList.add('rm'); setOpen(b, false); setTimeout(() => b.classList.remove('rm'), 60); });
  const openAll = () => document.querySelectorAll('.cvbox[data-cv]:not([data-cv=hold]):not(.cvprev)').forEach(b => setOpen(b, true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') closeAll(); });

  let st = null;
  document.addEventListener('pointerdown', e => {
    const box = e.target.closest && e.target.closest('.cvbox[data-cv]'); if (!box || e.target.closest('.heye,a,button:not(.cvc)')) return;
    st = { box, x: e.clientX, y: e.clientY, drag: false, was: box.classList.contains('opened'), w: box.offsetWidth || 300 };
    if (box.dataset.cv === 'hold') { setOpen(box, true, false); }
    else if (box.dataset.cv === 'lat') { try { box.setPointerCapture(e.pointerId); } catch (x) {} }
  });
  document.addEventListener('pointermove', e => {
    if (!st || st.box.dataset.cv !== 'lat' || st.was) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.drag && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { st.drag = true; st.box.classList.add('drag'); clearTimeout(T.get(st.box)); }
    if (st.drag) st.box.style.setProperty('--p', Math.min(1, Math.abs(dx) / (st.w / 2)).toFixed(3));
  });
  const end = (e, cancel) => {
    if (!st) return; const { box, drag, was } = st, k = box.dataset.cv; st = null;
    if (k === 'hold') return setOpen(box, false);
    if (k === 'lat' && drag) { const p = parseFloat(box.style.getPropertyValue('--p')) || 0; return setOpen(box, !cancel && p > .45); }
    if (cancel) return;
    setOpen(box, !was);
  };
  document.addEventListener('pointerup', e => end(e, false));
  document.addEventListener('pointercancel', e => end(e, true));
  document.addEventListener('pointerleave', e => { if (st && st.box.dataset.cv === 'hold') end(e, true); }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.cvbox[data-cv=hold]')) e.preventDefault(); });
  document.addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('.cvc'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const b = c.closest('.cvbox'); setOpen(b, !b.classList.contains('opened')); } });

  // ---- সেটিংস ----
  const seg = (act, cur, l) => `<div class="seg wrap">${l.map(([v, t]) => `<button data-act="${act}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const settingsHtml = () => {
    const prev = `<div class="cvbox cvprev cv-${CFG.m}${todayQ() ? ' cvqt' : ''}" data-cv="${CFG.m}" style="--cc:${CFG.color}"><div class="cvin" aria-hidden="true"><div class="cvdemo"><span>এই মাসের ব্যালেন্স</span><b>৳১২,৩৪৫</b></div></div>${cover()}<i class="cvcd"></i></div>`;
    const off = !CFG.on;
    return `<h4 class="cvh4">ব্যালেন্স কার্ড কভার</h4>${prev}<p class="sub">${CFG.on ? (CFG.m === 'hold' ? 'প্রিভিউতে ধরে রেখে দেখুন।' : 'প্রিভিউতে টেনে বা ট্যাপ করে দেখুন।') : 'কভার বন্ধ — হোমে কার্ড সবসময় খোলা।'}</p>
    <div class="cvrow"><span>কভার চালু</span><button data-act="cv-on" class="vis ${CFG.on ? 'on' : ''}" role="switch" aria-checked="${CFG.on}">${CFG.on ? 'চালু' : 'বন্ধ'}</button></div>
    ${off ? '' : `<label>ধরন</label>${seg('cv-m', CFG.m, TYPES)}
    <label>রং</label><div class="cvcols">${PRE.map(([c, n]) => `<button data-act="cv-col" data-v="${c}" class="${CFG.color.toLowerCase() === c ? 'on' : ''}" style="background:${c}" aria-label="${n}"></button>`).join('')}<label class="cvpick"><input type="color" id="cv_color" value="${CFG.color}" aria-label="নিজের রং"><span>কাস্টম</span></label></div>
    <label>পটভূমি</label>${seg('cv-bg', CFG.bg, [['d', 'নকশা ও রং'], ['img', 'নিজের ছবি']])}${CFG.bg === 'img' ? `<div class="cvlogo"><button class="btn ghost" data-act="cv-bgpick">${BG ? 'ছবি বদলান' : 'ছবি বাছুন'}</button><button class="btn ghost" data-act="cv-bg-x"${BG ? '' : ' disabled'}>ছবি মুছুন</button></div><input id="cv_bf" type="file" accept="image/*" hidden><p class="sub">ছবি শুধু এই ফোনে থাকে, সিঙ্কে যায় না।</p>` : ''}
    <label>আজকের বাণী</label>${seg('cv-lang', CFG.lang, LANGS)}
    ${CFG.lang !== 'off' ? `<label>বিষয় (না বাছলে সব মিশিয়ে)</label><div class="cvtp">${TOPICS.map(t => `<button data-act="cv-tp" data-v="${esc(t)}" class="${(CFG.topics || []).includes(t) ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : ''}
    <label>খেরোর খাতার নাম (সর্বোচ্চ ২০ অক্ষর)</label><input id="cv_title" type="text" maxlength="20" value="${esc(CFG.title)}" placeholder="${esc(getName())}">
    <label>খাতার লোগো</label><div class="cvlogo" style="--cc:${CFG.color}">${logoImg(44)}<button class="btn ghost" data-act="cv-logo">লোগো বদলান</button><button class="btn ghost" data-act="cv-logo-x"${LOGO ? '' : ' disabled'}>রিসেট</button></div><input id="cv_lf" type="file" accept="image/*" hidden>`}`;
  };

  async function onAct(a, d) {
    if (a === 'cv-on') CFG.on = !CFG.on;
    else if (a === 'cv-m') CFG.m = d.v;
    else if (a === 'cv-col') CFG.color = d.v;
    else if (a === 'cv-lang') CFG.lang = d.v;
    else if (a === 'cv-tp') { const t = new Set(CFG.topics || []); t.has(d.v) ? t.delete(d.v) : t.add(d.v); CFG.topics = [...t]; }
    else if (a === 'cv-bg') { CFG.bg = d.v; if (d.v === 'img' && !BG) { save(); repaint(); setTimeout(() => { const f = document.getElementById('cv_bf'); if (f) f.click(); }, 120); return; } }
    else if (a === 'cv-bgpick') { const f = document.getElementById('cv_bf'); if (f) f.click(); return; }
    else if (a === 'cv-bg-x') { BG = ''; CFG.bg = 'd'; await idbSet('bg', ''); }
    else if (a === 'cv-logo') { const f = document.getElementById('cv_lf'); if (f) f.click(); return; }
    else if (a === 'cv-logo-x') { LOGO = ''; await idbSet('logo', ''); }
    else return;
    save(); repaint();
  }
  const isAct = a => a.startsWith('cv-');
  document.addEventListener('input', e => {
    const t = e.target; if (!t || !t.id) return;
    if (t.id === 'cv_color' && HEX.test(t.value)) { CFG.color = t.value; save(); document.querySelectorAll('.cvbox').forEach(b => b.style.setProperty('--cc', CFG.color)); }
    else if (t.id === 'cv_title') { CFG.title = t.value.slice(0, 20); save(); document.querySelectorAll('.cvk b').forEach(b => b.textContent = CFG.title || getName()); }
  });
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.id) return;
    if (t.id === 'cv_color') repaint();
    if (t.id === 'cv_lf' && t.files && t.files[0]) {
      const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const s = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 128, 128); LOGO = c.toDataURL('image/jpeg', .85); idbSet('logo', LOGO); repaint(); }; im.src = fr.result; }; fr.readAsDataURL(t.files[0]); t.value = '';
    }
  });
  function crop(img) {
    const W = 704, H = 316, iw = img.naturalWidth, ih = img.naturalHeight, base = Math.max(W / iw, H / ih);
    let z = 1, ox = (W - iw * base) / 2, oy = (H - ih * base) / 2;
    const ov = document.createElement('div'); ov.className = 'cvcrop'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'ছবি কাটুন');
    ov.innerHTML = '<h3>ছবি ঠিক করুন</h3><p class="sub">আঙুল টেনে সরান, স্লাইডারে জুম করুন।</p><canvas width="704" height="316"></canvas><div class="cvz"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4M8.5 11h5"/></svg><input type="range" min="1" max="3" step="0.01" value="1" aria-label="জুম"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4M8.5 11h5M11 8.5v5"/></svg></div><div class="cvbt"><button class="btn ghost" data-x>বাতিল</button><button class="btn pri" data-ok>ঠিক আছে</button></div>';
    document.body.appendChild(ov);
    const cv = ov.querySelector('canvas'), cx = cv.getContext('2d'), rg = ov.querySelector('input');
    const cl = () => { const sc = base * z; ox = Math.min(0, Math.max(W - iw * sc, ox)); oy = Math.min(0, Math.max(H - ih * sc, oy)); };
    const draw = () => { cl(); cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); cx.drawImage(img, ox, oy, iw * base * z, ih * base * z); };
    draw();
    rg.oninput = () => { const o = base * z, c = [(W / 2 - ox) / o, (H / 2 - oy) / o]; z = +rg.value; const n = base * z; ox = W / 2 - c[0] * n; oy = H / 2 - c[1] * n; draw(); };
    let g = null;
    cv.onpointerdown = e => { g = { x: e.clientX, y: e.clientY, ox, oy }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    cv.onpointermove = e => { if (!g) return; const k = W / cv.getBoundingClientRect().width; ox = g.ox + (e.clientX - g.x) * k; oy = g.oy + (e.clientY - g.y) * k; draw(); };
    cv.onpointerup = cv.onpointercancel = () => { g = null; };
    ov.querySelector('[data-x]').onclick = () => ov.remove();
    ov.querySelector('[data-ok]').onclick = async () => { draw(); BG = cv.toDataURL('image/jpeg', .85); await idbSet('bg', BG); CFG.bg = 'img'; save(); ov.remove(); repaint(); };
  }
  document.addEventListener('change', e => {
    const t = e.target; if (!t || t.id !== 'cv_bf' || !t.files || !t.files[0]) return;
    const u = URL.createObjectURL(t.files[0]), im = new Image(); im.onload = () => { crop(im); URL.revokeObjectURL(u); }; im.src = u; t.value = '';
  });
  const mid = () => { const n = new Date(), ms = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 5) - n; setTimeout(() => { repaint(); mid(); }, ms); }; mid();
  idbGet('bg').then(v => { if (v) { BG = v; repaint(); } });
  idbGet('logo').then(v => { if (v) { LOGO = v; repaint(); } });
  return { wrap, settingsHtml, onAct, isAct, openAll, closeAll, resync: () => { try { localStorage.removeItem('ah_quotes_d'); } catch (e) {} return syncQ(); } };
}
