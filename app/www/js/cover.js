// ব্যালেন্স কার্ড "কভার" — শুধু UI; আয়-ব্যয়/সিঙ্ক/লক লজিক ছোঁয়া হয়নি।
// সংরক্ষণ: localStorage "ah_cover" (JSON); লোগো: IndexedDB (শুধু ফোনে)।
import { QUOTES } from './quotes.js';
const KEY = 'ah_cover';
const DEF = { on: true, design: 'jali', anim: 'roll', trigger: 'tap', autoclose: 8, color: '#14452f', bg: 'd', lang: 'off', topics: [], title: '' };
const PRE = [['#14452f', 'গাঢ় সবুজ'], ['#12304a', 'নীল'], ['#2d1b4e', 'বেগুনি'], ['#4a2a14', 'বাদামি'], ['#8e1b1b', 'খেরো লাল']];
const DESIGNS = [['jali', 'জালি পর্দা'], ['kheroo', 'খেরোর খাতা'], ['plain', 'সাদামাটা রং'], ['photo', 'নিজের ছবি']];
const ANIMS = [['roll', 'রোল করে গুটানো'], ['fold', 'মাঝ থেকে দুই পাশে ভাঁজ'], ['slide', 'মাঝ থেকে সরে যাওয়া'], ['fade', 'ধীরে মিলিয়ে যাওয়া']];
const HEX = /^#[0-9a-f]{6}$/i;
let CFG = { ...DEF }, LOGO = '', BG = '', uid = 0;
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') CFG = { ...DEF, ...j }; } catch (e) {}
// পুরোনো মান (m: lat/jl, kh, hold/hd) → নতুন ফিল্ডে মাইগ্রেট
if (CFG.m) { const m = CFG.m; if (m === 'lat' || m === 'jl') { CFG.design = 'jali'; CFG.anim = 'slide'; } else if (m === 'kh') { CFG.design = 'kheroo'; CFG.anim = 'roll'; } else if (m === 'hold' || m === 'hd') { CFG.trigger = 'hold'; } delete CFG.m; }
if (!DESIGNS.some(x => x[0] === CFG.design)) CFG.design = 'jali'; if (!ANIMS.some(x => x[0] === CFG.anim)) CFG.anim = 'roll'; if (CFG.trigger !== 'hold') CFG.trigger = 'tap';
CFG.autoclose = [0, 5, 8, 15].includes(+CFG.autoclose) ? +CFG.autoclose : 8;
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
  const imgOn = () => BG && (CFG.design === 'photo' || CFG.bg === 'img');
  const ovl = 'linear-gradient(rgba(0,0,0,.42),rgba(0,0,0,.42))';
  const hint = () => CFG.trigger === 'hold' ? 'ধরে রাখলে দেখা যাবে' : 'টেনে বা ট্যাপে খুলুন';
  // ---- কভারের "ফেস": পুরো কার্ডের মাপে একটিই উপাদান; অ্যানিমেশন শুধু p থেকে রূপান্তর করে ----
  const faceBg = () => {
    const d = CFG.design, im = imgOn() ? ` style="background-image:${ovl},url(${BG});background-size:100% 100%,cover;background-position:center"` : '';
    if (d === 'jali' && !im) return `<div class="cvbg"><div class="cvbh L">${tile(1)}</div><div class="cvbh R">${tile(0)}</div><i class="cvseam"></i></div>`;
    return `<div class="cvbg${d === 'kheroo' ? ' kh' : ''}"${im}>${d === 'kheroo' ? '<i class="cvsp"></i><i class="cvsw"></i>' : ''}${d === 'jali' ? '<i class="cvseam"></i>' : ''}</div>`;
  };
  const faceTx = () => {
    const d = CFG.design;
    if (d === 'jali') return `<div class="cvtx"><div class="cvq">${phrase()}</div><small class="cvhint">${hint()}</small></div>`;
    if (d === 'kheroo') return `<div class="cvtx"><div class="cvkm">${quote() ? logoImg(26) + quote() : logoImg(38) + `<b>${esc(CFG.title || getName())}</b>`}<small>${CFG.trigger === 'hold' ? 'ধরে রাখুন' : 'খাতা খুলতে ট্যাপ করুন'}</small></div></div>`;
    return `<div class="cvtx"><div class="cvpl">${quote() || `${FP}<b>${hint()}</b>`}${quote() ? `<small>${CFG.trigger === 'hold' ? 'ধরে রাখুন' : 'ট্যাপ বা টানুন'}</small>` : ''}</div></div>`;
  };
  const face = () => `<div class="cvf">${faceBg()}${faceTx()}</div>`;
  const cover = () => {
    const a = CFG.anim, f = face();
    const inner = a === 'roll' ? `<div class="cvpg">${f}</div><i class="cvrl"></i>` : a === 'fade' ? `<div class="cvfd">${f}</div>` : `<div class="cvhalf L">${f}</div><div class="cvhalf R">${face()}</div>`;
    return `<div class="cvc" role="button" tabindex="0" aria-label="কভার">${inner}</div>`;
  };
  const wrap = inner => !CFG.on ? inner : `<div class="cvbox${todayQ() ? ' cvqt' : ''}" data-cv="${CFG.design}" data-anim="${CFG.anim}" data-trig="${CFG.trigger}" style="--cc:${CFG.color};--ac:${CFG.autoclose}s"><div class="cvin" aria-hidden="true">${inner}</div>${cover()}<i class="cvcd"></i></div>`;

  // ---- অগ্রগতি p (০=ঢাকা, ১=খোলা) → রূপান্তর; rAF + CSS ভেরিয়েবল ----
  const rm = () => window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  const bez = (x1, y1, x2, y2) => t => { if (t <= 0 || t >= 1) return t; let a = t; for (let i = 0; i < 8; i++) { const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, x = ((ax * a + bx) * a + cx) * a - t, d = (3 * ax * a + 2 * bx) * a + cx; if (Math.abs(x) < 1e-5 || !d) break; a -= x / d; } const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by; return ((ay * a + by) * a + cy) * a; };
  const EASE = bez(.55, 0, .25, 1), EASE2 = bez(.42, 0, .58, 1);
  function setP(box, p) {
    p = Math.max(0, Math.min(1, p)); box._p = p; const W = box._W = box.offsetWidth || 300, a = box.dataset.anim, S = (k, v) => box.style.setProperty(k, v);
    S('--p', p.toFixed(4)); S('--W', W + 'px');
    if (a === 'roll') { const rw = 22 * Math.sqrt(p); S('--rw', rw.toFixed(1)); S('--pw', Math.max(0, W * (1 - p) - rw).toFixed(1)); }
    else if (a === 'fold') { const hw = (W / 2) * (1 - p) + 18 * p; S('--hw', hw.toFixed(1)); S('--sx', (hw / (W / 2)).toFixed(4)); S('--sh', Math.sin(p * Math.PI).toFixed(3)); }
    else if (a === 'fade') { S('--to', Math.max(0, 1 - p / .6).toFixed(3)); S('--bo', Math.max(0, Math.min(1, 1 - (p - .2) / .8)).toFixed(3)); S('--bl', (6 * p).toFixed(2) + 'px'); S('--sc', (1 + .04 * p).toFixed(4)); box.classList.toggle('thru', 1 - (p - .2) / .8 < .05); }
  }
  const aria = (box, on) => { const i = box.querySelector('.cvin'); if (i) i.setAttribute('aria-hidden', on ? 'false' : 'true'); };
  function go(box, to, dur, ease) {
    cancelAnimationFrame(box._raf); clearTimeout(box._tm); box.classList.remove('cdon');
    const on = to >= 1; box.classList.toggle('opened', on); aria(box, on);
    const from = box._p || 0, t0 = performance.now(), fin = () => { if (on && CFG.trigger === 'tap' && CFG.autoclose && !box.classList.contains('cvprev') || on && box.classList.contains('cvprev') && CFG.trigger === 'tap' && CFG.autoclose) { box.classList.add('cdon'); box._tm = setTimeout(() => go(box, 0, dur0(box, 0)), CFG.autoclose * 1000); } };
    if (rm() || !dur) { setP(box, to); return fin(); }
    const step = now => { const k = Math.min(1, (now - t0) / dur); setP(box, from + (to - from) * (ease || EASE)(k)); if (k < 1) box._raf = requestAnimationFrame(step); else fin(); };
    box._raf = requestAnimationFrame(step);
  }
  const dur0 = (box, to) => CFG.trigger === 'hold' ? (to ? 600 : 500) : box.dataset.anim === 'fade' ? (to ? 2200 : 1200) : box.dataset.anim === 'roll' ? 1400 : 1300;
  const open = (box, to) => go(box, to, dur0(box, to), box.dataset.anim === 'fade' ? EASE2 : EASE);
  const closeAll = () => document.querySelectorAll('.cvbox.opened').forEach(b => { cancelAnimationFrame(b._raf); clearTimeout(b._tm); b.classList.remove('opened', 'cdon'); aria(b, false); setP(b, 0); });
  const openAll = () => document.querySelectorAll('.cvbox[data-cv]:not(.cvprev)').forEach(b => { if (b.dataset.trig !== 'hold') open(b, 1); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') closeAll(); });
  new MutationObserver(() => document.querySelectorAll('.cvbox:not([data-init])').forEach(b => { b.dataset.init = 1; setP(b, 0); })).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', () => document.querySelectorAll('.cvbox').forEach(b => setP(b, b._p || 0)));

  let st = null;
  document.addEventListener('pointerdown', e => {
    const box = e.target.closest && e.target.closest('.cvbox[data-cv]'); if (!box || e.target.closest('a,button')) return;
    const hold = box.dataset.trig === 'hold'; cancelAnimationFrame(box._raf); clearTimeout(box._tm); box.classList.remove('cdon');
    st = { box, x: e.clientX, y: e.clientY, drag: false, was: box.classList.contains('opened'), p0: box._p || 0, w: box.offsetWidth || 300, hold };
    if (hold) return go(box, 1, dur0(box, 1));
    try { box.setPointerCapture(e.pointerId); } catch (x) {}
  });
  document.addEventListener('pointermove', e => {
    if (!st || st.hold) return; const dx = e.clientX - st.x, dy = e.clientY - st.y, a = st.box.dataset.anim;
    if (!st.drag && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { st.drag = true; st.box.classList.add('drag'); }
    if (!st.drag) return;
    const dist = a === 'fade' ? Math.hypot(dx, dy) / 120 : (a === 'roll' && !st.was ? Math.max(0, -dx) : Math.abs(dx)) / st.w;
    setP(st.box, st.was ? 1 - dist : dist);
  });
  const end = cancel => {
    if (!st) return; const { box, drag, was, hold } = st; st = null; box.classList.remove('drag');
    if (hold) return open(box, 0);
    if (drag) { const p = box._p || 0; return open(box, !cancel && p > (was ? .65 : .4) ? 1 : 0); }
    if (cancel) return open(box, was ? 1 : 0);
    open(box, was ? 0 : 1);
  };
  document.addEventListener('pointerup', () => end(false));
  document.addEventListener('pointercancel', () => end(true));
  document.addEventListener('pointerleave', e => { if (st && st.hold && e.target === st.box) end(true); }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.cvbox[data-trig=hold]')) e.preventDefault(); });
  document.addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('.cvc'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const b = c.closest('.cvbox'); open(b, b.classList.contains('opened') ? 0 : 1); } });

  // ---- সেটিংস ----
  const seg = (act, cur, l) => `<div class="seg wrap">${l.map(([v, t]) => `<button data-act="${act}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const settingsHtml = () => {
    const prev = `<div class="cvbox cvprev${todayQ() ? ' cvqt' : ''}" data-cv="${CFG.design}" data-anim="${CFG.anim}" data-trig="${CFG.trigger}" style="--cc:${CFG.color};--ac:${CFG.autoclose}s"><div class="cvin" aria-hidden="true"><div class="cvdemo"><span>এই মাসের ব্যালেন্স</span><b>৳১২,৩৪৫</b></div></div>${cover()}<i class="cvcd"></i></div>`;
    const off = !CFG.on;
    return `<h4 class="cvh4">ব্যালেন্স কার্ড কভার</h4>${prev}<p class="sub">${CFG.on ? (CFG.trigger === 'hold' ? 'প্রিভিউতে ধরে রেখে দেখুন।' : 'প্রিভিউতে ট্যাপ করুন বা টেনে দেখুন।') : 'কভার বন্ধ — হোমে কার্ড সবসময় খোলা।'}</p>
    <div class="cvrow"><span>কভার চালু</span><button data-act="cv-on" class="vis ${CFG.on ? 'on' : ''}" role="switch" aria-checked="${CFG.on}">${CFG.on ? 'চালু' : 'বন্ধ'}</button></div>
    ${off ? '' : `<label>কভার ডিজাইন</label>${seg('cv-design', CFG.design, DESIGNS)}
    <label>খোলার অ্যানিমেশন</label><div class="cvanims" role="radiogroup">${ANIMS.map(([v, t]) => `<button role="radio" aria-checked="${CFG.anim === v}" data-act="cv-anim" data-v="${v}" class="cvopt${CFG.anim === v ? ' on' : ''}"><i class="aic a-${v}"><u></u><u></u></i><span>${t}</span></button>`).join('')}</div>
    <label>খোলার ধরন</label>${seg('cv-trig', CFG.trigger, [['tap', 'ট্যাপ বা টেনে খুলুন'], ['hold', 'ধরে রাখলে দেখা যাবে']])}
    ${CFG.trigger === 'tap' ? `<label>অটো-ক্লোজ</label>${seg('cv-ac', CFG.autoclose, [[5, '৫ সেকেন্ড'], [8, '৮ সেকেন্ড'], [15, '১৫ সেকেন্ড'], [0, 'বন্ধ']])}` : ''}
    <label>রং</label><div class="cvcols">${PRE.map(([c, n]) => `<button data-act="cv-col" data-v="${c}" class="${CFG.color.toLowerCase() === c ? 'on' : ''}" style="background:${c}" aria-label="${n}"></button>`).join('')}<label class="cvpick"><input type="color" id="cv_color" value="${CFG.color}" aria-label="নিজের রং"><span>কাস্টম</span></label></div>
    <label>পটভূমি</label>${seg('cv-bg', CFG.bg === 'img' || CFG.design === 'photo' ? 'img' : 'd', [['d', 'নকশা ও রং'], ['img', 'নিজের ছবি']])}<div class="cvlogo"><button class="btn ghost" data-act="cv-bgpick">${BG ? 'ছবি বদলান' : 'ছবি বাছুন'}</button><button class="btn ghost" data-act="cv-bg-x"${BG ? '' : ' disabled'}>ছবি মুছুন</button></div><input id="cv_bf" type="file" accept="image/*" hidden><p class="sub">ছবি শুধু এই ফোনে থাকে, সিঙ্কে যায় না।</p>
    <label>আজকের বাণী</label>${seg('cv-lang', CFG.lang, LANGS)}
    ${CFG.lang !== 'off' ? `<label>বিষয় (না বাছলে সব মিশিয়ে)</label><div class="cvtp">${TOPICS.map(t => `<button data-act="cv-tp" data-v="${esc(t)}" class="${(CFG.topics || []).includes(t) ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : ''}
    <label>খেরোর খাতার নাম (সর্বোচ্চ ২০ অক্ষর)</label><input id="cv_title" type="text" maxlength="20" value="${esc(CFG.title)}" placeholder="${esc(getName())}">
    <label>খাতার লোগো</label><div class="cvlogo" style="--cc:${CFG.color}">${logoImg(44)}<button class="btn ghost" data-act="cv-logo">লোগো বদলান</button><button class="btn ghost" data-act="cv-logo-x"${LOGO ? '' : ' disabled'}>রিসেট</button></div><input id="cv_lf" type="file" accept="image/*" hidden>`}`;
  };

  let pendPhoto = false;
  async function onAct(a, d) {
    if (a === 'cv-on') CFG.on = !CFG.on;
    else if (a === 'cv-design') { if (d.v === 'photo' && !BG) { pendPhoto = true; const f = document.getElementById('cv_bf'); if (f) f.click(); return; } CFG.design = d.v; }
    else if (a === 'cv-anim') CFG.anim = d.v;
    else if (a === 'cv-trig') CFG.trigger = d.v;
    else if (a === 'cv-ac') CFG.autoclose = +d.v;
    else if (a === 'cv-col') CFG.color = d.v;
    else if (a === 'cv-lang') CFG.lang = d.v;
    else if (a === 'cv-tp') { const t = new Set(CFG.topics || []); t.has(d.v) ? t.delete(d.v) : t.add(d.v); CFG.topics = [...t]; }
    else if (a === 'cv-bg') { if (d.v === 'img') { if (!BG) { pendPhoto = false; const f = document.getElementById('cv_bf'); if (f) f.click(); return; } CFG.bg = 'img'; } else { CFG.bg = 'd'; if (CFG.design === 'photo') CFG.design = 'jali'; } }
    else if (a === 'cv-bgpick') { const f = document.getElementById('cv_bf'); if (f) f.click(); return; }
    else if (a === 'cv-bg-x') { BG = ''; CFG.bg = 'd'; if (CFG.design === 'photo') CFG.design = 'jali'; await idbSet('bg', ''); }
    else if (a === 'cv-logo') { const f = document.getElementById('cv_lf'); if (f) f.click(); return; }
    else if (a === 'cv-logo-x') { LOGO = ''; await idbSet('logo', ''); }
    else return;
    save(); repaint();
  }
  const isAct = a => a.startsWith('cv-');
  document.addEventListener('input', e => {
    const t = e.target; if (!t || !t.id) return;
    if (t.id === 'cv_color' && HEX.test(t.value)) { CFG.color = t.value; save(); document.querySelectorAll('.cvbox').forEach(b => b.style.setProperty('--cc', CFG.color)); }
    else if (t.id === 'cv_title') { CFG.title = t.value.slice(0, 20); save(); document.querySelectorAll('.cvkm b').forEach(b => b.textContent = CFG.title || getName()); }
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
    ov.querySelector('[data-ok]').onclick = async () => { draw(); BG = cv.toDataURL('image/jpeg', .85); await idbSet('bg', BG); CFG.bg = 'img'; if (pendPhoto) { CFG.design = 'photo'; pendPhoto = false; } save(); ov.remove(); repaint(); };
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
