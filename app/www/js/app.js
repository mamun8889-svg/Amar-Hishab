import { loadData, cloud, validId } from './data.js';
import { DEFAULT_LOGO } from './logo.js';
import { initLock, isLocked, lockPanel, lockAction, lockOn, relock } from './lock.js';
import { toBn, fmt, tk, num, monthLabel, shiftMonth, todayStr, dayLabel, esc, starSvg, starPoints, download, MONTHS } from './util.js';
import { toast, openSheet, closeSheet, formSheet, confirmSheet, menuSheet, dateText, viewPhoto } from './ui.js';
import { SEED } from './seed.js';
import { xlsx } from './xlsx.js';
import { install as installFm, KINDS as FMK } from './fm.js';
import { install as installNt } from './notes.js';
import { install as installPl } from './plan.js';
import { install as installSm } from './smart.js';
import { install as installRp } from './report.js';
import { install as installCv } from './cover.js';
import { gdReady, gdOn, gdExpired, gdInfo, gdConnect, gdOff, gdUpload } from './gdrive.js';
import { buildInsights, detailHtml } from './insight.js';
import { P, DASH, ACCENTS, DEF, setPrefs, loadLocal, saveLocal, applyPrefs, appName, logo, brandHtml, normalize } from './prefs.js';

let D;
const $app = document.getElementById('app');
const S = { me: null, target: null, month: todayStr().slice(0, 7), book: 'expense', q: '', fq: '', fperiod: 'all', pgroup: '', authMode: null, authErr: '', busy: false, av: { name: '', id: '' }, loaded: {}, appCfg: { signup: true } };
const DB = { notes: [], tx: [], people: [], ln: [], acc: [], xf: [], settings: null, funds: [], ftx: {}, fpeople: {}, users: [], plan: [] };
const subs = { main: [], fund: {} };
const TYPE_L = { income: 'আয়', expense: 'ব্যয়', loan: 'ঋণ পরিশোধ', saving: 'সঞ্চয়' };
const isSuper = () => S.me && S.me.role === 'super';
const txPath = () => `users/${S.target}/tx`;
const settings = () => ({ start: 0, inc: SEED.personal.inc, exp: SEED.personal.exp, ...(DB.settings || {}) });

// ---------- সাবস্ক্রিপশন ----------
function unbind() { fm.reset(); subs.main.forEach(u => u()); subs.main = []; Object.values(subs.fund).forEach(a => a.forEach(u => u())); subs.fund = {}; DB.tx = []; DB.notes = []; DB.plan = []; DB.people = []; DB.ln = []; DB.acc = []; DB.xf = []; DB.settings = null; DB.funds = []; DB.ftx = {}; DB.fpeople = {}; DB.users = []; S.loaded = {}; }
function bind() {
  if (S.padd) setTimeout(() => { const t = S.padd; S.padd = ''; if (S.intr) return; try { txForm(null, t); } catch (e) {} }, 1200);
  unbind(); if (!S.me) return;
  const me = S.me.uid; fm.watch(subs.main, bump);
  subs.main.push(D.watch(txPath(), l => { DB.tx = l.filter(t => t.date); S.loaded.tx = 1; bump(); }));
  subs.main.push(D.watch(`users/${S.target}/notes`, l => { DB.notes = l; bump(); }));
  subs.main.push(D.watch(`users/${S.target}/plan`, l => { DB.plan = l; bump(); }));
  subs.main.push(D.watch(`users/${S.target}/acc`, l => { DB.acc = l; bump(); }));
  subs.main.push(D.watch(`users/${S.target}/xf`, l => { DB.xf = l.filter(x => x.date && x.from && x.to); bump(); }));
  subs.main.push(D.watch(`users/${S.target}/people`, l => { DB.people = l; bump(); }));
  subs.main.push(D.watch(`users/${S.target}/ln`, l => { DB.ln = l.filter(x => x.date && x.pid); bump(); }));
  subs.main.push(D.watch(`users/${S.target}/meta`, l => { DB.settings = l.find(x => x.id === 'settings') || null; const pf = l.find(x => x.id === 'prefs'); if (pf) { const { id, ...o } = pf; setPrefs(o); saveLocal(); applyPrefs(); } bump(); }));
  subs.main.push(D.watch('funds', l => { DB.funds = l.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); S.loaded.funds = 1; syncFundSubs(); bump(); }, isSuper() ? {} : { where: ['memberIds', 'array-contains', me] }));
  if (isSuper()) subs.main.push(D.watch('quotes', l => { DB.quotes = l.sort((x, y) => String(y.date || '').localeCompare(String(x.date || ''))); bump(); }));
  if (isSuper()) subs.main.push(D.watch('users', l => { DB.users = l.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); bump(); }));
}
function syncFundSubs() {
  const ids = new Set(DB.funds.map(f => f.id));
  for (const id of Object.keys(subs.fund)) if (!ids.has(id)) { subs.fund[id].forEach(u => u()); delete subs.fund[id]; delete DB.ftx[id]; delete DB.fpeople[id]; }
  for (const id of ids) if (!subs.fund[id]) subs.fund[id] = [
    D.watch(`funds/${id}/tx`, l => { DB.ftx[id] = l; paint(); }),
    D.watch(`funds/${id}/people`, l => { DB.fpeople[id] = l; paint(); })];
}
let MEMO = {}; const bump = () => { MEMO = {}; paint(); };
let raf = 0; function paint() { if (!S.me || raf) return; raf = requestAnimationFrame(() => { raf = 0; render(); }); }

// ---------- হিসাবের গণনা ----------
const monthTx = m => (MEMO['mt' + m] ||= DB.tx.filter(t => t.date.slice(0, 7) === m));
const LK = { lend: { l: 'ধার দিলাম', s: 1 }, repay_in: { l: 'ফেরত পেলাম', s: -1 }, borrow: { l: 'ধার নিলাম', s: -1 }, repay_out: { l: 'ফেরত দিলাম', s: 1 } };
const lnCash = x => x.ex ? 0 : -(LK[x.kind] ? LK[x.kind].s : 0) * (+x.amt || 0);
const ftCash = x => { const f = String(x.from).startsWith('p:'), t = String(x.to).startsWith('p:'); return (t ? 1 : 0) * (+x.amt || 0) - (f ? 1 : 0) * (+x.amt || 0); };
function sums(m) { const r = { income: 0, expense: 0, loan: 0, saving: 0, lnCash: 0 }; fm.FM.ftx.forEach(x => { if (x.date.slice(0, 7) === m) r.lnCash += ftCash(x); }); monthTx(m).forEach(t => { if (r[t.type] !== undefined) r[t.type] += +t.amt || 0; }); DB.ln.forEach(x => { if (x.date.slice(0, 7) === m) r.lnCash += lnCash(x); }); return r; }
function opening(m) { let o = accAll().reduce((s, a) => s + (+a.open || 0), 0); fm.FM.ftx.forEach(x => { if (x.date.slice(0, 7) < m) o += ftCash(x); }); DB.tx.forEach(t => { if (t.date.slice(0, 7) < m) o += (t.type === 'income' ? 1 : -1) * (+t.amt || 0); }); DB.ln.forEach(x => { if (x.date.slice(0, 7) < m) o += lnCash(x); }); return o; }
const closing = m => { const s = sums(m); return opening(m) + s.income - s.expense - s.loan - s.saving + s.lnCash; };
const DEF_ACC = [{ id: 'cash', name: 'Cash', e: '💵', c: '#1d9d73' }, { id: 'bkash', name: 'bKash', e: '📱', c: '#d6336c' }, { id: 'bank', name: 'Bank', e: '🏦', c: '#2f6fd6' }];
const accAll = () => DB.acc.length ? DB.acc.slice().sort((a, b) => (a.order || 0) - (b.order || 0) || (a.createdAt || 0) - (b.createdAt || 0)) : DEF_ACC.map((a, i) => ({ ...a, open: i === 0 ? +settings().start || 0 : 0, order: i }));
const accVis = () => accAll().filter(a => !a.h);
const accId = x => { const l = accAll(); return l.some(a => a.id === x) ? x : l[0].id; };
const accName = id => (accAll().find(a => a.id === id) || {}).name || '—';
const lastAcc = () => { try { return localStorage.getItem('ah_lastacc') || ''; } catch (e) { return ''; } };
const defAcc = () => { const v = accVis(); return (v.find(a => a.id === lastAcc()) || v[0] || accAll()[0]).id; };
function accStats(id, m) { const k = 'as' + id + '|' + (m || ''); return MEMO[k] ||= accStats0(id, m); }
function accStats0(id, m) {
  const r = { income: 0, expense: 0, other: 0, tin: 0, tout: 0, lnIn: 0, lnOut: 0 };
  DB.tx.forEach(t => { if ((m && t.date.slice(0, 7) !== m) || accId(t.acc) !== id) return; const a = +t.amt || 0; if (t.type === 'income') r.income += a; else if (t.type === 'expense') r.expense += a; else r.other += a; });
  DB.ln.forEach(x => { if ((m && x.date.slice(0, 7) !== m) || accId(x.acc) !== id) return; const c = lnCash(x); if (c > 0) r.lnIn += c; else r.lnOut -= c; });
  DB.xf.forEach(x => { if (m && x.date.slice(0, 7) !== m) return; const a = +x.amt || 0; if (accId(x.to) === id) r.tin += a; if (accId(x.from) === id) r.tout += a; });
  fm.FM.ftx.forEach(x => { if (m && x.date.slice(0, 7) !== m) return; const a = +x.amt || 0; if (x.to === 'p:' + id) r.tin += a; if (x.from === 'p:' + id) r.tout += a; });
  r.net = r.income - r.expense - r.other + r.lnIn - r.lnOut + r.tin - r.tout; return r;
}
const accBal = a => (+a.open || 0) + accStats(a.id).net;
async function ensureAccs() {
  if (DB.acc.length) return;
  const now = Date.now(); const ops = accAll().map((a, i) => ({ op: 'set', path: `users/${S.target}/acc`, id: a.id, data: { name: a.name, e: a.e, c: a.c, open: a.open || 0, h: false, order: i, createdAt: now + i } }));
  await D.batch(ops);
}
function pStats(p) {
  const es = DB.ln.filter(x => x.pid === p.id); let net = 0, lend = 0, borrow = 0, rin = 0, rout = 0, last = '';
  es.forEach(x => { const a = +x.amt || 0; net += (LK[x.kind]?.s || 0) * a; if (x.kind === 'lend') lend += a; else if (x.kind === 'borrow') borrow += a; else if (x.kind === 'repay_in') rin += a; else if (x.kind === 'repay_out') rout += a; if (x.date > last) last = x.date; });
  net = Math.round(net * 100) / 100;
  return { es, net, lend, borrow, rin, rout, last, st: es.length === 0 ? 'new' : net > 0 ? 'get' : net < 0 ? 'give' : 'done' };
}
function fundStats(f, period = 'all') {
  const tx = (DB.ftx[f.id] || []).filter(t => period === 'all' || (t.date || '').slice(0, 7) === period);
  const heads = [...(f.heads || [])]; const known = new Set(heads);
  tx.forEach(t => { const h = t.head || ''; if (!known.has(h) && (+t.amt || 0) > 0) { known.add(h); heads.push(h); } });
  const per = heads.map(h => { const i = tx.filter(t => t.type === 'in' && (t.head || '') === h).reduce((s, t) => s + (+t.amt || 0), 0), o = tx.filter(t => t.type === 'out' && (t.head || '') === h).reduce((s, t) => s + (+t.amt || 0), 0); return { h: h || 'অনির্দিষ্ট', i, o, b: i - o }; });
  const i = per.reduce((s, x) => s + x.i, 0), o = per.reduce((s, x) => s + x.o, 0);
  return { per, i, o, b: i - o, n: tx.filter(t => (+t.amt || 0) > 0).length, tx };
}
const fundBalance = f => fundStats(f).b;
const canEditFund = f => isSuper() || (f.members && f.members[S.me.uid] && f.members[S.me.uid].r === 'editor');
const canManageFund = f => isSuper() || f.createdBy === S.me.uid || canEditFund(f);

// ---------- রুট ----------
function route() { const h = (location.hash || '#/home').replace(/^#\/?/, '').split('/'); return { name: h[0] || 'home', a: h[1], b: h[2], c: h[3] }; }
const go = h => { if (location.hash === h) paint(); else location.hash = h; };
function closeDr(then) { document.body.classList.remove('dopen'); if (then) location.hash = then; }
function toggleDrawer() { document.body.classList.toggle('dopen'); }
function exitApp() { try { if (window.Android && window.Android.exit) return window.Android.exit(); } catch (e) {} try { window.close(); } catch (e) {} }
function exitAsk() {
  if (document.getElementById('sheetRoot').classList.contains('open')) return;
  openSheet(`<h3>অ্যাপ থেকে বের হতে চান?</h3><button class="btn ghost" data-no>বাতিল</button><button class="btn danger-fill" data-ok>বের হয়ে যান</button>`, sh => { sh.querySelector('[data-no]').onclick = closeSheet; sh.querySelector('[data-ok]').onclick = exitApp; });
}

// ---------- Back স্ট্যাক: প্রতিবার ঠিক আগের পাতায় ফেরা ----------
const NAV = [location.hash || '#/home']; let navBack = false;
const navBase = h => { const q = h.split('/'); if (q[1] === 'fund' || q[1] === 'fm') return q.slice(0, 3).join('/'); if (q[1] === 'book') return q.slice(0, 2).join('/'); return h; };
window.addEventListener('hashchange', () => {
  const h = location.hash || '#/home'; if (navBack) { navBack = false; return; }
  const top = NAV[NAV.length - 1]; if (top === h) return;
  if (top && navBase(top) === navBase(h)) NAV[NAV.length - 1] = h; else NAV.push(h);
  if (NAV.length > 80) NAV.shift();
});
function navReset() { NAV.length = 0; NAV.push(location.hash || '#/home'); }
let sheetDirty = false;
document.addEventListener('input', e => { const sh = e.target.closest && e.target.closest('#sheetRoot .sheet'); if (sh && sh.querySelector('[data-ok], button[type=submit]') && e.target.type !== 'search') sheetDirty = true; });
new MutationObserver(() => { const sr = document.getElementById('sheetRoot'); if (sr && !sr.classList.contains('open')) sheetDirty = false; }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
function miniConfirm(msg, okTxt) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'mcf'; d.innerHTML = `<div class="mcb" role="dialog"><p>${esc(msg)}</p><button class="btn ghost" data-n>না, থাকুন</button><button class="btn danger-fill" data-y>${esc(okTxt)}</button></div>`;
    document.body.appendChild(d); const end = v => { d.remove(); res(v); }; d.querySelector('[data-n]').onclick = () => end(false); d.querySelector('[data-y]').onclick = () => end(true); d.onclick = e => { if (e.target === d) end(false); };
  });
}
window.__back = function () {
  if (isLocked()) { try { window.Android && window.Android.exit && window.Android.exit(); } catch (e) {} return true; }
  const sr = document.getElementById('sheetRoot');
  if (sr && sr.classList.contains('open')) {
    const shut = () => { sheetDirty = false; const c = sr.querySelector('[data-close]'); if (c) c.click(); else closeSheet(); };
    if (sheetDirty) { miniConfirm('পরিবর্তনগুলো সংরক্ষণ করা হয়নি। বের হতে চান?', 'হ্যাঁ, বের হব').then(y => { if (y) shut(); }); return true; }
    shut(); return true;
  }
  if (document.body.classList.contains('dopen')) { document.body.classList.remove('dopen'); return true; }
  if (!S.me) { exitAsk(); return true; }
  while (NAV.length > 1) { NAV.pop(); const prev = NAV[NAV.length - 1]; if (prev !== (location.hash || '#/home')) { navBack = true; location.hash = prev; return true; } }
  if (route().name !== 'home') { navReset(); NAV.length = 0; NAV.push('#/home'); navBack = true; location.hash = '#/home'; return true; }
  exitAsk(); return true;
};
window.addEventListener('hashchange', () => { S.q = S.pendQ || ''; S.pendQ = ''; { const rr = route(); if (rr.name === 'book' && rr.a) S.bt = ['income', 'expense', 'transfer', 'loan', 'all'].includes(rr.a) ? rr.a : 'all'; } S.fq = ''; document.body.classList.remove('dopen'); scrollTo(0, 0); paint(); });

// ---------- রেন্ডার ----------
const INTR_MSG = ['🕵️ অ্যাপের নিরাপত্তা-প্রহরী আপনাকে খেয়াল করছে… (মজা করে বলা 😄)', '🤔 PIN মনে করার জন্য একটু সময় নিন।', '😎 মালিক হলে PIN নিশ্চয়ই জানেন!', '🔐 অ্যাপ বলছে: আগে পরিচয় দিন, তারপর প্রবেশ করুন।'];
const INTR_FOOT = ['🤭 তিনবার ভুল হয়েছে, কিন্তু হাল ছাড়ার চেষ্টা বেশ প্রশংসনীয়!', '😎 PIN জানলে এতবার চেষ্টা করতে হতো না!', '😄 আরেকটু মনে করে দেখুন, PIN হয়তো খুব কাছেই!', '🙂 ধৈর্য ধরুন — সঠিক PIN-ই একমাত্র চাবি।'];
let INTR_T = 0;
function renderIntruder() {
  let n = 0; try { n = +localStorage.getItem('ah_intr_n') || 0; localStorage.setItem('ah_intr_n', String(n + 1)); } catch (e) {}
  clearInterval(INTR_T); let k = 0;
  $app.innerHTML = `<div class="intr"><div class="intr-grid"></div><div class="intr-c">
    <div class="intr-ic"><span class="ring"></span><svg viewBox="0 0 64 64" width="84" height="84" aria-hidden="true"><path d="M32 4 52 12v16c0 14-8.5 25-20 31C20.500 53 12 42 12 28V12z" fill="#13224f" stroke="#5b7cff" stroke-width="2.500"/><rect x="22" y="28" width="20" height="16" rx="3" fill="#dbe4ff"/><path d="M26 28v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#dbe4ff" stroke-width="3"/><circle cx="32" cy="36" r="2.500" fill="#13224f"/><circle cx="50" cy="48" r="11" fill="#f59e0b" stroke="#0b1230" stroke-width="2"/><path d="M50 42v7" stroke="#0b1230" stroke-width="2.800" stroke-linecap="round"/><circle cx="50" cy="53" r="1.700" fill="#0b1230"/></svg></div>
    <h1>🚨 আরে ভাই! ধরা খেয়ে গেলেন! 😂</h1>
    <p class="intr-s"><b>৩ বার ভুল PIN দেওয়া হয়েছে!</b><br>মনে হচ্ছে আপনি মালিক নন…<br>কিন্তু চেষ্টা দেখে বোঝা যাচ্ছে আত্মবিশ্বাসের অভাব নেই! 😎</p>
    <div class="intr-b">🔒 প্রবেশ সাময়িকভাবে বন্ধ</div>
    <p class="intr-r" id="intrR">${INTR_MSG[0]}</p>
    <p class="intr-n">আপনার ডেটা নিরাপদ রাখতে প্রবেশ সাময়িকভাবে সীমিত করা হয়েছে।</p>
    <button class="intr-o" data-act="intr-owner">🔑 আমি মালিক — PIN দিয়ে প্রবেশ করুন</button>
    <p class="intr-f">${INTR_FOOT[n % INTR_FOOT.length]}</p></div></div>`;
  INTR_T = setInterval(() => { const e = document.getElementById('intrR'); if (!e || !S.intr) return clearInterval(INTR_T); k = (k + 1) % INTR_MSG.length; e.textContent = INTR_MSG[k]; }, 4000);
  scrollTo(0, 0);
}
function render() {
  if (!S.me) return renderAuth();
  if (S.intr) return renderIntruder();
  const sy = scrollY, r = route(); let body = '';
  try { body = r.name === 'book' ? viewBook(r) : r.name === 'funds' ? viewFunds() : r.name === 'fund' ? viewFund(r) : r.name === 'loans' ? viewLoans() : r.name === 'loan' ? viewLoan(r) : r.name === 'budget' ? pl.viewPlan() : r.name === 'smart' ? sm.view() : r.name === 'search' ? viewSearch() : r.name === 'notes' ? nt.viewNotes() : r.name === 'note' ? nt.viewNote(r) : r.name === 'cats' ? viewCats() : r.name === 'accounts' ? viewAccounts() : r.name === 'reports' ? viewReports() : r.name === 'fm' ? fm.view(r) : r.name === 'custom' ? viewCustom() : r.name === 'settings' || r.name === 'me' ? viewSettings() : r.name === 'admin' && isSuper() ? viewAdmin() : viewHome(); }
  catch (e) { console.error(e); (S.errs ||= []).push(String(e.stack || e).slice(0, 300)); body = `<div class="empty"><b>কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।</b><a class="btn pri" href="#/home">হোমে যান</a></div>`; }
  $app.innerHTML = shell(r, body);
  scrollTo(0, sy); nt.afterRender(); fitIns(); afterAnim(r);
}
let LR = '', CU = '';
function afterAnim(r) {
  try {
    const k = r.name + '/' + (r.a || ''), mn = document.querySelector('main'); if (mn && LR !== k) { LR = k; mn.classList.add('pgin'); }
    if (r.name !== 'home' || !S.loaded.tx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ck = S.month + '|' + S.me.uid; if (CU === ck) return; CU = ck;
    document.querySelectorAll('.ov3 b').forEach(el => { const t0 = el.textContent, neg = /[−-]/.test(t0), n = parseFloat(t0.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^0-9.]/g, '')); if (!isFinite(n) || n === 0) return; const st = performance.now(); const f = now => { const q = Math.min(1, (now - st) / 650), v = Math.round(n * (1 - Math.pow(1 - q, 3))); el.textContent = q < 1 ? tk(neg ? -v : v) : t0; if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  } catch (e) {}
}
const I = {
  menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg>',
  loan: '<svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
  rep: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  wallet: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h13v4M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14h2"/></svg>',
  cog: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
  funds: '<svg viewBox="0 0 24 24"><path d="M3 9l9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>',
  cats: '<svg viewBox="0 0 24 24"><path d="M12 3l4 7H8zM4 14h7v7H4zM17.5 14a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M20.2 14.6A8.3 8.3 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z"/><path fill="currentColor" d="M17.6 3.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/></svg>',
  theme: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24"><path d="M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9.5a4.2 4.2 0 0 1-.5 8.5zM12 17v-6M9.5 13.5L12 11l2.5 2.5"/></svg>',
  me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  admin: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
  mosque: '<svg viewBox="0 0 24 24"><path d="M12 3c1.5 2 3.5 2.6 3.5 5.2a3.5 3.5 0 0 1-7 0C8.5 5.6 10.5 5 12 3zM4 21V13l3-2M20 21V13l-3-2M4 21h16M10 21v-4a2 2 0 0 1 4 0v4"/></svg>',
  books: '<svg viewBox="0 0 24 24"><path d="M4 4h4v16H4zM10 4h4v16h-4zM16.2 5.2l3.8-1 3 15.2-3.8 1z" transform="translate(-1 0) scale(.96)"/></svg>',
  wifi: '<svg viewBox="0 0 24 24"><path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.3" r="1" fill="currentColor"/></svg>',
  box: '<svg viewBox="0 0 24 24"><path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
};
const abtn = (cls, ic, l, k) => `<button class="ab ${cls}" data-act="quick" data-k="${k}">${ic}<span>${l}</span></button>`;
function actBar(r) {
  if (r.name === 'home' || r.name === 'book') return '';
  if (r.name === 'loans') return abtn('out', I.plus, 'নতুন ব্যক্তি', 'ln-person');
  if (r.name === 'notes') return `<button class="ab in" data-act="nt-new">${I.plus}<span>নতুন নোট</span></button>`;
  if (r.name === 'cats') return abtn('in', I.plus, 'আয়ের খাত', 'cat-income') + abtn('out', I.plus, 'ব্যয়ের খাত', 'cat-expense');
  if (r.name === 'loan') return ''; /* v6.0: দ্রুত বোতাম পেজের উপরে */
  if (false) { const p = DB.people.find(x => x.id === r.a); if (!p) return ''; const n = pStats(p).net; return abtn('in', I.plus, 'ধার দিলাম', 'ln-lend') + abtn('out', I.minus, 'ধার নিলাম', 'ln-borrow') + (n > 0 ? abtn('in', I.plus, 'ফেরত পেলাম', 'ln-repay_in') : n < 0 ? abtn('out', I.minus, 'ফেরত দিলাম', 'ln-repay_out') : ''); }
  if (r.name === 'funds') return abtn('out', I.plus, 'নতুন ম্যানেজমেন্ট', 'new-fund');
  if (r.name === 'accounts') return abtn('in', I.plus, 'নতুন অ্যাকাউন্ট', 'acc-new') + abtn('out', I.loan, 'ট্রান্সফার', 'xf-new') + abtn('out', I.cog, 'ফান্ডে', 'fmft:x');
  if (r.name === 'fm') { const tb = r.b || 'dash'; if (tb === 'ppl') return abtn('out', I.plus, FMK[r.a]?.pn || 'নতুন', 'fmpn:' + r.a); return ''; }
  if (r.name === 'reports' || r.name === 'settings' || r.name === 'me') return '';
  if (r.name === 'fund') { const f = DB.funds.find(x => x.id === r.a); if (!f || !canEditFund(f) || r.b !== 'people') return ''; return abtn('out', I.plus, 'পরিচিতি যোগ', 'f-person'); }
  return '';
}
const buzz = (ms = 12) => { try { if (P.haptic !== 'off' && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const qLoan = kind => { if (!DB.people.length) { toast('আগে একজন ব্যক্তি যোগ করুন'); return personForm(); } menuSheet(kind === 'lend' ? 'কাকে ধার দিলেন?' : 'কার কাছ থেকে ধার নিলেন?', [...DB.people.map(p => ({ l: p.name, f: () => lnForm(p, null, kind, { kind }) })), { l: '＋ নতুন ব্যক্তি', f: () => personForm() }]); };
function ctxOf(r) {
  if (r.name === 'fm' && fm.KS.includes(r.a)) return { type: 'fund', kind: 'fm', id: r.a, color: fm.cfg(r.a).c1 };
  if (r.name === 'fund') { const f = DB.funds.find(x => x.id === r.a); if (f && canEditFund(f)) return { type: 'fund', kind: 'fd', id: r.a, color: f.color || '' }; }
  return { type: 'personal' };
}
const NAVR = new Set(['home', 'book', 'loans', 'loan', 'smart', 'reports', 'accounts', 'budget', 'notes', 'cats', 'search']);
function shell(r, body) {
  const viewing = S.target !== S.me.uid; const tn = viewing ? (DB.users.find(u => u.id === S.target) || {}).name || 'অন্য ব্যবহারকারী' : '';
  const fnd = r.name === 'fund' ? DB.funds.find(x => x.id === r.a) : null;
  const lp = r.name === 'loan' ? DB.people.find(x => x.id === r.a) : null;
  const fk = r.name === 'fm' ? fm.cfg(r.a) : null;
  const ntn = r.name === 'note' ? nt.byId(r.a) : null; const title = ntn ? ((ntn.ic || '') + ' ' + (ntn.title || 'নোট')).trim() : fk ? fk.name : lp ? lp.name : { book: 'হিসাব', funds: 'ফান্ড ও ম্যানেজমেন্ট', loans: 'ঋণ/ধার', notes: 'আমার নোট', search: 'খুঁজুন', smart: 'স্মার্ট সহায়ক', note: 'নোট', budget: 'বাজেট ও লক্ষ্য', cats: 'খাতসমূহ', reports: 'রিপোর্ট', accounts: 'টাকা/অ্যাকাউন্ট', custom: 'কাস্টমাইজেশন সেন্টার', settings: 'সেটিংস', me: 'সেটিংস', admin: 'অ্যাডমিন প্যানেল' }[r.name] || (fnd ? (fnd.icon || '') + ' ' + fnd.name : 'ফান্ড');
  const back = r.name === 'fm' ? (r.b === 'person' ? `#/fm/${r.a}/ppl` : '#/home') : r.name === 'custom' ? '#/settings' : r.name === 'fund' ? '#/funds' : r.name === 'loan' ? '#/loans' : r.name === 'note' ? '#/notes' : r.name === 'admin' || r.name === 'funds' || r.name === 'cats' ? '#/settings' : '#/home';
  const left = r.name === 'home' ? `<a class="brand hbrand" href="#/home">${brandHtml(38).replace('<span class="bn">', '<span class="bw"><span class="bn">')}<small class="bdt">${esc(dateText(todayStr()).replace('·', '•'))}</small></span></a>` : `<a class="hb" href="${back}" aria-label="ফিরে যান">${I.back}</a><span class="ttl">${esc(title)}</span>`;
  const bnt = (h, ic, l, on, c) => `<a class="bn2 ${c}${on ? ' on' : ''}" href="${h}"><i class="bi">${ic}</i><span>${l}</span></a>`;
  const dm = (h, ic, l, on) => `<a class="dm${on ? ' on' : ''}" href="${h}">${ic}<span>${l}</span></a>`;
  const bar = actBar(r);
  const n = r.name;
  const NAVALL = true, ctx = ctxOf(r), fabCol = ctx.type === 'fund' ? ctx.color : '';
  const hOn = n === 'home' || n === 'fm' || n === 'fund' || n === 'funds' || n === 'admin' || n === 'custom' || n === 'settings' || n === 'me';
  const dk = isDark(), thb = r.name === 'home' ? `<button class="hb thm" data-act="theme-toggle" aria-label="${dk ? 'দিনের মোড' : 'রাতের মোড'}" title="${dk ? 'দিনের মোড' : 'রাতের মোড'}">${dk ? I.sun : I.moon}</button>` : '';
  const sbt = NAVR.has(r.name) && r.name !== 'search' ? `<a class="hb" href="#/search" aria-label="খুঁজুন"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></a>` : '';
  return `<header class="top">${left}${thb}${sbt}<button class="hb" data-act="menu" aria-label="মেনু">${I.menu}</button></header>
  ${viewing ? `<div class="banner"><span><b>${esc(tn)}</b>-এর খাতা দেখছেন — আপনি সুপার এডমিন</span><button data-act="back-self">নিজের খাতায় ফিরুন</button></div>` : ''}
  <main>${body}</main>
  ${bar ? `<div class="actbar hasnav">${bar}</div>` : ''}
  ${NAVALL ? `<nav class="bnav"${fabCol ? ` style="--fab:${fabCol}"` : ''} aria-label="প্রধান মেনু">${bnt('#/home', I.home, 'হোম', hOn, 'h1')}${bnt('#/book/all', I.book, 'হিসাব', n === 'book', 'h2')}${bnt('#/accounts', I.wallet, 'টাকা', n === 'accounts', 'h3')}<button class="bfab" data-act="qa" aria-label="নতুন এন্ট্রি"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>${bnt('#/notes', I.note, 'নোট', n === 'notes' || n === 'note', 'h4')}${bnt('#/reports', I.rep, 'রিপোর্ট', n === 'reports', 'h5')}${bnt('#/smart', I.spark, 'স্মার্ট', n === 'smart', 'h6')}</nav>` : ''}
  <div class="dscrim" data-act="menu"></div>
  <aside class="drawer" aria-label="মেনু"><div class="dhead">${logo(46)}<span class="bn">${esc(appName())}</span></div>
  ${dm('#/budget', I.target, 'বাজেট ও লক্ষ্য', n === 'budget')}${dm('#/loans', I.loan, 'ঋণ/ধার', n === 'loans' || n === 'loan')}${dm('#/search', I.search, 'সব জায়গায় খুঁজুন', n === 'search')}
  <div class="dsep"></div>${fm.KS.map(k => { const c = fm.cfg(k); return dm('#/fm/' + k, c.logo ? `<img class="lg" src="${esc(c.logo)}" width="22" height="22" alt="">` : fIco('fm_' + k, c.e) ? `<span class="fmi ib">${fIco('fm_' + k, c.e)}</span>` : `<span class="fmi">${esc(c.e)}</span>`, esc(c.name), n === 'fm' && r.a === k); }).join('')}<div class="dsep"></div>${dm('#/settings', I.cog, 'সেটিংস', ['settings', 'me', 'cats', 'funds', 'fund', 'admin', 'custom'].includes(n))}</aside>`;
}
function fabOK(r) {
  if (r.name === 'me' || r.name === 'admin') return false;
  if (r.name === 'fund') { const f = DB.funds.find(x => x.id === r.a); return !!f && canEditFund(f) && r.b !== 'set'; }
  return true;
}
const monthbar = (m, act, cls = '') => `<div class="monthbar ${cls}"><button data-act="${act}" data-d="-1" aria-label="আগের মাস">‹</button><label class="mlabel"><span>${monthLabel(m)}</span></label><button data-act="${act}" data-d="1" aria-label="পরের মাস">›</button></div>`;
const amtCls = t => t === 'income' ? 'inc' : t === 'loan' ? 'loan' : t === 'saving' ? 'sav' : 'exp';

// ---------- হোম ----------
const PAL = ['#ff5a1f', '#2f6fd6', '#141210', '#f0b400', '#e5484d', '#1d9d73', '#0fa3b1', '#a0522d', '#ff8a4c', '#8e44ad', '#d6336c', '#6f675c'];
const hue = s => { let x = 0; for (const ch of String(s)) x = (x * 31 + ch.codePointAt(0)) >>> 0; return PAL[x % PAL.length]; };
const DEF_META = { 'বেতন বাবদ': ['💰', '#1d9d73'], 'হাদিয়া বাবদ': ['🎁', '#d6336c'], 'পরিবারের জন্য': ['👨‍👩‍👧‍👦', '#e5484d'], 'মেয়ের জন্য': ['👧', '#8e44ad'], 'স্ত্রীর জন্য': ['👩', '#0fa3b1'], 'নিজের জন্য': ['👤', '#6f675c'], 'ঘরের জন্য': ['🏠', '#2f6fd6'], 'নাস্তা বাবদ': ['☕', '#ff8a4c'], 'অন্যান্য': ['📦', '#a0522d'] };
const catListAll = () => catList();
const catList = () => { const st = settings(); if (Array.isArray(st.cats)) return st.cats; const mk = (n, type) => ({ id: type + ':' + n, name: n, type, e: DEF_META[n]?.[0] || '🏷️', c: DEF_META[n]?.[1] || hue(n) }); return [...st.inc.map(n => mk(n, 'income')), ...st.exp.map(n => mk(n, 'expense'))]; };
const catInfo = (n, type) => { if (type === 'person') return { e: [...String(n).trim()][0] || '•', c: hue(n) }; const l = catList(); const c = l.find(x => x.name === n && (!type || x.type === type)) || l.find(x => x.name === n); return c ? { e: c.e, c: c.c } : { e: DEF_META[n]?.[0] || '🏷️', c: DEF_META[n]?.[1] || hue(n) }; };
const catOpts = (type, cur) => { const o = catList().filter(x => x.type === type && (!x.h || x.name === cur)).map(x => ({ v: x.name, l: x.name, e: x.e, c: x.c })); if (cur && !o.some(x => x.v === cur)) { const i = catInfo(cur, type); o.push({ v: cur, l: cur, e: i.e, c: i.c }); } return o; };
const cic = (n, type) => { const i = catInfo(n, type); return `<span class="cic" style="background:${i.c}">${esc(i.e)}</span>`; };
const cicE = (e, c) => `<span class="cic" style="background:${c}">${e}</span>`;
function donut(items, total, small, big, type, col) {
  const R = 78, C = 2 * Math.PI * R; let off = 0;
  const segs = total > 0 ? items.map(([n, v]) => { const len = v / total * C, gap = items.length > 1 ? Math.min(4, len * .4) : 0; const s = `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${(col ? col(n) : catInfo(n, type)).c}"${type && type !== 'fm' && type !== 'person' && !String(n).startsWith('আরও') ? ` data-act="catgo" data-c="${esc(n)}" data-t="${type}" style="cursor:pointer"` : ''} stroke-width="30" stroke-dasharray="${Math.max(len - gap, .5)} ${C}" stroke-dashoffset="${-off}"/>`; off += len; return s; }).join('') : '';
  return `<div class="donut"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--chip)" stroke-width="30"/>${segs}</svg><div class="mid"><small>${small}</small><b>${big}</b></div></div>`;
}
const allItems = () => (MEMO.items ||= buildItems()).slice();
function buildItems() {
  const L = [];
  DB.tx.forEach(t => { const inc = t.type === 'income', c = inc || t.type === 'expense'; const i = c ? catInfo(t.cat || 'অন্যান্য', t.type) : { e: t.type === 'saving' ? '🐷' : '💳', c: 'var(--' + (t.type === 'saving' ? 'sav' : 'loan') + ')' };
    L.push({ k: 'tx', att: t.att ? 1 : 0, cat: c ? (t.cat || 'অন্যান্য') : '', note: t.note || '', accs: [accId(t.acc)], id: t.id, date: t.date, ts: t.ts || 0, amt: +t.amt || 0, sign: inc ? 1 : -1, type: t.type, title: t.item || (c ? t.cat : TYPE_L[t.type]) || '—', sub: [t.item && c ? t.cat : (c ? '' : TYPE_L[t.type]), accName(accId(t.acc)), t.note].filter(Boolean), e: i.e, c: i.c, cls: inc ? 'inc' : amtCls(t.type) }); });
  DB.ln.forEach(x => { const p = DB.people.find(q => q.id === x.pid); const s = -(LK[x.kind]?.s || 0); L.push({ k: 'ln', cat: '', note: x.note || '', person: p ? p.name : '', accs: x.ex ? [] : [accId(x.acc)], id: x.id, date: x.date, ts: x.ts || 0, amt: +x.amt || 0, sign: s, type: 'ln', title: p ? p.name : '—', sub: [LK[x.kind]?.l, x.ex ? 'শুধু এন্ট্রি' : accName(accId(x.acc)), x.note].filter(Boolean), e: p?.e || '🤝', c: 'var(--loan)', cls: 'loan' }); });
  DB.xf.forEach(x => { L.push({ k: 'xf', cat: '', note: x.note || '', accs: [accId(x.from), accId(x.to)], id: x.id, date: x.date, ts: x.ts || 0, amt: +x.amt || 0, sign: 0, type: 'transfer', title: accName(accId(x.from)) + ' → ' + accName(accId(x.to)), sub: ['ট্রান্সফার', x.note].filter(Boolean), e: '🔁', c: 'var(--sav)', cls: 'ldone' }); });
  fm.FM.ftx.forEach(x => { const f = String(x.from).startsWith('p:'), t = String(x.to).startsWith('p:'); if (!f && !t) return; L.push({ k: 'ft', cat: '', note: x.note || '', accs: [], id: x.id, date: x.date, ts: x.ts || 0, amt: +x.amt || 0, sign: 0, type: 'transfer', title: fm.epName(x.from) + ' → ' + fm.epName(x.to), sub: ['ফান্ড ট্রান্সফার', x.note].filter(Boolean), e: '🏛️', c: 'var(--sav)', cls: 'ldone' }); });
  return L;
}
const itemRow = it => `<button class="row" data-act="${it.k === 'tx' ? 'edit-tx' : it.k === 'ln' ? 'ln-edit' : it.k === 'ft' ? 'ft-edit' : 'xf-edit'}" data-id="${esc(it.id)}" data-lp="1">${cicE(esc(it.e), it.c)}<span class="rm"><b>${esc(it.title)}${it.k === 'tx' && it.att ? attIc(attPersonal(), it.id, it) : ''}</b><small>${it.sub.map(esc).join(' · ')}</small></span><span class="amt ${it.cls}">${it.sign > 0 ? '+' : it.sign < 0 ? '−' : ''}${tk(it.amt)}</span></button>`;
const emptyBox = (t) => { const first = t === 'এখনো কোনো হিসাব নেই'; return `<div class="empty3"><i class="eico">${first ? '🪙' : '🔎'}</i><b>${t}</b>${first ? '<small>আপনার প্রথম আয় বা ব্যয় যোগ করুন — মাত্র কয়েক সেকেন্ড।</small><button class="btn pri" data-act="qa">＋ প্রথম এন্ট্রি যোগ করুন</button>' : '<small>অন্য শব্দ বা ফিল্টার দিয়ে আবার চেষ্টা করুন।</small>'}</div>`; };
const totalBal = () => closing('9999-12');
const monthNet = m => { const s = sums(m); return s.income - s.expense - s.loan - s.saving + s.lnCash; };
function secChart(m) {
  const tab = S.htab === 'income' ? 'income' : 'expense';
  const g = {}; monthTx(m).forEach(t => { if (t.type === tab) g[t.cat || 'অন্যান্য'] = (g[t.cat || 'অন্যান্য'] || 0) + (+t.amt || 0); });
  let arr = Object.entries(g).sort((a, b) => b[1] - a[1]); const total = arr.reduce((x, y) => x + y[1], 0);
  const top = arr.slice(0, 5), rest = arr.slice(5), rv = rest.reduce((a, x) => a + x[1], 0); const ch = rv ? [...top, ['আরও ' + toBn(rest.length) + 'টি', rv]] : top;
  const rows = ch.map(([k, v]) => { const more = String(k).startsWith('আরও'); return `<${more ? 'a href="#/reports"' : `button data-act="catgo" data-c="${esc(k)}" data-t="${tab}"`} class="lgr"><i style="background:${catInfo(k, tab).c}"></i><span>${esc(k)}</span><b>${tk(v)}</b><em class="pc">${toBn(Math.round(v / total * 100))}%</em></${more ? 'a' : 'button'}>`; }).join('');
  return `<section class="hcard sec chsec"><div class="tabs3" role="tablist">${[['expense', 'ব্যয়'], ['income', 'আয়']].map(([k, l]) => `<button role="tab" data-act="htab" data-v="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  ${total ? `<div class="cht">${donut(ch, total, '', tk(total), tab)}<div class="lgd">${rows}</div></div>` : `<div class="empty2"><b>এখনো কোনো হিসাব নেই</b></div>`}</section>`;
}
const FDEF = { fm_mosque: ['🕌', 'mosque'], fm_madrasa: ['📚', 'books'], fm_wifi: ['📶', 'wifi'] };
const fIco = (id, e) => { const d = FDEF[id]; if (d && e === d[0]) return I[d[1]]; if (!d && /^🗂/.test(e || '🗂')) return I.box; return ''; };
const fBadge = (id, e) => { const v = fIco(id, e); return v ? `<span class="fi ib">${v}</span>` : `<span class="fi">${esc(e)}</span>`; };
const allFunds = () => [...DB.funds.map(f => ({ id: f.id, name: f.name, icon: f.icon || '🗂', bal: fundBalance(f), href: `#/fund/${f.id}/dash` })), ...fm.KS.map(k => { const c = fm.cfg(k); return { id: 'fm_' + k, name: c.name, icon: c.e, bal: fm.bal(k), href: '#/fm/' + k }; })];
const fundSrc = id => { const f = allFunds().find(x => x.id === id); if (!f) return null; const mk = t => ({ id: t.id, date: t.date, type: t.type === 'in' ? 'income' : 'expense', amt: +t.amt || 0, ts: t.ts || 0, note: t.note || '' });
  if (id.startsWith('fm_')) { const k = id.slice(3), F = fm.FM[k]; const base = F.tx.filter(t => t.date).map(t => { const p = t.who && F.ppl.find(x => x.id === t.who); return { ...mk(t), cat: t.cat || '', item: p ? p.name : '' }; });
    const ep = e => String(e).split(':')[0], xs = fm.FM.ftx.filter(x => ep(x.from) === k || ep(x.to) === k).map(x => { const inn = ep(x.to) === k && ep(x.from) !== k, out = ep(x.from) === k && ep(x.to) !== k; return inn || out ? { id: 'xf_' + x.id, date: x.date, type: inn ? 'income' : 'expense', amt: +x.amt || 0, ts: x.ts || 0, note: x.note || '', cat: inn ? 'ট্রান্সফার (প্রাপ্তি)' : 'ট্রান্সফার (প্রদান)', item: fm.epName ? fm.epName(inn ? x.from : x.to) : '' } : null; }).filter(Boolean);
    const net = l => l.reduce((a, t) => a + (t.type === 'income' ? 1 : -1) * t.amt, 0), op = Math.round(fm.bal(k) - net(base) - net(xs)), ds = [...base, ...xs].map(t => t.date).sort();
    const opening = op ? [{ id: 'open_' + k, date: ds[0] || todayStr(), type: op > 0 ? 'income' : 'expense', amt: Math.abs(op), ts: 0, note: 'শুরুর/প্রারম্ভিক ব্যালেন্স', cat: 'প্রারম্ভিক জের', item: 'আগের জের' }] : [];
    return { name: f.name, slug: k, tx: [...opening, ...base, ...xs] }; }
  return { name: f.name, slug: id, tx: (DB.ftx[id] || []).filter(t => t.date).map(t => ({ ...mk(t), cat: t.head || '', item: t.name || '' })) }; };
async function shareText(title, text) { const C = window.Capacitor; try { if (C?.Plugins?.Share) { await C.Plugins.Share.share({ title, text, dialogTitle: title }); return; } if (navigator.share) { await navigator.share({ title, text }); return; } } catch (e) { if (/cancel|abort/i.test(e.message || e.name || '')) return; } try { await navigator.clipboard.writeText(text); toast('তালিকা কপি হয়েছে — যেখানে ইচ্ছা পেস্ট করুন'); } catch (e) { toast('শেয়ার করা যায়নি'); } }
function auditAll() { const t = todayStr(), out = [], dupKey = x => [x.type, x.date, +x.amt].join('|');
  const scan = (name, list, who) => { const iss = []; const g = {}; list.forEach(x => { (g[dupKey(x)] = g[dupKey(x)] || []).push(x); if (!x.date) iss.push(['তারিখ নেই', who(x), x]); else if (x.date > t) iss.push(['ভবিষ্যতের তারিখ', who(x), x]); if (!(+x.amt > 0)) iss.push(['টাকা শূন্য/ভুল', who(x), x]); });
    Object.values(g).filter(a => a.length > 1 && a[0].date).forEach(a => { const nm = new Set(a.map(who)).size === 1; iss.push([nm ? `একই নামে একই দিনে একই টাকা ×${toBn(a.length)} (প্রায় নিশ্চিত ডুপ্লিকেট)` : `একই দিনে একই টাকা ×${toBn(a.length)} (নাম আলাদা — দেখে নিন)`, a.map(who).join(' / '), a[0]]); }); if (iss.length) out.push({ name, iss }); };
  scan('ব্যক্তিগত হিসাব', DB.tx.map(x => ({ ...x, type: x.type === 'income' ? 'in' : 'out' })), x => x.cat || x.note || '—');
  allFunds().forEach(f => { const sr = fundSrc(f.id); if (sr) scan(f.icon + ' ' + f.name, sr.tx.map(x => ({ ...x, type: x.type })), x => x.item || x.cat || '—'); });
  const n = out.reduce((a, o) => a + o.iss.length, 0);
  openSheet(`<h3>🔍 ভুল খোঁজো</h3>${n ? `<p class="sub">${toBn(n)}টি সন্দেহজনক বিষয় পাওয়া গেছে। এগুলো ভুল হতে পারে, না-ও হতে পারে — আপনি দেখে নিন।</p>` + out.map(o => `<h4 style="margin:12px 0 4px">${esc(o.name)}</h4>` + o.iss.slice(0, 25).map(i => `<div class="dbrow"><span><b>${esc(i[0])}</b><small>${esc(i[1])} · ${esc(i[2].date || '—')} · ${tk(+i[2].amt || 0)}</small></span></div>`).join('') + (o.iss.length > 25 ? `<small>…আরও ${toBn(o.iss.length - 25)}টি</small>` : '')).join('') : '<p class="sub">✅ কোনো সন্দেহজনক এন্ট্রি পাইনি (ডুপ্লিকেট, ভবিষ্যতের তারিখ, শূন্য টাকা)।</p>'}<button class="btn ghost wide" id="cls">বন্ধ করুন</button>`, r => { r.querySelector('#cls').onclick = closeSheet; }); }
function unpaidList(f) { const heads = ['সব খাত', ...(f.heads || [])]; menuSheet('কোন খাতে দেয়নি তা দেখবেন?', heads.map(h => ({ l: h, f: () => { const m = S.month, ppl = (DB.fpeople[f.id] || []), paid = new Set((DB.ftx[f.id] || []).filter(x => x.type === 'in' && (x.date || '').slice(0, 7) === m && (h === 'সব খাত' || x.head === h)).map(x => (x.name || '').trim())); const miss = ppl.filter(p => p.active !== false && !paid.has((p.name || '').trim())); const text = `${f.name} — ${monthLabel(m)}${h === 'সব খাত' ? '' : ' (' + h + ')'}\nযারা এখনো দেননি (${miss.length} জন):\n` + miss.map((p, i) => `${i + 1}. ${p.name}`).join('\n');
  openSheet(`<h3>📋 এই মাসে কে দেয়নি</h3><p class="sub">${esc(f.name)} · ${monthLabel(m)}${h === 'সব খাত' ? '' : ' · ' + esc(h)}<br>${toBn(ppl.length - miss.length)} জন দিয়েছেন, ${toBn(miss.length)} জন বাকি। (নাম মিলিয়ে দেখা হয় — জমার নাম আর পরিচিতির নাম একই হতে হবে।)</p>${miss.length ? miss.map((p, i) => `<div class="dbrow"><span>${esc(p.name)}${p.phone ? `<small> · ${esc(p.phone)}</small>` : ''}</span><button class="mini" data-wn="${i}" aria-label="নোটিশ পাঠান">💬</button></div>`).join('') + '<button class="btn pri wide" id="shr">📤 তালিকা শেয়ার করুন</button>' : '<p class="sub">✅ সবাই দিয়েছেন।</p>'}<button class="btn ghost wide" id="cls">বন্ধ করুন</button>`, r => { r.querySelector('#cls').onclick = closeSheet; const b = r.querySelector('#shr'); if (b) b.onclick = () => shareText(f.name, text); r.querySelectorAll('[data-wn]').forEach(x => x.onclick = () => { const p = miss[+x.dataset.wn], rt = h !== 'সব খাত' && (f.rates || {})[h]; shareText(f.name, `আসসালামু আলাইকুম ${p.name},\n${f.name} — ${monthLabel(m)} মাসের ${h === 'সব খাত' ? 'জমা' : h}${rt ? ' (' + tk(rt) + ')' : ''} এখনো পাওয়া যায়নি। অনুগ্রহ করে সুবিধামতো পরিশোধ করে দিন।\nজাযাকাল্লাহু খাইরান।`); }); }); } }))); }
const attPersonal = () => txPath().replace(/tx$/, 'att'), attFund = id => `funds/${id}/att`;
const photoField = (path, id, has) => ({ k: 'photo', type: 'photo', adv: true, label: 'বিলের ছবি (ঐচ্ছিক)', has: !!(has && id), load: () => D.get(path, id).then(r => (r && r.img) || '') });
async function attSave(path, id, photo, had) { if (photo && photo.startsWith('data:')) { await D.set(path, id, { img: photo, ts: Date.now() }); return 1; } if (photo === '__del') { try { await D.del(path, id); } catch (e) {} return 0; } return had ? 1 : 0; }
const attIc = (path, id, t) => t && t.att ? `<span class="atic" data-act="att-view" data-p="${path}" data-id="${esc(id)}" aria-label="ছবি দেখুন">📎</span>` : '';
// ---------- সব জায়গায় খুঁজুন ----------
const nd = s => String(s == null ? '' : s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).toLowerCase();
function searchAll(raw) {
  const q = nd(raw).trim(); if (!q) return []; const hit = (...a) => a.some(v => v != null && v !== '' && nd(v).includes(q)), R = [];
  DB.tx.forEach(t => hit(t.item, t.cat, t.note, t.person, t.amt) && R.push({ g: '💰 ব্যক্তিগত হিসাব', t: t.item || t.cat || TYPE_L[t.type] || '—', s: [dmy(t.date), TYPE_L[t.type], t.cat, t.note].filter(Boolean).join(' · '), amt: t.amt, d: t.date, act: 'edit-tx', id: t.id }));
  DB.people.forEach(p => hit(p.name, p.phone) && R.push({ g: '🤝 ঋণ/ধার', t: p.name, s: p.phone || '', href: '#/loan/' + p.id }));
  DB.funds.forEach(f => {
    (DB.ftx[f.id] || []).forEach(t => hit(t.name, t.head, t.note, t.phone, t.qty, t.amt) && R.push({ g: '🗂 ' + f.name, t: t.name || '—', s: [dmy(t.date), t.type === 'in' ? 'কালেকশন' : 'খরচ', t.head, t.note].filter(Boolean).join(' · '), amt: t.amt, d: t.date, href: '#/fund/' + f.id + '/' + (t.type === 'in' ? 'in' : 'out') }));
    (DB.fpeople[f.id] || []).forEach(p => hit(p.name, p.guardian, p.phone, p.address) && R.push({ g: '🗂 ' + f.name + ' — ব্যক্তি', t: p.name, s: [p.guardian && 'অভি: ' + p.guardian, p.phone].filter(Boolean).join(' · '), href: '#/fund/' + f.id + '/people' }));
  });
  fm.KS.forEach(k => { const c = fm.cfg(k), X = fm.FM[k]; if (!X) return;
    (X.tx || []).forEach(t => { const p = t.who && (X.ppl || []).find(x => x.id === t.who); hit(t.cat, t.note, p && p.name, t.amt) && R.push({ g: c.e + ' ' + c.name, t: (p && p.name) || t.cat || '—', s: [dmy(t.date), t.type === 'in' ? 'জমা' : 'খরচ', t.cat, t.note].filter(Boolean).join(' · '), amt: t.amt, d: t.date, href: '#/fm/' + k + '/tx' }); });
    (X.ppl || []).forEach(p => hit(p.name, p.guardian, p.phone, p.cls, p.sid) && R.push({ g: c.e + ' ' + c.name + ' — ব্যক্তি', t: p.name, s: [p.guardian && 'অভি: ' + p.guardian, p.phone].filter(Boolean).join(' · '), href: '#/fm/' + k + '/person/' + p.id })); });
  return R.sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 80);
}
function searchList(q) {
  const R = searchAll(q); if (!q.trim()) return '<div class="empty"><p>নাম, ফোন, টাকার অঙ্ক, খাত বা নোটের যেকোনো অংশ লিখুন।</p></div>'; if (!R.length) return '<div class="empty"><p>কিছু পাওয়া যায়নি।</p></div>';
  let last = '', h = ''; R.sort((a, b) => a.g.localeCompare(b.g, 'bn')).forEach(r => { if (r.g !== last) { last = r.g; h += `<h4 class="msh">${esc(r.g)}</h4>`; } const inner = `<span class="rm"><b>${esc(r.t)}</b><small>${esc(r.s || '')}</small></span>${r.amt ? `<span class="amt">${tk(r.amt)}</span>` : ''}`; h += r.act ? `<button class="row" data-act="${r.act}" data-id="${esc(r.id)}">${inner}</button>` : `<a class="row" href="${r.href}">${inner}</a>`; });
  return `<p class="sub">${toBn(R.length)}টি ফলাফল${R.length >= 80 ? ' (প্রথম ৮০টি)' : ''}</p><div class="rows">${h}</div>`;
}
function viewSearch() { return `<input class="search" id="gsq" type="search" placeholder="🔍 সব জায়গায় খুঁজুন — নাম, ফোন, টাকা, নোট…" value="${esc(S.gq || '')}" autocomplete="off" autofocus><div id="gsl">${searchList(S.gq || '')}</div>`; }
const dmy = x => toBn(x.slice(8) + '/' + x.slice(5, 7) + '/' + x.slice(0, 4));
function stmtFund(f, p) {
  const nm = (p.name || '').trim(), l = (DB.ftx[f.id] || []).filter(t => t.type === 'in' && (t.name || '').trim() === nm).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.ts || 0) - (b.ts || 0)), tot = l.reduce((a, t) => a + (+t.amt || 0), 0);
  const per = {}; l.forEach(t => { const h = t.head || 'অন্যান্য'; per[h] = (per[h] || 0) + (+t.amt || 0); });
  return rp.docPdf({ file: `Statement-${todayStr()}-${String(p.id).slice(-4)}`, brand: appName(), title: f.name + ' — স্টেটমেন্ট', name: nm, share: 1, sub: [p.guardian && 'অভিভাবক: ' + p.guardian, p.phone, p.group].filter(Boolean).join(' · ') || f.name,
    summary: [['মোট জমা', tk(tot), '#047857'], ['লেনদেন', toBn(l.length) + 'টি'], ['সর্বশেষ', l.length ? dmy(l[l.length - 1].date) : '—']],
    cols: [{ h: 'তারিখ', w: 2 }, { h: 'বাবদ', w: 3 }, { h: 'বিবরণ', w: 3 }, { h: 'টাকা', w: 2, al: 'right', b: 1 }], rows: l.map(t => [dmy(t.date), t.head || '—', t.note || (t.qty ? String(t.qty) : '') || '—', tk(t.amt)]),
    foot: ['মোট জমা (' + Object.entries(per).map(([h, a]) => h + ' ' + tk(a)).join(', ') + ')', tk(tot)] });
}
const rcptFund = (f, t) => menuSheet('🧾 রশিদ — কোন রূপে?', [['🖼 ছবি (হোয়াটসঅ্যাপে পাঠাতে সুবিধা)', 'png'], ['📄 PDF', 'pdf']].map(([l, k]) => ({ l, f: () => rp.receiptOut({ brand: appName(), no: 'R-' + t.date.replace(/-/g, '').slice(2) + '-' + String(t.id).slice(-3).toUpperCase(), date: t.date, file: `Receipt-${t.date}-${String(t.id).slice(-4)}`, amt: tk(t.amt), lines: [['নাম', t.name || '—'], ['বাবদ', t.head || '—'], ...(t.note ? [['বিবরণ', t.note]] : []), ['ফান্ড', f.name]] }, k) })));
const fundRepCard = id => `<section class="card"><h2>📄 রিপোর্ট (PDF / Excel)</h2><div class="seg"><button data-act="frp" data-f="${id}" data-m="month">📄 মাসিক PDF</button><button data-act="frp" data-f="${id}" data-m="range">📅 তারিখ বেছে PDF</button><button data-act="frp" data-f="${id}" data-m="year">🗓 বাৎসরিক PDF</button></div><div class="seg" style="margin-top:8px"><button data-act="frp" data-f="${id}" data-m="month" data-x="1">📊 মাসিক Excel</button><button data-act="frp" data-f="${id}" data-m="range" data-x="1">📅 তারিখ বেছে Excel</button><button data-act="frp" data-f="${id}" data-m="year" data-x="1">🗓 বাৎসরিক Excel</button></div><button class="btn ghost wide" data-act="audit" style="margin-top:10px">🔍 ভুল খোঁজো (সব হিসাবে)</button><p class="fhint">শুধু এই ফান্ডের হিসাব থাকবে — অন্য ফান্ডের সাথে মিশবে না। (ফান্ডের মধ্যে ট্রান্সফার ও শুরুর জের রিপোর্টে ধরা হয় না।)</p></section>`;
const debtFunds = () => { const on = new Set(P.debtF || []); return allFunds().filter(f => on.has(f.id)).map(f => ({ f, b: f.bal })).filter(x => x.b > 0); };
const fundLiab = () => debtFunds().reduce((a, x) => a + x.b, 0);
function debtSheet() {
  const ps = DB.people.map(p => ({ p, ...pStats(p) })).filter(x => x.net < 0), give = ps.reduce((a, x) => a - x.net, 0), fd = debtFunds(), fl = fd.reduce((a, x) => a + x.b, 0);
  const row = (ic, nm, v, c) => `<div class="dbr"><span class="fi">${ic}</span><span class="dn">${nm}</span><b class="${c}">${tk(v)}</b></div>`;
  openSheet(`<h3>🔴 আমার দেনার বিবরণ</h3><div class="dbl">${give ? `<h4>ব্যক্তিগত ঋণ</h4>${ps.map(x => row('👤', esc(x.p.name), -x.net, 'exp')).join('')}` : ''}${fd.length ? `<h4>ফান্ড থেকে (আমার কাছে জমা)</h4>${fd.map(x => row(esc(x.f.icon || '🗂'), esc(x.f.name), x.b, 'exp')).join('')}` : ''}${give || fd.length ? '' : '<p class="sub">এখন কোনো দেনা নেই।</p>'}<div class="dbr tot"><span class="dn">মোট</span><b class="exp">${tk(give + fl)}</b></div></div><p class="sub">ফান্ডের টাকা আপনার ব্যক্তিগত আয়/ব্যয় বা ব্যালেন্সে যোগ হয় না — শুধু এই দেনার সারাংশে দেখানো হয়। কোন ফান্ড এখানে থাকবে তা “ফান্ড ও ম্যানেজমেন্ট” পেজে ঠিক করুন।</p><button class="btn ghost wide" data-act="debt-close">বন্ধ করুন</button>`, sh => { const b = sh.querySelector('[data-act=debt-close]'); if (b) b.onclick = closeSheet; });
}
function secLoan() {
  const ps = DB.people.map(p => ({ p, ...pStats(p) })).filter(x => x.net !== 0);
  const get = ps.filter(x => x.net > 0).reduce((a, x) => a + x.net, 0), give = ps.filter(x => x.net < 0).reduce((a, x) => a - x.net, 0);
  const top = ps.sort((a, b) => Math.abs(b.net) - Math.abs(a.net)).slice(0, 3);
  const td0 = todayStr(), dues = DB.ln.filter(e => e.due && (e.kind === 'lend' || e.kind === 'borrow')).map(e => ({ e, p: DB.people.find(q => q.id === e.pid) })).filter(o => o.p && pStats(o.p).net !== 0 && (o.e.kind === 'lend' ? pStats(o.p).net > 0 : pStats(o.p).net < 0)).sort((a, b) => a.e.due.localeCompare(b.e.due)).slice(0, 2);
  const dueH = dues.length ? `<div class="ldue">${dues.map(({ e, p }) => { const dd = Math.round((new Date(e.due) - new Date(td0)) / 864e5); return `<a class="ldr ${dd < 0 ? 'od' : dd <= 3 ? 'soon' : ''}" href="#/loan/${p.id}">⏰ <b>${esc(p.name)}</b> — ${e.kind === 'lend' ? 'ফেরত পাবেন' : 'ফেরত দেবেন'} · ${dd < 0 ? toBn(-dd) + ' দিন পার হয়েছে' : dd === 0 ? 'আজ' : toBn(dd) + ' দিন বাকি'}</a>`; }).join('')}</div>` : '';
  return `<section class="sec"><div class="h-row"><h2>ঋণ ও ধার</h2><a href="#/loans" class="lnk">সব দেখুন</a></div><div class="lsum"><div class="g"><span><i class="dt g"></i>আমার পাওনা</span><b class="inc">${tk(get)}</b></div><div class="r tap" data-act="debt-bd" role="button" tabindex="0"><span><i class="dt r"></i>আমার দেনা</span><b class="exp">${tk(give + fundLiab())}</b>${fundLiab() > 0 ? `<small class="fsub">ফান্ড থেকে: ${tk(fundLiab())}</small>` : ''}</div></div>
  ${top.length ? `<div class="rows">${top.map(x => `<a class="lrow" href="#/loan/${x.p.id}">${pav(x.p)}<span class="rm"><b>${esc(x.p.name)}</b><small><em class="st ${x.net > 0 ? 'g' : 'r'}">${x.net > 0 ? 'আমি পাব' : 'আমি দেব'}</em></small></span><span class="amt ${x.net > 0 ? 'inc' : 'exp'}">${tk(Math.abs(x.net))}</span></a>`).join('')}</div>` : ''}${dueH}</section>`;
}
const WI = '<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3zM12 10v4M12 17.2v.1"/></svg>';
function secFunds() {
  const AF = allFunds(), hid = new Set(P.hidF || []), on = new Set(P.debtF || []), vis = AF.filter(f => !hid.has(f.id)), tot = AF.reduce((a, f) => a + Math.max(0, f.bal), 0), neg = AF.filter(f => f.bal < 0), nh = AF.length - vis.length;
  const tile = f => { const b = f.bal, i = on.has(f.id); return `<div class="ftile${b < 0 ? ' neg' : ''}" role="button" tabindex="0" data-act="open-fund" data-f="${esc(f.id)}" data-lp="fund"><button class="fmore" data-act="fund-menu" data-f="${esc(f.id)}" aria-label="অপশন">⋮</button>${fBadge(f.id, f.icon)}<span class="fn">${esc(f.name)}</span><b class="${b < 0 ? 'exp' : 'inc'}">${b < 0 ? '<i class="wi">' + WI + '</i>' : ''}${tk(b)}</b>${i ? '<small class="fst on">দেনায় যুক্ত</small>' : ''}</div>`; };
  return `<section class="card sec"><div class="h-row"><h2>ফান্ড ও ম্যানেজমেন্ট</h2><a href="#/funds" class="lnk">সব দেখুন</a></div><div class="ftiles">${vis.map(tile).join('')}<div class="ftile ftot"><span class="fi ib">${I.funds}</span><span class="fn">সব ফান্ড মিলিয়ে মোট (${toBn(AF.length)}টি)</span><b class="${tot < 0 ? 'exp' : 'inc'}">${tk(tot)}</b><small class="fst">${nh ? `${toBn(nh)}টি ফান্ড হোম থেকে লুকানো — হিসাবে আছে` : 'যে ফান্ডে টাকা আছে সেগুলোর যোগফল'}</small>${neg.length ? `<small class="fst fneg">ঘাটতি (মোট থেকে বাদ নয়): ${neg.map(f => esc(f.name) + ' −' + tk(-f.bal).replace('−', '')).join(', ')}</small>` : ''}</div></div><p class="fhint"><i class="ic">${I.spark}</i>ফান্ডের বক্সে ট্যাপ করে ধরে রাখুন বা ⋮ চাপুন — দেনায় যোগ/বাদ ও তালিকা থেকে সরানোর অপশন পাবেন।</p></section>`;
}
async function debtToggle(f) {
  const cur = new Set(P.debtF || []), b = f.bal;
  if (cur.has(f.id)) { if (!(await confirmSheet(`“${f.name}” কে “আমার দেনা” থেকে বাদ দেবেন? ফান্ডের মূল হিসাব অক্ষত থাকবে।`, 'বাদ দিন'))) return; cur.delete(f.id); toast('দেনার হিসাব থেকে বাদ হয়েছে — ফান্ড অক্ষত'); }
  else { if (!(await confirmSheet(`“${f.name}” (${tk(b)}) কি আপনার দেনার মধ্যে যোগ করবেন? এই ফান্ডের জমা হোম পেজের “আমার দেনা”-তে যোগ হবে (ব্যক্তিগত আয়/ব্যয়ে নয়)।`, 'হ্যাঁ, যোগ করুন'))) return; cur.add(f.id); toast('আমার দেনায় অন্তর্ভুক্ত হয়েছে'); }
  P.debtF = [...cur]; return savePrefs();
}
function fundMenu(id) {
  const f = allFunds().find(x => x.id === id); if (!f) return; const inDebt = (P.debtF || []).includes(id);
  menuSheet(`${f.icon} ${f.name} — ${tk(f.bal)}`, [
    { l: inDebt ? '❌ আমার দেনা থেকে বাদ দিন' : '➕ আমার দেনায় যোগ করুন', f: () => debtToggle(f) },
    { l: '📂 ফান্ড খুলুন', f: () => { location.hash = f.href; } },
    { l: '🙈 হোম তালিকা থেকে সরান (মূল ফান্ড অক্ষত)', f: async () => { if (!(await confirmSheet(`“${f.name}” হোম পেজের তালিকা থেকে সরাবেন? ফান্ড ও তার সব হিসাব যেমন আছে তেমনই থাকবে — মুছবে না। ফান্ডস পেজ থেকে আবার দেখানো যাবে।`, 'তালিকা থেকে সরান'))) return; P.hidF = [...new Set([...(P.hidF || []), id])]; toast('হোম তালিকা থেকে সরানো হয়েছে — ফান্ড অক্ষত'); return savePrefs(); } }]);
}
// হোম-স্ক্রিন উইজেটের জন্য সারাংশ (শুধু নিজের খাতা, শুধু ফোনের অ্যাপে)
let WD = '';
function pushWidget(m, bal, s) {
  try { if (!window.Android || !window.Android.widgetSet || !S.loaded.tx || S.target !== S.me.uid) return; const sg = bal < 0 ? '−' : '', ins = (INS.list && INS.list[0]) ? INS.list[0].title : '', pc = s.income > 0 ? Math.min(100, Math.round(s.expense / s.income * 100)) : (s.expense > 0 ? 100 : 0); const td = todayStr(), cur = m === td.slice(0, 7), dd = cur ? +td.slice(8, 10) : new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), tdx = cur ? DB.tx.filter(x => x.type === 'expense' && x.date === td).reduce((q, x) => q + (+x.amt || 0), 0) : 0; let F = null, pw = 0, dn = 0; try { F = sm.forecast(); } catch (e) {} try { DB.people.forEach(q => { const n = pStats(q).net; if (n > 0) pw += n; else dn -= n; }); } catch (e) {}
    const avg = Math.round(s.expense / Math.max(1, dd)), L = []; if (ins) L.push(ins); L.push(cur ? 'আজ ' + tk(tdx) + ' খরচ · দিনে গড় ' + tk(avg) : 'দিনে গড় ' + tk(avg)); const l3 = []; if (F && cur) l3.push('৩০ দিনে ≈ ' + tk(Math.round(F.end))); if (pw) l3.push('পাব ' + tk(pw)); if (dn) l3.push('দেব ' + tk(dn)); if (l3.length) L.push(l3.join(' · '));
    const a = ['আমার হিসাব', sg + tk(Math.abs(bal)), '▲ আয় ' + tk(s.income), '▼ ব্যয় ' + tk(s.expense), monthLabel(m), L.slice(0, 3).join('\n'), String(pc)], k = a.join('|'); if (k === WD) return; WD = k; window.Android.widgetSet(...a); } catch (e) {}
}
const AR = { up: '<svg viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>', dn: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 9v8H9"/></svg>' };
function gdRenewCard() {
  if (!gdReady() || !gdExpired()) return '';
  return `<section class="bkc gdr" role="alert"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.7 1.5A3.8 3.8 0 0 0 6.5 19z"/><path d="M12 12v4M12 16l-2-2M12 16l2-2" opacity="0"/><path d="M9 14l3-3 3 3"/></svg><div><b>Drive-এর অনুমতি নবায়ন দরকার</b><small>স্বয়ংক্রিয় ব্যাকআপ থেমে আছে</small></div><button data-act="gd-conn">নবায়ন করুন</button></section>`;
}
function bkCard() {
  const rn = gdRenewCard(); if (rn) return rn;
  try {
    const lf = +localStorage.getItem('ah_lastfile') || 0, dis = +localStorage.getItem('ah_bkdis') || 0, now = Date.now();
    if (DB.tx.length + allFunds().length < 3 || now - lf < 7 * 864e5 || now - dis < 864e5) return '';
    const days = lf ? Math.floor((now - lf) / 864e5) : 0;
    return `<section class="bkc" role="alert"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 20h14"/></svg><div><b>${lf ? 'ব্যাকআপ ' + toBn(days) + ' দিন আগের' : 'ব্যাকআপ নেওয়া হয়নি'}</b><small>ফোন হারালে তথ্য যেতে পারে</small></div><button data-act="${gdOn() ? 'gd-up' : 'export-share'}">Drive-এ ব্যাকআপ</button><button class="x" data-act="bk-dis" aria-label="পরে">✕</button></section>`;
  } catch (e) { return ''; }
}
function viewHome() {
  const m = S.month, s = sums(m), mm = P.balMode !== 'cum', bal = mm ? monthNet(m) : totalBal(); const all = allItems(); const td = todayStr();
  pushWidget(m, bal, s); armMonthEnd(); if (S.loaded.tx && !S.msDone) { S.msDone = 1; setTimeout(autoMonthSum, 2500); }
  if (!S.loaded.tx) return `<div class="skel"></div><div class="skel"></div><div class="skel" style="height:160px"></div>`;
  const sec = {
    recent: () => { const l = all.slice().sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts).slice(0, 10); const o = !!S.recOpen; return `<section class="sec recsec"><button class="recbtn" data-act="rec" aria-expanded="${o}"><span>🧾 সাম্প্রতিক লেনদেন</span><i class="${o ? 'up' : ''}">›</i></button>${o ? (l.length ? `<div class="rows">${l.map(itemRow).join('')}</div><a href="#/book/all" class="lnk">সব লেনদেন দেখুন →</a>` : `<div class="empty3"><b>এখনো কোনো হিসাব নেই</b><small>আপনার প্রথম আয় বা ব্যয় যোগ করুন।</small></div>`) : ''}</section>`; },
    chart: () => secChart(m), due: () => pl.homeDue(), notes: () => nt.homeSec(), loan: secLoan, funds: secFunds };
  const cur = m === td.slice(0, 7), fit = t => t.length > 9 ? ' sm' : '';
  const hsub = !mm ? 'বর্তমান ব্যালেন্স' : cur ? 'এই মাসের ব্যালেন্স' : monthLabel(m) + '-এর ব্যালেন্স';
  const pctV = s.income > 0 ? Math.round(s.expense / s.income * 100) : -1, pcT = toBn(Math.max(0, pctV)) + '%', RC = 2 * Math.PI * 44;
  const hRing = pctV < 0 ? '' : `<div class="hring ${pctV > 90 ? 'r' : pctV > 70 ? 'y' : ''}" style="--rc:${RC.toFixed(1)};--ro:${(RC * (1 - Math.min(100, pctV) / 100)).toFixed(1)}" role="img" aria-label="আয়ের ${pcT} ব্যয়"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="44"/><circle class="f" cx="50" cy="50" r="44"/></svg><em>${pcT}</em><small>আয়ের ব্যয়ে</small></div>`;
  const hDays = cur ? +td.slice(8, 10) : lastDay(m), hTx = monthTx(m).filter(t => t.type === 'income' || t.type === 'expense');
  const hToday = cur ? hTx.filter(t => t.date === td && t.type === 'expense').reduce((a, t) => a + (+t.amt || 0), 0) : 0, hAvg = Math.round(s.expense / Math.max(1, hDays));
  const hDy = new Set(hTx.map(t => t.date)).size >= 3;
  let hSp = ''; if (hDy) { const dn = Array(hDays).fill(0); hTx.forEach(t => { const d = +t.date.slice(8, 10) - 1; if (d >= 0 && d < hDays) dn[d] += (t.type === 'income' ? 1 : -1) * (+t.amt || 0); }); let c = 0; const cs = dn.map(v => (c += v)), mn = Math.min(...cs), mx = Math.max(...cs), rg = mx - mn || 1; hSp = `<svg class="hsp" viewBox="0 0 120 28" preserveAspectRatio="none" aria-hidden="true"><polyline points="${cs.map((v, k) => (hDays > 1 ? k / (hDays - 1) * 120 : 60).toFixed(1) + ',' + (26 - (v - mn) / rg * 24).toFixed(1)).join(' ')}"/></svg>`; }
  const hChips = `<div class="hch${hDy ? '' : ' big'}">${cur ? `<em>আজ ${tk(hToday)} খরচ</em>` : ''}<em>দিনে গড় ${tk(hAvg)}</em></div>`;

  return `${monthbar(m, 'month', 'mb-s')}
  ${P.insOn === false ? '' : insCard()}${bkCard()}
  <div class="ov3" role="group" aria-label="এই মাসের সারাংশ">${cv.wrap(`<div class="h${bal < 0 ? ' neg' : ''}"${mm ? ' title="প্রতি মাস আলাদা হিসাব — আগের মাসের জের যোগ হয় না"' : ''}><div class="hl"><span><i class="ic">${I.wallet}</i>${esc(hsub)}</span><b class="${fit(tk(bal))}">${tk(bal)}</b>${hChips}${hSp}</div>${hRing}</div>`)}<div class="i"><span><i class="ic">${AR.up}</i>আয়</span><b class="${fit(tk(s.income))}">${tk(s.income)}</b><small>${cur ? 'এই মাসের আয়' : esc(monthLabel(m))}</small></div><div class="e"><span><i class="ic">${AR.dn}</i>ব্যয়</span><b class="${fit(tk(s.expense))}">${tk(s.expense)}</b><small>${cur ? 'এই মাসের ব্যয়' : esc(monthLabel(m))}</small></div></div>
  ${P.dash.filter(d => d.on).map(d => sec[d.id] ? sec[d.id]() : '').join('')}`;
}

// ---------- খাতা ----------
const BT = [['all', 'সব'], ['income', 'আয়'], ['expense', 'ব্যয়'], ['transfer', 'ট্রান্সফার'], ['loan', 'ঋণ']];
function bookItems() {
  let l = allItems(); const bt = S.bt || 'all', rng = S.brng || 'month';
  if (rng === 'month') l = l.filter(i => i.date.slice(0, 7) === S.month); else if (rng === 'custom') l = l.filter(i => (!S.bfrom || i.date >= S.bfrom) && (!S.bto || i.date <= S.bto));
  if (bt === 'income') l = l.filter(i => i.type === 'income'); else if (bt === 'expense') l = l.filter(i => i.type === 'expense' || i.type === 'saving'); else if (bt === 'transfer') l = l.filter(i => i.k === 'xf'); else if (bt === 'loan') l = l.filter(i => i.k === 'ln' || i.type === 'loan');
  if (S.bacc) l = l.filter(i => i.accs.includes(S.bacc)); if (S.bcat) l = l.filter(i => i.cat === S.bcat);
  if (S.q) { const q = S.q.trim().toLowerCase(); l = l.filter(i => (i.title + ' ' + i.sub.join(' ') + ' ' + (i.cat || '') + ' ' + (i.person || '') + ' ' + i.accs.map(accName).join(' ')).toLowerCase().includes(q)); }
  const so = S.bsort || 'new';
  l.sort(so === 'old' ? (a, b) => a.date.localeCompare(b.date) || a.ts - b.ts : so === 'hi' ? (a, b) => b.amt - a.amt : so === 'lo' ? (a, b) => a.amt - b.amt : (a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  const inc = l.filter(i => i.type === 'income').reduce((s, i) => s + i.amt, 0), exp = l.filter(i => i.type === 'expense').reduce((s, i) => s + i.amt, 0);
  return { l, inc, exp, so };
}
function bookList() {
  const { l, so } = bookItems();
  if (!l.length) return `<div class="rows">${emptyBox(S.q || S.bcat || S.bacc || (S.bt && S.bt !== 'all') ? 'কিছু পাওয়া যায়নি' : 'এখনো কোনো হিসাব নেই')}</div>`;
  if (so === 'hi' || so === 'lo') return `<div class="rows">${l.map(itemRow).join('')}</div>`;
  const g = {}; l.forEach(t => (g[t.date] ||= []).push(t));
  return Object.keys(g).sort((a, b) => so === 'old' ? a.localeCompare(b) : b.localeCompare(a)).map(k => `<div class="day">${esc(dateText(k))}</div><div class="rows">${g[k].map(itemRow).join('')}</div>`).join('');
}
function viewBook(r) {
  const { inc, exp } = bookItems(); const rng = S.brng || 'month'; const cats = [...new Set([...catList().map(c => c.name), ...DB.tx.map(t => t.cat).filter(Boolean)])];
  const sel = (id, cur, opts) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `${rng === 'month' ? monthbar(S.month, 'month') : ''}
  <div class="chips">${BT.map(([k, l]) => `<button data-act="bt" data-v="${k}" class="${(S.bt || 'all') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="total"><span>আয় <b class="inc">${tk(inc)}</b></span><span>ব্যয় <b class="exp">${tk(exp)}</b></span></div>
  <input class="search" id="q" type="search" placeholder="লেনদেন, খাত, ব্যক্তি, অ্যাকাউন্ট বা নোট খুঁজুন" value="${esc(S.q)}" autocomplete="off">
  <div class="fgrid">${sel('bacc', S.bacc || '', [['', 'সব অ্যাকাউন্ট'], ...accAll().map(a => [a.id, a.name])])}${sel('bcat', S.bcat || '', [['', 'সব খাত'], ...cats.map(c => [c, c])])}${sel('bsort', S.bsort || 'new', [['new', 'নতুন আগে'], ['old', 'পুরনো আগে'], ['hi', 'বেশি টাকা আগে'], ['lo', 'কম টাকা আগে']])}${sel('brng', rng, [['month', 'এই মাস'], ['all', 'সব সময়'], ['custom', 'তারিখ বেছে']])}</div>
  ${rng === 'custom' ? `<div class="fgrid"><label>থেকে<input id="bfrom" type="date" value="${S.bfrom || ''}"></label><label>পর্যন্ত<input id="bto" type="date" value="${S.bto || ''}"></label></div>` : ''}
  <div id="list">${bookList()}</div>`;
}

const ST_L = { get: 'আমি পাব', give: 'আমি দেব', done: 'পরিশোধ সম্পন্ন', new: 'কোনো লেনদেন নেই' };
const pav = (p, big) => `<span class="pav${big ? ' big' : ''}" style="background:${hue(p.name)}">${esc(p.e || [...p.name.trim()][0] || '•')}</span>`;
const LGRP = [['get', '🟢 আমি পাব', 'inc'], ['give', '🔴 আমি দেব', 'exp'], ['done', '✔ পরিশোধ সম্পন্ন', 'ldone']];
function loanRow(x) {
  const ex = DB.ln.filter(e => e.pid === x.p.id && e.ex).length, n = x.es.length;
  const amt = x.st === 'done' || x.st === 'new' ? `<span class="pill ${x.st}">${ST_L[x.st]}</span>` : `<b>${tk(Math.abs(x.net))}</b><span class="pill ${x.st}">${ST_L[x.st]}</span>`;
  return `<a class="lrow2" href="#/loan/${x.p.id}">${pav(x.p)}<span class="rm"><b>${esc(x.p.name)}</b><small>${n ? toBn(n) + 'টি লেনদেন · ' : ''}${x.last ? 'সর্বশেষ ' + dateText(x.last).replace(/^আজ · /, 'আজ, ') : esc(x.p.phone || 'লেনদেন নেই')}</small>${ex ? `<em class="lbd">📝 ${toBn(ex)}টি শুধু এন্ট্রি</em>` : ''}</span><span class="amt2 ${x.st === 'get' ? 'inc' : x.st === 'give' ? 'exp' : 'ldone'}">${amt}</span></a>`;
}
function loanRows() {
  let ps = DB.people.map(p => ({ p, ...pStats(p) }));
  const q = (S.lq || '').trim().toLowerCase();
  if (q) ps = ps.filter(x => (x.p.name + ' ' + (x.p.phone || '') + ' ' + (x.p.note || '')).toLowerCase().includes(q));
  const f = S.lf || 'all'; if (f !== 'all') ps = ps.filter(x => x.st === f || (f === 'done' && x.st === 'new'));
  const so = S.ls || 'recent';
  ps.sort((a, b) => so === 'name' ? a.p.name.localeCompare(b.p.name, 'bn') : so === 'amt' ? Math.abs(b.net) - Math.abs(a.net) : (b.last || '').localeCompare(a.last || '') || a.p.name.localeCompare(b.p.name, 'bn'));
  if (!ps.length) return `<div class="empty"><p>${q ? 'কাউকে পাওয়া যায়নি।' : f !== 'all' ? 'এই তালিকায় কেউ নেই।' : 'এখনও কোনো ব্যক্তি যোগ করা হয়নি।'}</p>${!q && f === 'all' ? '<button class="btn pri" data-act="ln-person">নতুন ব্যক্তি যোগ করুন</button>' : ''}</div>`;
  if (f !== 'all') return `<div class="rows">${ps.map(loanRow).join('')}</div>`;
  return LGRP.map(([k, l, c]) => { const g = ps.filter(x => k === 'done' ? x.st === 'done' || x.st === 'new' : x.st === k); if (!g.length) return ''; const sum = k === 'done' ? '' : `<b class="${c}">${tk(g.reduce((a, x) => a + Math.abs(x.net), 0))}</b>`; return `<div class="lgh"><span>${l} · ${toBn(g.length)} জন</span>${sum}</div><div class="rows">${g.map(loanRow).join('')}</div>`; }).join('');
}
function viewLoans() {
  const ps = DB.people.map(p => ({ p, ...pStats(p) }));
  const gl = ps.filter(x => x.net > 0), pl = ps.filter(x => x.net < 0);
  const get = gl.reduce((a, x) => a + x.net, 0), give = pl.reduce((a, x) => a - x.net, 0), net = get - give, tot = get + give;
  const f = S.lf || 'all'; const exn = DB.ln.filter(x => x.ex).length;
  return `<section class="lhero2"><div class="lh-top"><div class="g"><span>🟢 মোট আমি পাব</span><b class="inc">${tk(get)}</b><small>${toBn(gl.length)} জনের কাছে</small></div><div class="r"><span>🔴 মোট আমি দেব</span><b class="exp">${tk(give)}</b><small>${toBn(pl.length)} জনকে</small></div></div>
  ${tot ? `<div class="lh-bar" aria-hidden="true"><u style="width:${Math.round(get / tot * 100)}%"></u></div>` : ''}
  <div class="lh-net"><span>নিট অবস্থান</span><b class="${net >= 0 ? 'inc' : 'exp'}">${net >= 0 ? '+' : '−'}${tk(Math.abs(net))}</b></div>
  ${exn ? `<p class="lh-note">📝 ${toBn(exn)}টি এন্ট্রি “শুধু এন্ট্রি” — এগুলো ব্যালেন্সে ধরা হয়নি, শুধু পাওনা/দেনার তালিকায় আছে।</p>` : ''}</section>
  <div class="ltool"><input class="search" id="lq" type="search" placeholder="🔍 নাম বা ফোন" value="${esc(S.lq || '')}" autocomplete="off">
  <select id="lsort" aria-label="সাজান">${[['recent', 'সর্বশেষ আগে'], ['amt', 'বেশি টাকা আগে'], ['name', 'নাম অনুযায়ী']].map(([k, l]) => `<option value="${k}"${(S.ls || 'recent') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="chips">${[['all', 'সব'], ['get', 'আমি পাব'], ['give', 'আমি দেব'], ['done', 'পরিশোধ সম্পন্ন']].map(([k, l]) => `<button data-act="lf" data-v="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div id="llist">${loanRows()}</div>`;
}
function viewLoan(r) {
  const p = DB.people.find(x => x.id === r.a);
  if (!p) return `<div class="empty"><b>ব্যক্তিকে পাওয়া যায়নি</b><p>হয়তো মুছে ফেলা হয়েছে।</p><a class="btn pri" href="#/loans">ঋণ ও ধার-এ ফিরুন</a></div>`;
  const st = pStats(p); let run = 0;
  const asc = st.es.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.ts || 0) - (b.ts || 0)).map(x => { run += (LK[x.kind]?.s || 0) * (+x.amt || 0); return { ...x, run: Math.round(run * 100) / 100 }; });
  const tl = asc.slice().reverse().map(x => `<button class="tlrow k-${x.kind}" data-act="ln-edit" data-id="${esc(x.id)}"><i class="tdot"></i><span class="rm"><b>${LK[x.kind].l}${x.ex ? ' <em class="lbd">📝 শুধু এন্ট্রি</em>' : ''}</b><small>${esc(dateText(x.date).replace(/^আজ · /, 'আজ, '))}${x.note ? ' · ' + esc(x.note) : ''}${x.ex ? '' : ' · ' + esc(accName(accId(x.acc)))}</small>${x.due ? `<small class="duel ${x.due < todayStr() ? 'od' : ''}">⏰ ফেরতের তারিখ: ${esc(dateText(x.due))}</small>` : ''}<small>${x.run === 0 ? 'এরপর: পরিশোধ সম্পন্ন' : 'এরপর: ' + (x.run > 0 ? 'আমি পাব ' : 'আমি দেব ') + tk(Math.abs(x.run))}</small></span><span class="amt" style="color:var(--c)">${tk(x.amt)}</span></button>`).join('');
  const base = st.st === 'get' ? st.lend : st.st === 'give' ? st.borrow : 0, paid = st.st === 'get' ? st.rin : st.st === 'give' ? st.rout : 0, pc = base ? Math.min(100, Math.round(paid / base * 100)) : 0;
  const act = (k, ic) => `<button class="lqa k-${k}" data-act="ln-add" data-id="${p.id}" data-kind="${k}"><span>${ic}</span>${LK[k].l}</button>`;
  return `<section class="lhero"><div class="lt">${pav(p, true)}<div><small>${esc(p.name)}</small><b class="${st.st === 'get' ? 'inc' : st.st === 'give' ? 'exp' : 'ldone'}">${st.st === 'done' ? 'পরিশোধ সম্পন্ন' : st.st === 'new' ? '৳০' : tk(Math.abs(st.net))}</b><small>${st.st === 'get' || st.st === 'give' ? ST_L[st.st] + (st.rin + st.rout > 0 ? ' · আংশিক পরিশোধ' : ' · চলমান') : st.st === 'new' ? 'এখনও কোনো লেনদেন নেই' : 'কারো কিছু বাকি নেই'}</small></div></div>
  ${base ? `<div class="lprog"><div class="lp-h"><span>${st.st === 'get' ? 'ফেরত পেয়েছি' : 'ফেরত দিয়েছি'} ${tk(paid)} / ${tk(base)}</span><b>${toBn(pc)}%</b></div><i class="lp-b"><u style="width:${pc}%"></u></i></div>` : ''}
  <div class="lstat"><div><span>মোট ধার দিয়েছি</span><b>${tk(st.lend)}</b></div><div><span>মোট ধার নিয়েছি</span><b>${tk(st.borrow)}</b></div><div><span>মোট ফেরত</span><b>${tk(st.rin + st.rout)}</b></div></div>
  ${p.phone || p.note ? `<p class="hn2">${[p.phone, p.note].filter(Boolean).map(esc).join(' · ')}</p>` : ''}</section>
  <div class="lqas">${act('lend', '📤')}${act('repay_in', '📥')}${act('borrow', '📨')}${act('repay_out', '📩')}</div>
  <div class="lpb"><button class="minibtn" data-act="ln-person-edit" data-id="${p.id}">✏️ সম্পাদনা</button><button class="minibtn danger" data-act="ln-person-del" data-id="${p.id}">🗑 মুছুন</button></div>
  <h2 class="hn2" style="margin-top:14px">লেনদেনের ইতিহাস · ${toBn(asc.length)}টি</h2>
  ${tl ? `<div class="rows">${tl}</div>` : '<div class="empty small"><p>এখনও কোনো লেনদেন নেই। উপরের বোতাম দিয়ে যোগ করুন।</p></div>'}`;
}
function personForm(p) {
  let warned = false;
  formSheet({ title: p ? 'ব্যক্তি সম্পাদনা' : 'নতুন ব্যক্তি', values: p ? { ...p } : { name: '', phone: '', note: '', e: '' }, delMsg: 'এই ব্যক্তি ও তার সব হিসাব মুছে ফেলতে চান?',
    fields: () => [{ k: 'name', label: 'নাম', type: 'text', req: true, ph: 'যেমন: করিম ভাই' }, { k: 'e', label: 'ইমোজি/অবতার (ঐচ্ছিক)', type: 'text', cls: 'emi', ph: '🙂' }, { k: 'phone', label: 'ফোন (ঐচ্ছিক)', type: 'tel' }, { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text' }],
    onSave: async o => {
      const nm = o.name.trim().replace(/\s+/g, ' ');
      const dup = DB.people.find(x => x.id !== p?.id && x.name.trim().replace(/\s+/g, ' ').toLowerCase() === nm.toLowerCase());
      if (dup && !warned) { warned = true; throw new Error('এই নামে আগেই একজন আছেন। তবুও যোগ করতে আবার "সংরক্ষণ" চাপুন।'); }
      const id = p ? p.id : newId();
      await D.set(`users/${S.target}/people`, id, { name: nm, e: firstGlyph(o.e), phone: o.phone, note: o.note, createdAt: p?.createdAt || Date.now() });
      if (!p) go('#/loan/' + id); toast(p ? 'বদলানো হয়েছে' : 'যোগ হয়েছে');
    } });
}
async function delPerson(p) {
  if (!await confirmSheet('এই ব্যক্তি ও তার সব হিসাব মুছে ফেলতে চান?', 'মুছে ফেলুন', true)) return;
  const ops = DB.ln.filter(x => x.pid === p.id).map(x => ({ op: 'del', path: `users/${S.target}/ln`, id: x.id })); ops.push({ op: 'del', path: `users/${S.target}/people`, id: p.id });
  await D.batch(ops); go('#/loans'); toast('মুছে ফেলা হয়েছে');
}
function lnForm(p, x, kind, pre) {
  let warned = '';
  formSheet({ title: x ? 'হিসাব সম্পাদনা' : p.name, values: x ? { ...x, acc: accId(x.acc), cnt: x.ex ? '0' : '1', due: x.due || '' } : pre ? { kind: pre.kind, amt: pre.amt, note: pre.note, date: todayStr(), acc: accId(pre.acc), cnt: '1' } : { kind: kind || 'lend', date: todayStr(), amt: '', note: '', acc: defAcc(), cnt: '1' }, delMsg: 'এই হিসাবটি মুছে ফেলতে চান?',
    fields: vals => [{ k: 'kind', type: 'seg', options: Object.entries(LK).map(([k, v]) => ({ v: k, l: v.l })) }, { k: 'amt', label: 'পরিমাণ (টাকা)', type: 'money', big: true, req: true, ph: '০' }, { k: 'date', label: 'তারিখ', type: 'datep', req: true }, ...(vals.kind === 'lend' || vals.kind === 'borrow' ? [{ k: 'due', label: 'ফেরতের তারিখ (ঐচ্ছিক)', type: 'datep', opt: true }] : []), { k: 'cnt', label: 'হিসাব-নিকাশে', type: 'seg', options: [{ v: '1', l: '✅ ব্যালেন্সে ধরুন' }, { v: '0', l: '📝 শুধু এন্ট্রি' }], hint: vals.cnt === '0' ? 'শুধু তালিকায় থাকবে। হাতের টাকা, অ্যাকাউন্ট ও মাসের ব্যালেন্স বদলাবে না।' : 'এই লেনদেনে আপনার হাতের টাকা ও অ্যাকাউন্টের ব্যালেন্স বাড়বে/কমবে।' }, ...(vals.cnt === '0' ? [] : [{ k: 'acc', label: 'অ্যাকাউন্ট', type: 'select', options: accOpts(x?.acc) }]), { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text' }],
    onSave: async o => {
      const others = DB.ln.filter(e => e.pid === p.id && e.id !== x?.id); let net = 0; others.forEach(e => net += (LK[e.kind]?.s || 0) * (+e.amt || 0));
      const owed = o.kind === 'repay_in' ? Math.max(net, 0) : o.kind === 'repay_out' ? Math.max(-net, 0) : Infinity; const key = o.kind + o.amt;
      if (o.amt > owed + 0.001 && warned !== key) { warned = key; throw new Error(`বাকি আছে মাত্র ${tk(owed)}, কিন্তু আপনি ${tk(o.amt)} লিখেছেন। ঠিক থাকলে আবার "সংরক্ষণ" চাপুন।`); }
      await D.set(`users/${S.target}/ln`, x ? x.id : newId(), { pid: p.id, kind: o.kind, amt: o.amt, date: o.date, note: o.note, acc: accId(o.acc), ex: o.cnt === '0' ? 1 : 0, due: (o.kind === 'lend' || o.kind === 'borrow') ? (o.due || '') : '', ts: x?.ts || Date.now() }); toast(x ? 'বদলানো হয়েছে' : 'যোগ হয়েছে');
    },
    onDelete: x ? async () => { await D.del(`users/${S.target}/ln`, x.id); toast('মুছে ফেলা হয়েছে'); } : null });
}

// ---------- রিপোর্ট ----------
const RT = [['month', 'মাস'], ['year', 'বছর'], ['cat', 'খাত'], ['acc', 'অ্যাকাউন্ট'], ['loan', 'ঋণ']];
function catAgg(m, type) {
  const g = {}; DB.tx.forEach(t => { if (t.type === type && (!m || t.date.slice(0, 7) === m)) { const k = t.cat || 'অন্যান্য'; (g[k] ||= { amt: 0, n: 0 }); g[k].amt += +t.amt || 0; g[k].n++; } });
  return g;
}
const bar = (pct, c) => `<i class="bar"><u style="width:${Math.max(2, pct)}%;background:${c}"></u></i>`;
const catRows = (g, type, total) => Object.entries(g).sort((a, b) => b[1].amt - a[1].amt).map(([k, v]) => { const i = catInfo(k, type); const pc = total ? v.amt / total * 100 : 0; return `<button class="crow" data-act="catgo" data-c="${esc(k)}" data-t="${type}">${cic(k, type)}<span class="cm"><b>${esc(k)}</b><small>${toBn(Math.round(pc))}% · ${toBn(v.n)}টি লেনদেন</small>${bar(pc, i.c)}</span><span class="ca">${tk(v.amt)}</span></button>`; }).join('');
const cmp = (cur, prev, goodUp) => { const d = cur - prev; if (!d) return '<small>আগের মাসের সমান</small>'; const up = d > 0; return `<small class="${up === goodUp ? 'inc' : 'exp'}">${up ? '↑ বেশি' : '↓ কম'} ${tk(Math.abs(d))}</small>`; };
function calView(m) {
  const [y, mo] = m.split('-').map(Number); const n = new Date(y, mo, 0).getDate(), first = (new Date(y, mo - 1, 1).getDay() + 1) % 7; const ex = {}, inn = {};
  DB.tx.forEach(t => { if (t.date.slice(0, 7) === m) { const d = +t.date.slice(8); if (t.type === 'expense') ex[d] = (ex[d] || 0) + (+t.amt || 0); else if (t.type === 'income') inn[d] = (inn[d] || 0) + (+t.amt || 0); } });
  let c = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র'].map(x => `<span class="wh">${x}</span>`).join(''); for (let i = 0; i < first; i++) c += '<span></span>';
  for (let d = 1; d <= n; d++) c += `<button class="cd" data-act="calday" data-d="${m}-${pad2(d)}"><b>${toBn(d)}</b>${inn[d] ? '<i class="dotg"></i>' : ''}${ex[d] ? '<i class="dotr"></i>' : ''}</button>`;
  return `<section class="card"><h2>ক্যালেন্ডারে খরচ</h2><div class="calv">${c}</div><p class="hn2"><i class="dotr"></i> খরচ আছে &nbsp; <i class="dotg"></i> আয় আছে — দিনে চাপলে লেনদেন দেখাবে</p></section>`;
}
const pad2 = n => String(n).padStart(2, '0');
function viewReports() {
  const rt = S.rt || 'month', m = S.month, s = sums(m), pm = shiftMonth(m, -1), ps = sums(pm);
  const tabs = `<div class="chips">${RT.map(([k, l]) => `<button data-act="rt" data-v="${k}" class="${rt === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (rt === 'year') {
    const y = S.ry || m.slice(0, 4); let ti = 0, te = 0;
    const rows = Array.from({ length: 12 }, (_, i) => { const mm = y + '-' + pad2(i + 1), q = sums(mm); ti += q.income; te += q.expense; return `<tr><td>${MONTHS[i]}</td><td class="inc">${tk(q.income)}</td><td class="exp">${tk(q.expense)}</td><td>${tk(q.income - q.expense)}</td></tr>`; }).join('');
    return `${tabs}<div class="monthbar"><button data-act="yr" data-d="-1">‹</button><label class="mlabel"><span>${toBn(y)}</span></label><button data-act="yr" data-d="1">›</button></div><section class="card"><table class="rt"><tr><th>মাস</th><th>আয়</th><th>ব্যয়</th><th>ব্যালেন্স</th></tr>${rows}<tr class="tt"><td>মোট</td><td class="inc">${tk(ti)}</td><td class="exp">${tk(te)}</td><td>${tk(ti - te)}</td></tr></table></section>`;
  }
  if (rt === 'cat') {
    const ge = catAgg(m, 'expense'), gi = catAgg(m, 'income'), te = Object.values(ge).reduce((a, x) => a + x.amt, 0), ti = Object.values(gi).reduce((a, x) => a + x.amt, 0);
    return `${tabs}${monthbar(m, 'month')}<section class="card"><h2>ব্যয়ের খাত</h2>${catRows(ge, 'expense', te) || '<div class="empty2"><b>এখনো কোনো হিসাব নেই</b></div>'}</section><section class="card"><h2>আয়ের উৎস</h2>${catRows(gi, 'income', ti) || '<div class="empty2"><b>এখনো কোনো হিসাব নেই</b></div>'}</section>`;
  }
  if (rt === 'acc') {
    return `${tabs}${monthbar(m, 'month')}${accAll().map(a => { const q = accStats(a.id, m); return `<section class="card"><div class="h-row"><h2>${cicE(esc(a.e), a.c)} ${esc(a.name)}</h2><b>${tk(accBal(a))}</b></div><div class="lstat" style="grid-template-columns:repeat(2,1fr)"><div><span>আয়</span><b class="inc">${tk(q.income)}</b></div><div><span>ব্যয়</span><b class="exp">${tk(q.expense)}</b></div><div><span>ট্রান্সফার ইন</span><b>${tk(q.tin)}</b></div><div><span>ট্রান্সফার আউট</span><b>${tk(q.tout)}</b></div></div></section>`; }).join('')}`;
  }
  if (rt === 'loan') {
    const ps2 = DB.people.map(p => ({ p, ...pStats(p) })); const get = ps2.filter(x => x.net > 0).sort((a, b) => b.net - a.net), give = ps2.filter(x => x.net < 0).sort((a, b) => a.net - b.net);
    const lst = (l, c) => l.map(x => `<a class="lrow" href="#/loan/${x.p.id}">${pav(x.p)}<span class="rm"><b>${esc(x.p.name)}</b></span><span class="amt ${c}">${tk(Math.abs(x.net))}</span></a>`).join('') || '<div class="empty2"><b>কিছু নেই</b></div>';
    const tg = get.reduce((a, x) => a + x.net, 0), tp = give.reduce((a, x) => a - x.net, 0);
    return `${tabs}<div class="lsum"><div class="g"><span>মোট পাওনা</span><b class="inc">${tk(tg)}</b></div><div class="r"><span>মোট দেনা</span><b class="exp">${tk(tp)}</b></div></div><section class="card"><h2>🟢 আমার পাওনা</h2>${lst(get, 'inc')}</section><section class="card"><h2>🔴 আমার দেনা</h2>${lst(give, 'exp')}</section>`;
  }
  // মাসিক
  const ge = catAgg(m, 'expense'), gi = catAgg(m, 'income'), te = s.expense, top = Object.entries(ge).sort((a, b) => b[1].amt - a[1].amt), shown = S.rall ? top : top.slice(0, 5);
  const lg = DB.ln.filter(x => x.date.slice(0, 7) === m); const given = lg.filter(x => x.kind === 'lend').reduce((a, x) => a + (+x.amt || 0), 0), taken = lg.filter(x => x.kind === 'borrow').reduce((a, x) => a + (+x.amt || 0), 0);
  const all = DB.people.map(p => pStats(p).net), rec = all.filter(n => n > 0).reduce((a, n) => a + n, 0), pay = all.filter(n => n < 0).reduce((a, n) => a - n, 0);
  return `${tabs}${monthbar(m, 'month')}
  <div class="ov2" style="grid-template-columns:repeat(3,1fr)"><div class="i"><span>আয়</span><b style="font-size:18px">${tk(s.income)}</b></div><div class="e"><span>ব্যয়</span><b style="font-size:18px">${tk(s.expense)}</b></div><div><span>নিট</span><b style="font-size:18px">${tk(s.income - s.expense)}</b></div></div>
  <section class="card"><h2>আগের মাসের সাথে তুলনা</h2><div class="cmpr"><div><span>আয়</span><b>${tk(s.income)}</b>${cmp(s.income, ps.income, true)}</div><div><span>ব্যয়</span><b>${tk(s.expense)}</b>${cmp(s.expense, ps.expense, false)}</div></div></section>
  <section class="card"><h2>সবচেয়ে বেশি খরচ</h2>${shown.length ? catRows(Object.fromEntries(shown), 'expense', te) : '<div class="empty2"><b>এখনো কোনো হিসাব নেই</b></div>'}${top.length > 5 ? `<button class="lnk" style="margin:6px 4px;border:0;background:none" data-act="rall">${S.rall ? 'কম দেখুন' : 'সব দেখুন (' + toBn(top.length) + 'টি)'}</button>` : ''}</section>
  <section class="card"><h2>আয়ের উৎস</h2>${catRows(gi, 'income', s.income) || '<div class="empty2"><b>এখনো কোনো হিসাব নেই</b></div>'}</section>
  <section class="card"><h2>অ্যাকাউন্ট ব্যালেন্স</h2>${accAll().map(a => `<div class="srow"><span>${cicE(esc(a.e), a.c)}</span><b>${esc(a.name)}</b><span>${tk(accBal(a))}</span></div>`).join('')}</section>
  <section class="card"><h2>ঋণ ও ধার</h2><div class="lstat"><div><span>এ মাসে দিয়েছি</span><b>${tk(given)}</b></div><div><span>এ মাসে নিয়েছি</span><b>${tk(taken)}</b></div><div><span>চলমান পাওনা/দেনা</span><b>${tk(rec)} / ${tk(pay)}</b></div></div></section>
  <section class="card"><h2>📄 মাসিক রিপোর্ট (${esc(monthLabel(m))})</h2><div class="seg"><button data-act="rp-pdf">📄 মাসিক PDF</button><button data-act="rp-range">📅 তারিখ বেছে PDF</button><button data-act="rp-year">🗓 বাৎসরিক PDF</button></div><div class="seg" style="margin-top:8px"><button data-act="rp-xlsx">📊 মাসিক Excel</button><button data-act="rp-xrange">📅 তারিখ বেছে Excel</button><button data-act="rp-xyear">🗓 বাৎসরিক Excel</button></div></section>
  ${calView(m)}`;
}
// ---------- অ্যাকাউন্ট ----------
function viewAccounts() {
  const l = accAll(); const tot = l.reduce((s, a) => s + accBal(a), 0);
  return `<section class="hbal${tot < 0 ? ' neg' : ''}"><span>মোট ব্যালেন্স (সব অ্যাকাউন্ট)</span><b>${tk(tot)}</b></section>
  <div class="rows">${l.map(a => { const b = accBal(a); return `<button class="row${a.h ? ' dim' : ''}" data-act="acc-edit" data-id="${esc(a.id)}">${cicE(esc(a.e), a.c)}<span class="rm"><b>${esc(a.name)}${a.h ? ' <span class="tag hid">লুকানো</span>' : ''}</b><small>শুরুর ব্যালেন্স ${tk(+a.open || 0)}</small></span><span class="amt ${b < 0 ? 'exp' : ''}">${tk(b)}</span></button>`; }).join('')}</div>
  <p class="hn2" style="margin-top:12px">ট্রান্সফার আয় বা ব্যয় হিসেবে গণনা হয় না — শুধু এক অ্যাকাউন্ট থেকে অন্যটিতে টাকা সরে, মোট ব্যালেন্স একই থাকে।</p>`;
}
function accForm(a) {
  formSheet({ title: a ? 'অ্যাকাউন্ট সম্পাদনা' : 'নতুন অ্যাকাউন্ট', zeroOk: true, delMsg: 'এই অ্যাকাউন্ট মুছে ফেলতে চান?',
    values: a ? { ...a, h: a.h ? '1' : '' } : { name: '', e: '', c: SWATCH[4], open: '', h: '' },
    fields: () => [{ k: 'name', label: 'নাম', type: 'text', req: true, ph: 'যেমন: ডাচ-বাংলা' }, { k: 'e', label: 'ইমোজি', type: 'text', cls: 'emi', ph: '💵' }, { type: 'fill', target: 'e', options: ['💵', '📱', '🏦', '💳', '🪙', '🐷', '👛', '💰'] }, { k: 'c', label: 'রং', type: 'swatch', options: SWATCH }, { k: 'open', label: 'শুরুর ব্যালেন্স (টাকা)', type: 'money' }, { k: 'h', type: 'seg', options: [{ v: '', l: 'চালু' }, { v: '1', l: 'লুকানো' }] }],
    onSave: async o => {
      const name = o.name.trim(); if (accAll().some(x => x.id !== a?.id && x.name.toLowerCase() === name.toLowerCase())) throw new Error('এই নামে অ্যাকাউন্ট আগেই আছে');
      await ensureAccs(); const id = a?.id || 'a' + newId(); const cur = accAll().find(x => x.id === id);
      await D.set(`users/${S.target}/acc`, id, { name, e: firstGlyph(o.e) || '💵', c: o.c || SWATCH[4], open: o.open || 0, h: o.h === '1', order: cur?.order ?? accAll().length, createdAt: cur?.createdAt || Date.now() }); toast('সংরক্ষিত');
    },
    onDelete: a ? async () => { const used = DB.tx.some(t => accId(t.acc) === a.id) || DB.ln.some(x => accId(x.acc) === a.id) || DB.xf.some(x => accId(x.from) === a.id || accId(x.to) === a.id); if (used || accAll().length < 2) throw new Error('এই অ্যাকাউন্টে লেনদেন আছে — মোছার বদলে "লুকানো" করুন'); await ensureAccs(); await D.del(`users/${S.target}/acc`, a.id); toast('মুছে ফেলা হয়েছে'); } : null });
}
function xfForm(x, pre) {
  const v = accVis(); const base = x || pre;
  formSheet({ title: x ? 'ট্রান্সফার সম্পাদনা' : 'টাকা ট্রান্সফার', delMsg: 'এই ট্রান্সফার মুছে ফেলতে চান?',
    values: base ? { ...base, date: pre ? todayStr() : base.date } : { from: defAcc(), to: (v.find(a => a.id !== defAcc()) || v[0]).id, amt: '', date: todayStr(), note: '' },
    fields: () => [{ k: 'from', label: 'কোথা থেকে', type: 'select', options: accOpts(base?.from) }, { k: 'to', label: 'কোথায়', type: 'select', options: accOpts(base?.to) }, { k: 'amt', label: 'পরিমাণ (টাকা)', type: 'money', big: true, req: true, ph: '০' }, { k: 'date', label: 'তারিখ', type: 'datep', req: true }, { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text' }],
    onSave: async o => { if (o.from === o.to) throw new Error('দুটি আলাদা অ্যাকাউন্ট বাছুন'); await D.set(`users/${S.target}/xf`, x ? x.id : newId(), { from: o.from, to: o.to, amt: o.amt, date: o.date, note: o.note, ts: x?.ts || Date.now() }); toast('ট্রান্সফার হয়েছে'); },
    onDelete: x ? async () => { await D.del(`users/${S.target}/xf`, x.id); toast('মুছে ফেলা হয়েছে'); } : null });
}
// দীর্ঘ চাপ: সম্পাদনা / ডুপ্লিকেট / মুছুন
function rowMenu(el) {
  if (el.dataset.lp === 'fund') return fundMenu(el.dataset.f);
  const k = el.dataset.act, id = el.dataset.id;
  const edit = () => el.click(); let dup, del;
  if (k === 'edit-tx') { const t = DB.tx.find(x => x.id === id); dup = () => txForm(null, null, t); del = () => D.del(txPath(), id); }
  else if (k === 'ln-edit') { const x = DB.ln.find(e => e.id === id), p = DB.people.find(q => q.id === x.pid); dup = () => lnForm(p, null, null, x); del = () => D.del(`users/${S.target}/ln`, id); }
  else if (k === 'xf-edit') { const x = DB.xf.find(e => e.id === id); dup = () => xfForm(null, x); del = () => D.del(`users/${S.target}/xf`, id); }
  else return;
  menuSheet('এই লেনদেন', [{ l: '✏️ সম্পাদনা', f: () => { S.lp = 0; el.click(); } }, { l: '📄 ডুপ্লিকেট (নতুন কপি)', f: dup }, { l: '🗑 মুছুন', f: async () => { if (await confirmSheet('এই এন্ট্রি মুছে ফেলবেন? এটি ফেরানো যাবে না।', 'মুছে ফেলুন', true)) { await del(); toast('মুছে ফেলা হয়েছে'); } } }]);
}
let lpT = 0, lpX = 0, lpY = 0;
$app.addEventListener('pointerdown', e => { const el = e.target.closest('[data-lp]'); if (!el) return; lpX = e.clientX; lpY = e.clientY; clearTimeout(lpT); lpT = setTimeout(() => { S.lp = 1; rowMenu(el); }, 550); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => $app.addEventListener(ev, () => { clearTimeout(lpT); if (S.lp) setTimeout(() => { S.lp = 0; }, 350); }));
$app.addEventListener('pointermove', e => { if (Math.abs(e.clientX - lpX) + Math.abs(e.clientY - lpY) > 12) clearTimeout(lpT); });
$app.addEventListener('contextmenu', e => { if (e.target.closest('[data-lp]')) e.preventDefault(); });
// ---------- খাত ----------
const SWATCH = ['#ff5a1f', '#e5484d', '#d6336c', '#8e44ad', '#2f6fd6', '#0fa3b1', '#1d9d73', '#f0b400', '#ff8a4c', '#a0522d', '#6f675c', '#141210'];
const EMO = ['🛒', '🍚', '🚌', '💡', '📱', '👕', '💊', '📚', '🎓', '🤲', '🎉', '⛽', '🧾', '💼', '🏦', '🌱', '🐟', '🥦', '🛠️', '🎁'];
const firstGlyph = s => { s = String(s || '').trim(); if (!s) return ''; try { const sg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }); return [...sg.segment(s)][0].segment; } catch (e) { return [...s].slice(0, 2).join(''); } };
async function saveSettings(patch) {
  const st = settings(); const cats = patch.cats || catList(); const { id, ...rest } = st;
  const next = { ...rest, start: patch.start ?? st.start ?? 0, cats, inc: cats.filter(c => c.type === 'income').map(c => c.name), exp: cats.filter(c => c.type === 'expense').map(c => c.name) };
  await D.set(`users/${S.target}/meta`, 'settings', next);
}
function viewCats() {
  const st = settings(); const l = catList();
  const sec = (type, title) => { const arr = l.filter(c => c.type === type); return `<h2 class="hn2" style="margin-top:14px">${title}</h2><div class="rows">${arr.map((c, i) => `<div class="srow${c.h ? ' dim' : ''}">${cicE(esc(c.e), c.c)}<b data-act="cat-edit" data-id="${esc(c.id)}" style="cursor:pointer">${esc(c.name)}${c.h ? ' <span class="tag hid">লুকানো</span>' : ''}</b><button data-act="cat-mv" data-id="${esc(c.id)}" data-d="-1" ${i ? '' : 'disabled'} aria-label="ওপরে">▲</button><button data-act="cat-mv" data-id="${esc(c.id)}" data-d="1" ${i < arr.length - 1 ? '' : 'disabled'} aria-label="নিচে">▼</button><button data-act="cat-hide" data-id="${esc(c.id)}" aria-label="লুকান/দেখান">${c.h ? '👁' : '🙈'}</button></div>`).join('') || '<div class="empty small"><p>কোনো খাত নেই।</p></div>'}</div>`; };
  return `<a class="stbal" href="#/accounts">অ্যাকাউন্ট ও শুরুর ব্যালেন্স<b>›</b></a><p class="hn2">▲▼ দিয়ে সাজান, 🙈 দিয়ে লুকান (পুরনো এন্ট্রি ও রিপোর্টে থাকবে)। নাম চাপলে ইমোজি-রং বদলানো যায়।</p>${sec('expense', 'ব্যয়ের খাত')}${sec('income', 'আয়ের খাত')}`;
}
function catForm(c, defType) {
  const old = c ? { ...c } : null;
  formSheet({ title: c ? 'খাত সম্পাদনা' : 'নতুন খাত', values: c ? { ...c, h: c.h ? '1' : '' } : { type: defType || 'expense', name: '', e: '', c: SWATCH[0], h: '' }, delMsg: 'এই খাত মুছে ফেলতে চান? আগের এন্ট্রিগুলো থাকবে, শুধু খাতের তালিকা থেকে সরে যাবে।',
    fields: v => [{ k: 'type', type: 'seg', options: [{ v: 'expense', l: 'ব্যয়' }, { v: 'income', l: 'আয়' }] }, { k: 'name', label: 'খাতের নাম', type: 'text', req: true, ph: 'যেমন: বাজার' }, { k: 'e', label: 'ইমোজি (ফোনের কীবোর্ড থেকে লিখুন বা পেস্ট করুন)', type: 'text', cls: 'emi', ph: '🙂' }, { type: 'fill', target: 'e', options: EMO }, { k: 'c', label: 'রং', type: 'swatch', options: SWATCH }, { k: 'h', type: 'seg', options: [{ v: '', l: 'চালু' }, { v: '1', l: 'লুকানো' }] }],
    onSave: async o => {
      const name = o.name.trim().replace(/\s+/g, ' '); const l = catList();
      if (l.some(x => x.id !== c?.id && x.type === o.type && x.name === name)) throw new Error('এই নামে খাত আগেই আছে');
      const rec = { id: c?.id || (o.type + ':' + newId()), name, type: o.type, e: firstGlyph(o.e) || '🏷️', c: o.c || SWATCH[0], h: o.h === '1' };
      const next = c ? l.map(x => x.id === c.id ? rec : x) : [...l, rec];
      await saveSettings({ cats: next });
      if (c && (c.name !== name || c.type !== o.type)) { const ops = DB.tx.filter(t => t.type === c.type && t.cat === c.name).map(t => ({ op: 'set', path: txPath(), id: t.id, data: { ...strip(t), type: o.type === c.type ? t.type : o.type, cat: name } })); if (ops.length) await D.batch(ops); }
      toast('সংরক্ষিত');
    },
    onDelete: c ? async () => { await saveSettings({ cats: catList().filter(x => x.id !== c.id) }); toast('মুছে ফেলা হয়েছে'); } : null });
}
function startForm() {
  formSheet({ title: 'শুরুর ব্যালেন্স', values: { start: settings().start || '' }, zeroOk: true, fields: () => [{ k: 'start', label: 'প্রথম মাসের শুরুর ব্যালেন্স (টাকা)', type: 'money', big: true }], onSave: async o => { await saveSettings({ start: o.start || 0 }); toast('সংরক্ষিত'); } });
}

// ---------- ফান্ড তালিকা ----------
function debtCard() {
  const on = new Set(P.debtF || []), fl = fundLiab();
  return `<section class="card dbcard"><h2>🔴 আমার দেনায় অন্তর্ভুক্ত</h2><p class="sub">যে ফান্ডের টাকা আপনার নিজের নয়, অন্যের পাওনা — সেটি টিক দিন। হোম পেজে “আমার দেনা”-তে যোগ হবে। বাদ দিলে ফান্ডের মূল হিসাব মুছে যায় না।</p>
  ${allFunds().map(f => { const b = f.bal, i = on.has(f.id); return `<button class="dbrow${i ? ' on' : ''}" data-act="fund-debt" data-f="${esc(f.id)}" role="switch" aria-checked="${i}"><span class="fi">${esc(f.icon || '🗂')}</span><span class="dn">${esc(f.name)}<small>${tk(b)} · ${i ? 'দেনায় অন্তর্ভুক্ত' : 'দেনার হিসাবে নেই'}</small></span><i class="sw"></i></button>`; }).join('')}
  <div class="seg dbseg"><button data-act="fund-debt-all" data-v="1">✓ সব অন্তর্ভুক্ত করুন</button><button data-act="fund-debt-all" data-v="0">সব বাদ দিন</button></div>
  <div class="dbr tot"><span class="dn">ফান্ড থেকে মোট দেনা</span><b class="exp">${tk(fl)}</b></div></section>${(() => { const h = allFunds().filter(f => (P.hidF || []).includes(f.id)); return h.length ? `<section class="card dbcard"><h2>🙈 হোম থেকে লুকানো ফান্ড</h2><p class="sub">এগুলোর হিসাব অক্ষত আছে; শুধু হোম পেজের তালিকায় দেখানো হচ্ছে না।</p>${h.map(f => `<div class="dbr"><span class="fi">${esc(f.icon || '🗂')}</span><span class="dn">${esc(f.name)}</span><button class="btn ghost" data-act="fund-unhide" data-f="${esc(f.id)}">দেখান</button></div>`).join('')}</section>` : ''; })()}`;
}
function viewFunds() {
  const cards = DB.funds.map(f => { const st = fundStats(f); const n = Object.keys(f.members || {}).length; return `<a class="fcard" href="#/fund/${f.id}/dash"><span class="fi big">${esc(f.icon || '🗂')}</span><span class="fm"><b>${esc(f.name)}</b><small>${toBn(st.n)}টি লেনদেন · ${toBn(n)} জন সদস্য</small></span><span class="fb"><b class="${st.b < 0 ? 'exp' : 'inc'}">${tk(st.b)}</b><small>${st.b < 0 ? 'ঘাটতি' : 'হাতে আছে'}</small></span></a>`; }).join('');
  return `<h1 class="pg">ফান্ড ও ম্যানেজমেন্ট</h1><p class="sub">মক্তব, মসজিদ, সমিতি — যার টাকা আপনার কাছে জমা থাকে, তার আলাদা হিসাব এখানে।</p>
  ${cards || `<div class="empty"><p>${S.loaded.funds ? 'এখনও কোনো ফান্ড নেই।' : 'লোড হচ্ছে…'}</p></div>`}
  <button class="btn pri wide" data-act="new-fund">＋ নতুন ফান্ড যোগ করুন</button>${debtCard()}`;
}
// ---------- ফান্ডের বিস্তারিত ----------
const FTABS = [['dash', 'সারাংশ'], ['in', 'কালেকশন'], ['out', 'খরচ'], ['people', 'পরিচিতি'], ['rep', 'রিপোর্ট'], ['set', 'সেটিংস']];
function fundMonths(f) { const s = new Set((DB.ftx[f.id] || []).map(t => (t.date || '').slice(0, 7)).filter(Boolean)); return [...s].sort().reverse(); }
function fundList(f) {
  const tab = route().b; const can = canEditFund(f);
  if (tab === 'people') {
    const unp = `<button class="btn ghost wide" data-act="f-unpaid" data-f="${f.id}" style="margin:8px 0">📋 এই মাসে কে দেয়নি</button>`;
    const all = DB.fpeople[f.id] || []; let l = all; if (S.pgroup) l = l.filter(p => p.group === S.pgroup); if (S.fq) l = l.filter(p => ((p.name || '') + (p.guardian || '') + (p.phone || '')).includes(S.fq.trim()));
    return unp + (l.length ? `<div class="rows">${l.map((p, i) => `<div class="row static"><span class="no">${toBn(all.indexOf(p) + 1)}</span><span class="rm"><b>${esc(p.name)}</b><small>${[p.guardian && 'অভি: ' + esc(p.guardian), p.address && esc(p.address)].filter(Boolean).join(' · ')}</small></span>${p.phone ? `<a class="call" href="tel:${esc(p.phone)}" aria-label="ফোন করুন">☎</a>` : ''}<button class="mini" data-act="f-pstmt" data-f="${f.id}" data-id="${esc(p.id)}" aria-label="স্টেটমেন্ট">📄</button>${p.group ? `<span class="grp">${esc(p.group)}</span>` : ''}${can ? `<button class="mini" data-act="edit-person" data-f="${f.id}" data-id="${esc(p.id)}" aria-label="সম্পাদনা">✎</button>` : ''}</div>`).join('')}</div>` : `<div class="empty"><p>${S.fq || S.pgroup ? 'কিছু পাওয়া যায়নি।' : 'এখনও কেউ যোগ করা হয়নি।'}</p></div>`);
  }
  const type = tab; let l = (DB.ftx[f.id] || []).filter(t => t.type === type && (S.fperiod === 'all' || (t.date || '').slice(0, 7) === S.fperiod));
  if (S.fq) l = l.filter(t => ((t.name || '') + (t.head || '') + (t.note || '') + (t.phone || '')).includes(S.fq.trim()));
  l.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.ts || 0) - (a.ts || 0));
  return l.length ? `<div class="rows">${l.map(t => `<${can ? 'button' : 'div'} class="row${can ? '' : ' static'}" ${can ? `data-act="edit-ftx" data-f="${f.id}" data-id="${esc(t.id)}"` : ''}><span class="rm"><b>${esc(t.name) || '—'}${attIc(attFund(f.id), t.id, t)}${type === 'in' ? `<span class="atic" data-act="f-rcpt" data-f="${f.id}" data-id="${esc(t.id)}" aria-label="রশিদ">🧾</span>` : ''}</b><small>${[t.date && dayLabel({ date: t.date }) + ' ' + toBn(t.date.slice(0, 4)), t.head && `<em class="tag">${esc(t.head)}</em>`, t.qty && esc(t.qty), t.note && esc(t.note)].filter(Boolean).join(' · ')}</small></span><span class="amt ${type === 'in' ? 'inc' : 'exp'}">${(+t.amt) ? tk(t.amt) : '—'}</span></${can ? 'button' : 'div'}>`).join('')}</div>` : `<div class="empty"><p>${S.fq ? 'কিছু পাওয়া যায়নি।' : 'কোনো এন্ট্রি নেই।'}</p></div>`;
}
function viewFund(r) {
  const f = DB.funds.find(x => x.id === r.a);
  if (!f) return `<a class="lnk back" href="#/funds">‹ সব ফান্ড</a><div class="empty"><p>${S.loaded.funds ? 'এই ফান্ড পাওয়া যায়নি বা আপনার অনুমতি নেই।' : 'লোড হচ্ছে…'}</p></div>`;
  const tab = FTABS.some(t => t[0] === r.b) ? r.b : 'dash'; const can = canEditFund(f);
  const head = `<a class="lnk back" href="#/funds">‹ সব ফান্ড</a><h1 class="pg"><span class="fi">${esc(f.icon || '🗂')}</span>${esc(f.name)}</h1>
  <div class="ftabs" role="tablist">${FTABS.map(([k, l]) => `<a role="tab" href="#/fund/${f.id}/${k}" class="${k === tab ? 'on' : ''}">${l}</a>`).join('')}</div>${can ? '' : '<p class="note">আপনি শুধু দেখতে পারবেন।</p>'}`;
  if (tab === 'rep') return head + fundRepCard(f.id);
  if (tab === 'dash') {
    const months = fundMonths(f); const st = fundStats(f, S.fperiod);
    const alerts = st.per.filter(x => x.i || x.o).map(x => x.b < 0 ? `<li class="exp"><b>${esc(x.h)}</b> ফান্ডে ${tk(-x.b)} ঘাটতি</li>` : `<li class="inc"><b>${esc(x.h)}</b> ফান্ডে ${tk(x.b)} আছে</li>`).join('');
    return head + `<label class="period"><span>সময়কাল</span><select id="fperiod"><option value="all">সব সময়</option>${months.map(m => `<option value="${m}"${S.fperiod === m ? ' selected' : ''}>${monthLabel(m)}</option>`).join('')}</select></label>
    <section class="slip"><p class="cap">বর্তমান ক্যাশ</p><p class="big ${st.b < 0 ? 'neg' : ''}">${tk(st.b)}</p><div class="ledger"><div class="lead"><span>মোট কালেকশন</span><i></i><b class="inc">${tk(st.i)}</b></div><div class="lead"><span>মোট খরচ</span><i></i><b class="exp">${tk(st.o)}</b></div><div class="lead"><span>লেনদেন</span><i></i><b>${toBn(st.n)}টি</b></div></div></section>
    <section class="card"><h2>বাবদ অনুযায়ী</h2>${st.per.map(x => `<div class="head"><b>${esc(x.h)}</b><span class="chip ${x.b < 0 ? 'bad' : 'ok'}">${x.b < 0 ? 'ঘাটতি' : 'আছে'}</span><div class="hn"><span>কালেকশন<b class="inc">${tk(x.i)}</b></span><span>খরচ<b class="exp">${tk(x.o)}</b></span><span>ব্যালেন্স<b class="${x.b < 0 ? 'exp' : 'inc'}">${tk(x.b)}</b></span></div></div>`).join('')}</section>
    ${alerts ? `<section class="card"><h2>নজর দিন</h2><ul class="alerts">${alerts}</ul></section>` : ''}`;
  }
  if (tab === 'set') return head + fundSettings(f);
  const months = fundMonths(f);
  const filter = tab === 'people' ? `<div class="chips"><button data-act="pgroup" data-g="" class="${!S.pgroup ? 'on' : ''}">সবাই ${toBn((DB.fpeople[f.id] || []).length)}</button>${(f.groups || []).map(g => `<button data-act="pgroup" data-g="${esc(g)}" class="${S.pgroup === g ? 'on' : ''}">${esc(g)} গ্রুপ ${toBn((DB.fpeople[f.id] || []).filter(p => p.group === g).length)}</button>`).join('')}</div>`
    : `<label class="period"><span>সময়কাল</span><select id="fperiod"><option value="all">সব সময়</option>${months.map(m => `<option value="${m}"${S.fperiod === m ? ' selected' : ''}>${monthLabel(m)}</option>`).join('')}</select></label><div class="total"><span>${tab === 'in' ? 'মোট কালেকশন' : 'মোট খরচ'}</span><b class="${tab === 'in' ? 'inc' : 'exp'}">${tk((DB.ftx[f.id] || []).filter(t => t.type === tab && (S.fperiod === 'all' || (t.date || '').slice(0, 7) === S.fperiod)).reduce((s, t) => s + (+t.amt || 0), 0))}</b></div>`;
  return head + filter + `<input class="search" id="fq" type="search" placeholder="খুঁজুন" value="${esc(S.fq)}" autocomplete="off"><div id="flist">${fundList(f)}</div>`;
}
function fundSettings(f) {
  const mem = Object.entries(f.members || {}); const mng = canManageFund(f);
  return `${(() => { const i = (P.debtF || []).includes(f.id); return `<section class="card dbcard"><button class="dbrow${i ? ' on' : ''}" data-act="fund-debt" data-f="${esc(f.id)}" role="switch" aria-checked="${i}"><span class="fi">🔴</span><span class="dn">আমার দেনায় অন্তর্ভুক্ত করুন<small>${i ? 'এই ফান্ডের জমা হোম পেজের “আমার দেনা”-তে আছে' : 'দেনার হিসাবে নেই'}</small></span><i class="sw"></i></button></section>`; })()}<section class="card"><h2>সদস্য ও অনুমতি</h2><p class="sub">যাকে যোগ করবেন, শুধু সে-ই এই ফান্ড দেখতে পারবে।</p>${mem.map(([id, m]) => `<div class="mem"><span class="rm"><b>${esc(m.n || id)}</b><small>@${esc(m.u || '')}${id === f.createdBy ? ' · মালিক' : ''}</small></span><span class="chip">${m.r === 'editor' ? 'সম্পাদক' : 'দর্শক'}</span>${mng && id !== f.createdBy ? `<button class="mini" data-act="rm-member" data-f="${f.id}" data-id="${esc(id)}" aria-label="সরান">✕</button>` : ''}</div>`).join('')}${mng ? `<button class="btn pri" data-act="add-member" data-f="${f.id}">সদস্য যোগ করুন</button>` : ''}</section>
  ${mng ? `<section class="card"><h2>ফান্ডের তথ্য</h2><button class="btn ghost" data-act="edit-fund" data-f="${f.id}">নাম, বাবদ ও গ্রুপ বদলান</button><button class="btn ghost" data-act="fund-rates" data-f="${f.id}">💲 ফি-এর হার ঠিক করুন</button><button class="btn ghost" data-act="csv-fund" data-f="${f.id}">CSV ডাউনলোড</button>${isSuper() || f.createdBy === S.me.uid ? `<button class="btn ghost danger" data-act="del-fund" data-f="${f.id}">এই ফান্ড মুছে ফেলুন</button>` : ''}</section>` : ''}`;
}

// ---------- প্রোফাইল ----------
const THEMES = [['auto', 'ডিভাইস অনুযায়ী'], ['light', 'দিন'], ['dark', 'রাত']];
const curTheme = () => { try { return localStorage.getItem('ah_theme') || 'auto'; } catch (e) { return 'auto'; } };
const isDark = () => { const t = curTheme(); return t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); };
function applyTheme(t) { if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? '#16130f' : '#f5f0e8'); }
const FS = [[.92, 'ছোট'], [1, 'স্বাভাবিক'], [1.1, 'বড়'], [1.2, 'অনেক বড়']];
const seg = (act, k, cur, l) => `<div class="seg wrap">${l.map(([v, t]) => `<button data-act="${act}" data-k="${k}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
const SI = {
  gen: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  look: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.5-2.2-.5-1.2.3-2.3 1.6-2.3H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>',
  acct: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h13v4M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14h2"/></svg>',
  data: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
};
function viewSettings() {
  const u = S.me; const th = curTheme(); const og = S.sg || '';
  const cp = (k, l, def) => `<div class="fsrow"><label for="pf_${k}">${l}</label><input id="pf_${k}" type="color" value="${P[k] || getComputedStyle(document.documentElement).getPropertyValue(def).trim() || '#888888'}"><button class="minibtn" data-act="pf-clear" data-k="${k}">ডিফল্ট</button></div>`;
  const lnk = (ic, t, d, h) => `<a class="slink" href="${h}"><span class="sic">${ic}</span><span><b>${t}</b><small>${d}</small></span><i>${SI.chev}</i></a>`;
  const grp = (id, ic, t, d, body, cls = '') => `<section class="sgrp g-${id} ${cls}${og === id ? ' open' : ''}"><button class="sgh" data-act="sg" data-g="${id}" aria-expanded="${og === id}"><span class="sic">${ic}</span><span class="sgt"><b>${t}</b><small>${d}</small></span><i class="chev">${SI.chev}</i></button>${og === id ? `<div class="sgb">${body}</div>` : ''}</section>`;
  const ssub = t => `<div class="ssub">${t}</div>`, hint = t => `<p class="shint">${t}</p>`;
  const opt = (ic, t, d, act, tone = '') => `<button class="slink opt ${tone}" data-act="${act}"><span class="sic">${ic}</span><span><b>${t}</b><small>${d}</small></span><i>${SI.chev}</i></button>`;
  const tgl = (ic, t, d, on, act) => `<button class="slink opt" data-act="${act}" role="switch" aria-checked="${on}"><span class="sic">${ic}</span><span><b>${t}</b><small>${d}</small></span><span class="sw ${on ? 'on' : ''}"></span></button>`;
  const cc = (k, l, def) => `<div class="cchip"><span>${l}</span><input id="pf_${k}" type="color" value="${P[k] || getComputedStyle(document.documentElement).getPropertyValue(def).trim() || '#888888'}"><button class="minibtn" data-act="pf-clear" data-k="${k}" aria-label="ডিফল্ট রং">↺</button></div>`;
  const hasFont = !!localStorage.getItem('ah_font');
  const gen = `${ssub('অ্যাপের পরিচয়')}<div class="idrow">${logo(56)}<div><label for="pf_name">অ্যাপের নাম</label><input id="pf_name" value="${esc(P.name)}" maxlength="30" placeholder="আমার হিসাব"></div></div>
  ${opt('🖼️', 'লোগো বদলান', P.logo ? 'নিজের লোগো ব্যবহার হচ্ছে' : 'নিজের ছবি বা লোগো বাছুন', 'pf-logo')}${P.logo ? opt('↩️', 'ডিফল্ট লোগো ফেরান', 'আগের লোগো আবার চালু করুন', 'pf-logo-clear') : ''}
  ${hint('এখানে বদলালে শুধু অ্যাপের ভেতরের লোগো বদলায়। ফোনের হোম স্ক্রিন আইকন বদলাতে নতুন APK লাগে।')}
  ${ssub('লেখার ফন্ট')}${opt('🔤', hasFont ? 'নিজের ফন্ট ব্যবহার হচ্ছে' : 'নিজের ফন্ট বসান', 'ফাইল বাছুন: .ttf / .otf / .woff — পুরো অ্যাপের বাংলা লেখা বদলাবে', 'font-pick')}${hasFont ? opt('↩️', 'ডিফল্ট ফন্টে ফিরুন', 'অ্যাপের নিজস্ব ফন্ট', 'font-clear') : ''}
  ${ssub('অ্যাকাউন্ট')}${opt('🔑', 'পাসওয়ার্ড বদলান', 'নতুন পাসওয়ার্ড সেট করুন', 'chpw')}${opt('📧', 'ইমেইল দিয়ে লগইন করুন', (() => { const em = D.currentEmail ? D.currentEmail() : ''; return em && !em.endsWith('.invalid') ? 'এখনকার লগইন ইমেইল: ' + em : 'এখন আইডি (@' + (u.username || '') + ') দিয়ে ঢোকেন — আসল ইমেইল সেট করুন'; })(), 'chem')}
  <input id="pf_logo" type="file" accept="image/*" hidden><input id="pf_font" type="file" accept=".ttf,.otf,.woff,.woff2,font/*" hidden>`;
  const look = `${cv.settingsHtml()}${ssub('থিম ও রং')}<label>দিন/রাত</label><div class="seg wrap" data-theme>${THEMES.map(([k, l]) => `<button data-act="theme" data-v="${k}" class="${th === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <label>মূল রং (অ্যাকসেন্ট)</label><div class="swrow" data-sw2>${ACCENTS.map(c => `<button type="button" data-act="pf-accent" data-v="${c}" class="${(P.accent || ACCENTS[0]) === c ? 'on' : ''}" style="background:${c}" aria-label="রং"></button>`).join('')}<label class="swc">🎨<input id="pf_accent" type="color" value="${P.accent || '#ff5a1f'}"></label></div>
  ${ssub('আকার ও ধরন')}<label>লেখার আকার</label>${seg('pf', 'fs', P.fs, FS)}
  <label>কার্ড স্টাইল</label>${seg('pf', 'card', P.card, [['soft', 'নরম'], ['flat', 'সমতল'], ['round', 'গোল'], ['sharp', 'কোণা']])}
  <label>স্পর্শে হালকা কম্পন</label>${seg('pf', 'haptic', P.haptic || 'on', [['on', 'চালু'], ['off', 'বন্ধ']])}
  <label>ব্যাকগ্রাউন্ড</label>${seg('pf', 'bg', P.bg, [['warm', 'উষ্ণ'], ['plain', 'সাদা'], ['cool', 'নীলচে']])}
  ${ssub('রঙের ব্যবস্থা')}<div class="cgrid">${cc('cInc', '🟢 আয়', '--inc')}${cc('cExp', '🟠 ব্যয়', '--exp')}${cc('cLoan', '🟡 ঋণ', '--loan')}${cc('cSav', '🔵 সঞ্চয়', '--sav')}</div>${hint('↺ চাপলে ডিফল্ট রং ফিরে আসে।')}
  ${ssub('হোম স্ক্রিনের অংশ')}<div class="slist"><div class="srow"><b>🧠 স্মার্ট আর্থিক বিশ্লেষণ কার্ড (সবার উপরে)</b><button data-act="ins-tg" class="vis ${P.insOn === false ? '' : 'on'}" aria-label="দেখান/লুকান">${P.insOn === false ? '🚫' : '👁'}</button></div>${P.dash.map((d, i) => `<div class="srow"><b>${esc(DASH.find(x => x[0] === d.id)[1])}</b><button data-act="dash-up" data-i="${i}" ${i ? '' : 'disabled'} aria-label="ওপরে">▲</button><button data-act="dash-dn" data-i="${i}" ${i < P.dash.length - 1 ? '' : 'disabled'} aria-label="নিচে">▼</button><button data-act="dash-tg" data-i="${i}" class="vis ${d.on ? 'on' : ''}" aria-label="${d.on ? 'দেখাচ্ছে' : 'লুকানো'}">${d.on ? '👁' : '🚫'}</button></div>`).join('')}</div>`;
  const ntf = `${tgl('📅', 'মাস শেষের সারাংশ', P.mend === false ? 'বন্ধ আছে' : 'প্রতি মাসের শেষ দিন রাত ৮টায় নোটিফিকেশন', P.mend !== false, 'mend-toggle')}${opt('📊', 'এই মাসের সারাংশ দেখুন', 'আয়, ব্যয়, উদ্বৃত্ত ও ফান্ডের অবস্থা', 'msum-now')}
  ${hint('নোটিফিকেশন না এলেও নতুন মাসের প্রথম ৩ দিনে অ্যাপ খুললে আগের মাসের সারাংশ দেখানো হয়। ফোনে অ্যাপ একবার খুললে পরের মাসের জন্য নিজে সেট হয়।')}`;
  const acct = `${ssub('হোম পেজের ব্যালেন্স')}${seg('pf', 'balMode', P.balMode, [['month', 'মাসভিত্তিক আলাদা'], ['cum', 'ধারাবাহিক জের']])}${hint(P.balMode === 'cum' ? 'আগের মাসের ব্যালেন্স পরের মাসে যোগ হয়ে চলে।' : 'প্রতিটি মাস নিজের আলাদা হিসাব — এক মাসের ক্লোজিং অন্য মাসের ওপেনিংয়ের সাথে মেলানো হয় না।')}
  ${ssub('ব্যবস্থাপনা')}` + lnk('🗂️', 'আয়/ব্যয়ের খাত', 'ইমোজি, রং, সাজানো', '#/cats') + lnk('💰', 'টাকা/অ্যাকাউন্ট', 'ক্যাশ, ব্যাংক, মোবাইল ব্যাংকিং', '#/accounts') + lnk('🕌', 'ফান্ড ও ম্যানেজমেন্ট', 'মসজিদ/মাদ্রাসা ফান্ড ও অন্যান্য', '#/funds') + lnk('🎨', 'কাস্টমাইজেশন সেন্টার', 'ব্যক্তিগত · মসজিদ · মাদ্রাসা আলাদা সাজ', '#/custom');
  const lastBk = (() => { const n = +localStorage.getItem('ah_lastfile') || 0; return n ? new Date(n).toLocaleDateString('bn-BD') : 'এখনও নেওয়া হয়নি'; })();
  const dat = `${cloud ? syncBox() : hint('তথ্য শুধু এই ফোনে আছে — ফোন হারালে তথ্য হারাবে। নিয়মিত ব্যাকআপ রাখুন।')}
  ${ssub('ব্যাকআপ')}${opt('💾', 'ব্যাকআপ ফাইল তৈরি করুন (ছবিসহ)', 'সর্বশেষ: ' + lastBk + ' · সপ্তাহে একবার স্মরণ করানো হয়', 'export')}${gdReady() ? (gdOn() ? opt('⬆️', 'এখনই Google Drive-এ আপলোড', gdInfo().last ? 'সর্বশেষ: ' + new Date(gdInfo().last).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' }) : 'এখনও আপলোড হয়নি', 'gd-up') + opt('🔁', 'স্বয়ংক্রিয় ব্যাকআপ', gdAutoDays() ? (gdAutoDays() === 1 ? 'প্রতিদিন' : 'প্রতি ' + toBn(gdAutoDays()) + ' দিনে') + ' · অ্যাপ খোলার সময়' : 'বন্ধ', 'gd-auto') + opt('🔌', 'Drive-এর সংযোগ বিচ্ছিন্ন করুন', 'আবার সংযুক্ত করতে কোড লাগবে', 'gd-off') : opt('🔗', gdExpired() ? 'Drive আবার সংযুক্ত করুন' : 'Google Drive সংযুক্ত করুন', gdExpired() ? 'অনুমতির মেয়াদ শেষ — কোড দিয়ে নবায়ন করুন' : 'একবার কোড দিয়ে অনুমতি — তারপর এক চাপে আপলোড', 'gd-conn', gdExpired() ? 'warn' : '')) : ''}${opt('📤', 'শেয়ার করে Drive-এ পাঠান', 'ব্যাকআপ তৈরি হয়ে শেয়ার মেনু খুলবে — "Drive" বেছে নিন', 'export-share')}${opt('📥', 'ব্যাকআপ থেকে ফিরিয়ে আনুন', 'আগের ব্যাকআপ ফাইল বাছুন', 'import')}
  ${ssub('Export')}${opt('📄', 'স্প্রেডশিট (CSV)', 'যেকোনো এক্সেল/শিটে খোলা যায়', 'csv-me')}${opt('📗', 'Excel ফাইল (.xlsx)', 'সম্পূর্ণ ফরম্যাটসহ', 'csv-xlsx')}
  ${ssub('যাচাই')}${opt('🔍', 'ভুল খোঁজো', 'ডুপ্লিকেট, ভুল তারিখ, শূন্য টাকা', 'audit')}<input id="file" type="file" accept=".json,application/json" hidden>`;
  const rst = `${hint('সব আয়-ব্যয়, ঋণ, অ্যাকাউন্ট ও ফান্ডের তথ্য স্থায়ীভাবে মুছে ৳০ করা হবে। মোছার আগে ব্যাকআপ ফাইল তৈরি হয় এবং দুবার নিশ্চিত করতে হয়।')}<button class="btn danger-fill" data-act="zero">সব হিসাব শূন্য করুন</button>`;
  const adm = `${isSuper() ? lnk('🛡️', 'অ্যাডমিন প্যানেল', 'ব্যবহারকারী ও নিবন্ধন', '#/admin') : ''}${hint('মোড: ' + (cloud ? 'অনলাইন (Firebase)' : 'লোকাল — Firebase ছাড়া সম্পূর্ণ কাজ করে'))}`;
  return `<h1 class="pg">সেটিংস</h1>
  <section class="card who"><span class="avatar big">${esc((u.name || '?').trim()[0])}</span><div class="wn"><b>${esc(u.name)}</b><small>@${esc(u.username || '')}</small><span class="chip ${isSuper() ? 'gold' : ''}">${isSuper() ? 'সুপার এডমিন' : 'ব্যবহারকারী'}</span></div>
    <div class="wst"><a class="wch ${lockOn() ? 'ok' : ''}" href="javascript:void 0" data-act="sg" data-g="sec">${SI.lock}<span>${lockOn() ? 'লক চালু' : 'লক বন্ধ'}</span></a><a class="wch ${gdOn() ? 'ok' : gdExpired() ? 'bad' : ''}" href="javascript:void 0" data-act="sg" data-g="data">${SI.data}<span>${gdOn() ? 'Drive সংযুক্ত' : gdExpired() ? 'Drive নবায়ন দরকার' : 'Drive নেই'}</span></a></div></section>
  <div class="scap">অ্যাপ</div>
  ${grp('gen', SI.gen, 'সাধারণ', 'নাম, লোগো, পাসওয়ার্ড', gen)}
  ${grp('look', SI.look, 'অ্যাপের চেহারা', 'থিম, রং, লেখার আকার, হোম স্ক্রিন', look)}
  ${grp('ntf', '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/></svg>', 'নোটিফিকেশন ও সারাংশ', 'মাস শেষের সারাংশ', ntf)}
  <div class="scap">হিসাব ও নিরাপত্তা</div>
  ${grp('acct', SI.acct, 'হিসাব ও ক্যাটাগরি', 'খাত, অ্যাকাউন্ট, ফান্ড', acct)}
  ${grp('sec', SI.lock, 'নিরাপত্তা (অ্যাপ লক)', lockOn() ? 'PIN ও ফিঙ্গারপ্রিন্ট/ফেস — চালু আছে' : 'PIN, ফিঙ্গারপ্রিন্ট, ফেস লক', lockPanel(P.uname))}
  ${grp('data', SI.data, 'ডাটা ও ব্যাকআপ', 'ব্যাকআপ, Restore, Export', dat)}
  <div class="scap">অন্যান্য</div>
  ${isSuper() ? grp('adm', SI.shield, 'অ্যাডমিন', 'ব্যবহারকারী ব্যবস্থাপনা', adm) : ''}
  ${grp('rst', SI.trash, 'ডাটা রিসেট', 'সব হিসাব শূন্য করুন', rst, 'dang')}
  <button class="btn ghost danger wide" data-act="logout">লগআউট</button><p class="ver">${esc(appName())} · সংস্করণ ${VER}</p>`;
}
function viewCustom() {
  const card = (e, n, desc, href, k) => { const c = k ? fm.cfg(k) : null; return `<a class="card cc" href="${href}"><span class="ccE">${c ? (c.logo ? `<img class="lg" src="${esc(c.logo)}" width="44" height="44" alt="">` : esc(c.e)) : logo(44)}</span><span><b>${esc(c ? c.name : n)}</b><small>${desc}</small></span><span class="amt" style="color:var(--mut)">›</span></a>`; };
  return `<p class="sub" style="margin:4px 4px 12px">প্রতিটি আলাদাভাবে সাজানো যায় — লোগো, নাম, থিম/রং, খাত, ড্যাশবোর্ড।</p>
  ${card('', appName(), 'ব্যক্তিগত হিসাব: লোগো, নাম, থিম, রং, ফন্ট, ড্যাশবোর্ড', '#/settings')}
  ${card('', '', 'লোগো, নাম, রং, খাত, ইমোজি, উইজেট, অ্যাকাউন্ট, দাতার ঘর, রিপোর্ট', '#/fm/mosque/set', 'mosque')}
  ${card('', '', 'লোগো, নাম, রং, খাত, ইমোজি, উইজেট, অ্যাকাউন্ট, শিক্ষার্থীর ঘর, রিপোর্ট', '#/fm/madrasa/set', 'madrasa')}${card('', '', 'নাম, লোগো, রং, খাত, সদস্য, মাসিক বিল, রিপোর্ট', '#/fm/wifi/set', 'wifi')}`;
}
const VER = "7.16";
// ---------- অ্যাডমিন ----------
function viewAdmin() {
  const rows = DB.users.map(u => `<div class="mem"><span class="rm"><b>${esc(u.name)}</b><small>@${esc(u.username || '')}${u.active === false ? ' · বন্ধ' : ''}</small></span><span class="chip ${u.role === 'super' ? 'gold' : ''}">${u.role === 'super' ? 'সুপার' : 'সাধারণ'}</span><button class="mini" data-act="user-menu" data-id="${esc(u.id)}" aria-label="আরও">⋯</button></div>`).join('');
  return `<a class="lnk back" href="#/me">‹ আমি</a><h1 class="pg">অ্যাডমিন প্যানেল</h1>
  <section class="card"><div class="h-row"><h2>ব্যবহারকারী (${toBn(DB.users.length)})</h2></div>${rows || '<p class="sub">লোড হচ্ছে…</p>'}<button class="btn pri" data-act="new-user">নতুন ব্যবহারকারী তৈরি করুন</button></section>
  <section class="card"><h2>নিবন্ধন</h2><p class="sub">চালু থাকলে লগইন পাতা থেকে যে কেউ নিজের আইডি খুলতে পারবে।</p><div class="seg"><button data-act="signup" data-v="1" class="${S.appCfg.signup !== false ? 'on' : ''}">চালু</button><button data-act="signup" data-v="0" class="${S.appCfg.signup === false ? 'on' : ''}">বন্ধ</button></div></section>
  <section class="card"><div class="h-row"><h2>অনলাইন বাণী (${toBn((DB.quotes || []).length)})</h2></div><p class="sub">সবাই পড়তে পারে, শুধু সুপার এডমিন যোগ/সম্পাদনা করতে পারে। আজকের তারিখের বাণী থাকলে সেটি ব্যালেন্স কার্ডে আগে দেখায়; ইন্টারনেট না থাকলে ভেতরের ৩০টি চলে।</p>${(DB.quotes || []).map(q => `<div class="mem"><span class="rm"><b dir="auto">${esc(String(q.text || '').slice(0, 60))}</b><small>${esc(q.lang || '')} · ${esc(q.date || 'তারিখ ছাড়া')} · ${esc(q.topic || '')}</small></span><button class="mini" data-act="q-edit" data-id="${esc(q.id)}" aria-label="সম্পাদনা">✎</button></div>`).join('')}<button class="btn pri" data-act="q-new">বাণী যোগ করুন</button></section>`;
}

// ---------- লগইন / সেটআপ / নিবন্ধন ----------
async function authMode() {
  try { if (await D.needsSetup()) return 'setup'; S.appCfg = await D.getAppConfig(); } catch (e) { S.authErr = cloud ? 'ডেটাবেসে সংযোগ হয়নি। ইন্টারনেট ও Firebase নিয়ম (rules) প্রকাশ করা আছে কিনা দেখুন। ' + (e.message || '') : e.message; return 'login'; }
  return 'login';
}
function renderAuth() {
  const m = S.authMode || 'login'; const setup = m === 'setup', su = m === 'signup';
  $app.innerHTML = `<div class="auth"><div class="aw"><div class="mark">${logo(72)}</div><h1>${esc(appName())}</h1><p class="tag">${setup ? 'প্রথমবার — সুপার এডমিন অ্যাকাউন্ট খুলুন' : su ? 'নতুন অ্যাকাউন্ট খুলুন' : 'আপনার নিজের হিসাবে ঢুকুন'}</p>
  <form id="authf" novalidate>${setup || su ? `<label for="a_name">আপনার নাম</label><input id="a_name" autocomplete="name" value="${esc(S.av.name)}">` : ''}<label for="a_id">${setup || su ? 'আইডি (ইংরেজি অক্ষর/সংখ্যা, ৩+)' : 'আইডি বা ইমেইল'}</label><input id="a_id" autocapitalize="off" autocomplete="username" inputmode="email" value="${esc(S.av.id)}"><label for="a_pw">পাসওয়ার্ড</label><input id="a_pw" type="password" autocomplete="${setup || su ? 'new-password' : 'current-password'}">
  <p class="err" role="alert">${esc(S.authErr)}</p><button class="btn gold" type="submit" ${S.busy ? 'disabled' : ''}>${S.busy ? 'অপেক্ষা করুন…' : setup ? 'অ্যাকাউন্ট খুলুন আনুন' : su ? 'অ্যাকাউন্ট খুলুন' : 'ঢুকুন'}</button></form>
  ${!setup && m === 'login' ? `${cloud ? '<button class="lnk2" data-act="forgot">পাসওয়ার্ড ভুলে গেছেন?</button>' : ''}${S.appCfg.signup !== false ? '<button class="lnk2" data-act="to-signup">নতুন অ্যাকাউন্ট খুলুন</button>' : ''}` : ''}${su ? '<button class="lnk2" data-act="to-login">আগের অ্যাকাউন্টে ঢুকুন</button>' : ''}</div></div>`;
  $app.querySelector('#authf').onsubmit = async ev => {
    ev.preventDefault(); if (S.busy) return; const id = $app.querySelector('#a_id').value.trim().toLowerCase(), pw = $app.querySelector('#a_pw').value, name = ($app.querySelector('#a_name') || {}).value?.trim();
    const bad = (setup || su) ? (!name ? 'নাম লিখুন' : !validId(id) ? 'আইডিতে শুধু ইংরেজি ছোট অক্ষর, সংখ্যা, . _ - ব্যবহার করুন (কমপক্ষে ৩টি), অথবা ইমেইল দিন' : pw.length < 6 ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন' : '') : (!id || !pw ? 'আইডি ও পাসওয়ার্ড দিন' : '');
    S.av = { name: name || '', id };
    if (bad) { S.authErr = bad; return renderAuth(); }
    S.busy = true; S.authErr = ''; renderAuth();
    try {
      if (setup) { const uid = await D.setupSuper(id, pw, name); S.me = S.me || { uid }; }
      else if (su) await D.signup(id, pw, name); else await D.login(id, pw);
    } catch (e) { S.authErr = e.message; }
    S.busy = false; if (!S.me) renderAuth();
  };
}

// ---------- ফর্ম ----------
const defDate = () => S.month === todayStr().slice(0, 7) ? todayStr() : S.month + '-01';
const strip = ({ id, ...d }) => d;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const cellOpts = (list, cur, blank) => { const o = [...list]; if (cur && !o.includes(cur)) o.push(cur); return blank ? [{ v: '', l: blank }, ...o.map(x => ({ v: x, l: x }))] : o.map(x => ({ v: x, l: x })); };
const accOpts = cur => { const o = accVis().map(a => ({ v: a.id, l: a.e + ' ' + a.name })); if (cur && !o.some(x => x.v === cur)) { const a = accAll().find(x => x.id === cur); if (a) o.push({ v: a.id, l: a.e + ' ' + a.name }); } return o; };
function recurHint(t, v) {
  const it = (v.item || '').trim(), a = +v.amt; let h = '🔁 নিয়মিত লেনদেন (আপনি বেছে না নিলে কিছুই বদলাবে না)';
  if (it && a > 0) { const ms = new Set(DB.tx.filter(x => x.type === 'expense' && (!t || x.id !== t.id) && (x.item || '').trim() === it && +x.amt === a).map(x => x.date.slice(0, 7))); ms.delete((v.date || '').slice(0, 7)); if (ms.size >= 2) h = '🔁 এই লেনদেন আগের ' + toBn(ms.size) + ' মাসেও একই টাকায় হয়েছে — নিয়মিত হিসেবে চিহ্নিত করবেন?'; }
  return h;
}
function txForm(t, defType, pre) {
  const base = t || pre; const rem = a => { try { localStorage.setItem('ah_lastacc', a); } catch (e) {} };
  formSheet({
    title: t ? 'এন্ট্রি সম্পাদনা' : 'নতুন এন্ট্রি', advOpen: !!t,
    values: base ? { ...base, acc: accId(base.acc), date: pre ? (pre.date || todayStr()) : base.date, noIns: base.noIns ? '1' : '', recur: base.recur ? (base.noIns ? 'mx' : 'm') : '' } : { type: defType || 'expense', date: defDate(), item: '', amt: '', cat: '', note: '', acc: defAcc() },
    fields: v => { const ty = v.type, hasCat = ty === 'income' || ty === 'expense'; const f = [{ k: 'type', type: 'seg', options: Object.entries(TYPE_L).map(([k, l]) => ({ v: k, l })) }, { k: 'amt', label: 'পরিমাণ (টাকা)', type: 'money', big: true, req: true, ph: '০' }];
      if (hasCat) f.push({ k: 'cat', label: ty === 'income' ? 'ধরন' : 'খাত', type: 'cats', options: [{ v: '', l: '—' }, ...catOpts(ty, v.cat)] });
      if (ty === 'income' || ty === 'expense') f.push(photoField(attPersonal(), t?.id, t?.att));
      f.push({ k: 'item', label: 'আইটেম', type: 'text', adv: true, ph: ty === 'income' ? 'যেমন: বেতন' : 'যেমন: বিস্কুট' }, { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text', adv: true }, { k: 'date', label: 'তারিখ', type: 'datep', req: true, adv: true }, { k: 'acc', label: 'অ্যাকাউন্ট', type: 'select', options: accOpts(v.acc), adv: true }); if (ty === 'expense') f.push({ k: 'recur', label: recurHint(t, v), type: 'seg', adv: true, options: [{ v: '', l: 'সাধারণ' }, { v: 'm', l: '🔁 নিয়মিত (প্রতি মাসে)' }, { v: 'mx', l: '🔁 নিয়মিত + ইনসাইটে নয়' }] }); if (ty === 'expense') f.push({ k: 'noIns', label: '🎯 স্মার্ট ইনসাইট (শুধু বিশ্লেষণ — হিসাব ঠিকই থাকবে)', type: 'seg', adv: true, options: [{ v: '', l: 'ইনসাইটে আসবে' }, { v: '1', l: '🚫 ইনসাইটে দেখাবেন না' }] }); return f; },
    onSave: async o => {
      const data = { type: o.type, date: o.date, item: o.item, amt: o.amt, cat: o.type === 'income' || o.type === 'expense' ? (o.cat || '') : '', note: o.note, acc: accId(o.acc), ts: t?.ts || Date.now(), createdAt: t?.createdAt || t?.ts || Date.now(), updatedAt: Date.now() };
      if (o.type === 'expense' && (o.noIns === '1' || o.recur === 'mx')) data.noIns = true;
      if (o.type === 'expense' && (o.recur === 'm' || o.recur === 'mx')) data.recur = 'month';
      if (t?.src) { data.src = t.src; data.srcId = t.srcId; }
      if (t?.dateUnknown && o.date === t.date) data.dateUnknown = true;
      const tid = t ? t.id : newId(); data.att = (o.type === 'income' || o.type === 'expense') ? await attSave(attPersonal(), tid, o.photo, t?.att) : 0; if (!data.att) delete data.att;
      rem(data.acc); await D.set(txPath(), tid, data); S.month = o.date.slice(0, 7);
      toast(t ? 'বদলানো হয়েছে' : 'যোগ হয়েছে'); if (!t && pre && typeof pre.after === 'function') setTimeout(pre.after, 350);
    },
    onDelete: t ? async () => { await D.del(txPath(), t.id); if (t.att) { try { await D.del(attPersonal(), t.id); } catch (e) {} } toast('মুছে ফেলা হয়েছে'); } : null,
  });
}
const ICONS = ['🕌', '📚', '🌱', '🏠', '🤝', '💰', '🎓', '🗂'];
function fundFields(v) { return [{ k: 'name', label: 'নাম', type: 'text', req: true, ph: 'যেমন: মসজিদ ব্যবস্থাপনা' }, { k: 'icon', label: 'চিহ্ন', type: 'select', options: cellOpts(ICONS, v.icon) }, { k: 'heads', label: 'বাবদ (প্রতি লাইনে একটি)', type: 'textarea', rows: 4, hint: 'যেমন: জেনারেল, পুরস্কার — কালেকশন ও খরচ এই বাবদ ধরে আলাদা হিসাব হবে।' }, { k: 'groups', label: 'পরিচিতির গ্রুপ (কমা দিয়ে, ঐচ্ছিক)', type: 'text', ph: 'ক, খ' }]; }
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
function newFund() {
  formSheet({ title: 'নতুন ম্যানেজমেন্ট', values: { name: '', icon: '🕌', heads: 'জেনারেল', groups: '' }, fields: fundFields, saveLabel: 'তৈরি করুন', onSave: async o => {
    const me = S.me; const id = newId(); await D.set('funds', id, { name: o.name, icon: o.icon, heads: lines(o.heads), groups: o.groups.split(/[,،]/).map(x => x.trim()).filter(Boolean), createdBy: me.uid, createdAt: Date.now(), members: { [me.uid]: { r: 'editor', n: me.name, u: me.username } }, memberIds: [me.uid] }); go('#/fund/' + id + '/dash');
  } });
}
function editFund(f) {
  formSheet({ title: 'ফান্ডের তথ্য', values: { name: f.name, icon: f.icon, heads: (f.heads || []).join('\n'), groups: (f.groups || []).join(', '), id: f.id }, fields: fundFields, onSave: async o => { await D.set('funds', f.id, { ...strip(f), name: o.name, icon: o.icon, heads: lines(o.heads), groups: o.groups.split(/[,،]/).map(x => x.trim()).filter(Boolean) }); toast('বদলানো হয়েছে'); } });
}
const rateChips = (rates, key, toBnF = true) => { const R = rates || {}, ks = key && R[key] ? [key] : Object.keys(R).filter(x => +R[x] > 0); return ks.length ? [{ type: 'fill', target: 'amt', options: ks.map(x => [String(+R[x]), `💲 ${x} ${tk(+R[x])}`]) }] : []; };
function ratesForm(f) {
  const hs = f.heads || []; if (!hs.length) return toast('আগে ফান্ডে "বাবদ" যোগ করুন');
  formSheet({ title: '💲 ফি-এর হার (একবার ঠিক করুন)', zeroOk: true, saveLabel: 'সংরক্ষণ করুন', values: Object.fromEntries(hs.map((h, i) => ['r' + i, (f.rates || {})[h] || ''])),
    fields: () => [...hs.map((h, i) => ({ k: 'r' + i, label: h, type: 'money', ph: 'হার নেই' }))],
    onSave: async o => { const rates = {}; hs.forEach((h, i) => { if (+o['r' + i] > 0) rates[h] = +o['r' + i]; }); await D.set('funds', f.id, { ...strip(f), rates }); toast('হার সংরক্ষিত'); } });
}
function ftxForm(f, type, t) {
  const inn = type === 'in'; let warned = '';
  formSheet({
    ctxTabs: !t && /^#\/fund\//.test(location.hash) ? { name: f.name, icon: esc(f.icon || '🗂'), color: f.color || '', items: [['in', 'কালেকশন'], ['out', 'খরচ']], cur: type, pick: v => ftxForm(f, v) } : null,
    title: t ? (inn ? 'কালেকশন সম্পাদনা' : 'খরচ সম্পাদনা') : (inn ? 'নতুন কালেকশন' : 'নতুন খরচ'), values: t ? { ...t } : { date: defDate(), name: '', head: (f.heads || [])[0] || '', amt: inn && (f.heads || [])[0] && (f.rates || {})[(f.heads || [])[0]] || '', phone: '', qty: '', note: '' }, zeroOk: !!(t && !t.amt),
    fields: v => [{ k: 'name', label: inn ? 'দাতার নাম' : 'সামান', type: 'text', req: true }, { k: 'date', label: 'তারিখ', type: 'date', req: true }, { k: 'head', label: 'বাবদ', type: 'select', options: cellOpts(f.heads || [], v.head, '— নেই —') }, { k: 'amt', label: 'টাকা', type: 'money', req: true, ph: '০' }, ...(inn ? rateChips(f.rates, '') : []), inn ? { k: 'phone', label: 'ফোন নাম্বার (ঐচ্ছিক)', type: 'tel' } : { k: 'qty', label: 'পরিমাণ (ঐচ্ছিক, লিখে)', type: 'text', ph: 'যেমন: ১ কার্টুন' }, { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text' }, photoField(attFund(f.id), t?.id, t?.att)],
    onSave: async o => { const dp = (DB.ftx[f.id] || []).find(x => x.id !== t?.id && x.type === type && x.date === o.date && +x.amt === +o.amt), dk = [o.date, +o.amt, type].join('|'); if (dp && warned !== dk) { warned = dk; throw new Error(`⚠ এই ফান্ডে একই তারিখে একই টাকার (${tk(+o.amt)}) ${inn ? 'কালেকশন' : 'খরচ'} আগেই আছে: “${dp.name || '—'}”। ডুপ্লিকেট না হলে আবার “সংরক্ষণ করুন” চাপুন।`); } const d = { type, date: o.date, name: o.name, head: o.head, amt: o.amt, note: o.note, ts: t?.ts || Date.now() }; if (inn) d.phone = o.phone; else d.qty = o.qty; const tid = t ? t.id : newId(); const at = await attSave(attFund(f.id), tid, o.photo, t?.att); if (at) d.att = 1; await D.set(`funds/${f.id}/tx`, tid, d); toast(t ? 'বদলানো হয়েছে' : 'যোগ হয়েছে'); },
    onDelete: t ? async () => { await D.del(`funds/${f.id}/tx`, t.id); if (t.att) { try { await D.del(attFund(f.id), t.id); } catch (e) {} } toast('মুছে ফেলা হয়েছে'); } : null,
  });
}
function fpersonForm(f, p) {
  formSheet({ title: p ? 'পরিচিতি সম্পাদনা' : 'নতুন পরিচিতি', values: p ? { ...p } : { name: '', guardian: '', phone: '', address: '', group: '' },
    fields: v => [{ k: 'name', label: 'নাম', type: 'text', req: true }, { k: 'guardian', label: 'অভিভাবকের নাম', type: 'text' }, { k: 'phone', label: 'ফোন নাম্বার', type: 'tel' }, { k: 'address', label: 'ঠিকানা', type: 'text' }, { k: 'group', label: 'গ্রুপ', type: 'select', options: cellOpts(f.groups || [], v.group, '— নেই —') }],
    onSave: async o => { await D.set(`funds/${f.id}/people`, p ? p.id : newId(), { name: o.name, guardian: o.guardian, phone: o.phone, address: o.address, group: o.group, ts: p?.ts || Date.now() }); toast('সংরক্ষিত'); },
    onDelete: p ? async () => { await D.del(`funds/${f.id}/people`, p.id); } : null });
}
function addMember(f) {
  formSheet({ title: 'সদস্য যোগ করুন', values: { u: '', r: 'viewer' }, saveLabel: 'যোগ করুন', fields: () => [{ k: 'u', label: 'তার আইডি', type: 'text', req: true, hint: 'তাকে আগে অ্যাপে অ্যাকাউন্ট খুলতে হবে।' }, { k: 'r', label: 'অনুমতি', type: 'select', options: [{ v: 'viewer', l: 'দর্শক — শুধু দেখতে পারবে' }, { v: 'editor', l: 'সম্পাদক — যোগ ও বদল করতে পারবে' }] }],
    onSave: async o => { const key = o.u.toLowerCase(); const hit = await D.get('usernames', key); if (!hit) throw new Error('এই আইডিতে কোনো অ্যাকাউন্ট পাওয়া যায়নি'); const members = { ...(f.members || {}), [hit.uid]: { r: o.r, n: hit.name, u: key } }; await D.set('funds', f.id, { ...strip(f), members, memberIds: Object.keys(members) }); toast(hit.name + ' যোগ হয়েছে'); } });
}
function editCats() {
  const st = settings();
  formSheet({ title: 'খাত ও শুরুর ব্যালেন্স', values: { start: st.start || '', inc: st.inc.join('\n'), exp: st.exp.join('\n') }, zeroOk: true,
    fields: () => [{ k: 'start', label: 'প্রথম মাসের শুরুর ব্যালেন্স (টাকা)', type: 'money' }, { k: 'inc', label: 'আয়ের ধরন (প্রতি লাইনে একটি)', type: 'textarea', rows: 3 }, { k: 'exp', label: 'ব্যয়ের খাত (প্রতি লাইনে একটি)', type: 'textarea', rows: 7 }],
    onSave: async o => { await D.set(`users/${S.target}/meta`, 'settings', { start: o.start || 0, inc: lines(o.inc), exp: lines(o.exp) }); toast('সংরক্ষিত'); } });
}
function changePw() {
  formSheet({ title: 'পাসওয়ার্ড বদলান', values: {}, saveLabel: 'বদলান', fields: () => [{ k: 'o', label: 'বর্তমান পাসওয়ার্ড', type: 'password', req: true }, { k: 'n', label: 'নতুন পাসওয়ার্ড (৬+ অক্ষর)', type: 'password', req: true }],
    onSave: async o => { if (o.n.length < 6) throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন'); await D.changePassword(o.o, o.n); toast('পাসওয়ার্ড বদলেছে'); } });
}
function changeEm() {
  formSheet({ title: 'ইমেইল দিয়ে লগইন', values: {}, saveLabel: 'যাচাই লিংক পাঠান', fields: () => [{ k: 'e', label: 'আপনার আসল ইমেইল', type: 'text', req: true, ph: 'name@example.com' }, { k: 'p', label: 'বর্তমান পাসওয়ার্ড', type: 'password', req: true }],
    onSave: async o => { const em = (o.e || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) throw new Error('সঠিক ইমেইল লিখুন'); await D.changeEmail(o.p, em); toast(cloud ? 'ইমেইলে যাচাই লিংক গেছে — লিংকে চাপ দিলে লগইন ইমেইল বদলাবে' : 'লগইন ইমেইল বদলেছে'); } });
}
function forgot() {
  formSheet({ title: 'পাসওয়ার্ড রিসেট', values: {}, saveLabel: 'রিসেট লিংক পাঠান', fields: () => [{ k: 'e', label: 'আপনার ইমেইল', type: 'text', req: true, hint: 'শুধু ইমেইল দিয়ে খোলা অ্যাকাউন্টে লিংক যাবে। সাধারণ আইডির পাসওয়ার্ড হারালে সুপার এডমিনকে জানান।' }],
    onSave: async o => { await D.resetEmail(o.e.toLowerCase()); toast('ইমেইলে লিংক পাঠানো হয়েছে'); } });
}
function quoteForm(q) {
  if (!isSuper()) return;
  formSheet({ title: q ? 'বাণী সম্পাদনা' : 'নতুন বাণী', values: q ? { lang: q.lang || 'ar', text: q.text || '', bn: q.bn || '', source: q.source || '', topic: q.topic || '', date: q.date || '' } : { lang: 'ar' }, saveLabel: 'সংরক্ষণ করুন',
    fields: () => [{ k: 'lang', label: 'ভাষা', type: 'select', options: [{ v: 'ar', l: 'আরবি' }, { v: 'en', l: 'ইংরেজি' }, { v: 'fa', l: 'ফারসি' }, { v: 'ur', l: 'উর্দু' }] }, { k: 'text', label: 'মূল লেখা', type: 'textarea', rows: 3, req: true }, { k: 'bn', label: 'বাংলা অনুবাদ', type: 'textarea', rows: 3, req: true }, { k: 'source', label: 'সূত্র (যেমন: সূরা বাকারা ২:১৫৩)', type: 'text', req: true }, { k: 'topic', label: 'বিষয়', type: 'text' }, { k: 'date', label: 'কোন তারিখে দেখাবে (ঐচ্ছিক, YYYY-MM-DD)', type: 'text', ph: '২০২৬-১২-২৫' }],
    onSave: async o => { const dt = String(o.date || '').trim().replace(/[০-৯]/g, c => '০১২৩৪৫৬৭৮৯'.indexOf(c)); if (dt && !/^\d{4}-\d{2}-\d{2}$/.test(dt)) throw new Error('তারিখ YYYY-MM-DD আকারে দিন'); await D.set('quotes', q ? q.id : newId(), { lang: o.lang, text: o.text.trim(), bn: o.bn.trim(), source: o.source.trim(), topic: (o.topic || '').trim(), date: dt }); toast('বাণী সংরক্ষণ হয়েছে'); cv.resync(); },
    onDelete: q ? async () => { await D.del('quotes', q.id); toast('বাণী মুছে ফেলা হয়েছে'); cv.resync(); } : null });
}
function newUser() {
  formSheet({ title: 'নতুন ব্যবহারকারী', values: { role: 'user' }, saveLabel: 'তৈরি করুন', fields: () => [{ k: 'n', label: 'নাম', type: 'text', req: true }, { k: 'u', label: 'আইডি (ইংরেজি অক্ষর/সংখ্যা)', type: 'text', req: true }, { k: 'p', label: 'পাসওয়ার্ড (৬+ অক্ষর)', type: 'password', req: true }, { k: 'role', label: 'ভূমিকা', type: 'select', options: [{ v: 'user', l: 'সাধারণ ব্যবহারকারী' }, { v: 'super', l: 'সুপার এডমিন' }] }],
    onSave: async o => { const id = o.u.toLowerCase(); if (!validId(id)) throw new Error('আইডিতে শুধু ইংরেজি ছোট অক্ষর, সংখ্যা, . _ - (৩+) অথবা ইমেইল দিন'); if (o.p.length < 6) throw new Error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন'); await D.createUser(id, o.p, o.n, o.role); toast(o.n + '-এর অ্যাকাউন্ট তৈরি হয়েছে'); } });
}

// ---------- ডেটা আমদানি/ব্যাকআপ ----------
async function importSeed(uid, auto) {
  const me = S.me || {}; const P = SEED.personal, F = SEED.fund, ops = [];
  P.tx.forEach(t => { const { id, ...d } = t; ops.push({ op: 'set', path: `users/${uid}/tx`, id, data: { ...d, ts: Date.parse(d.date) || 0 } }); });
  ops.push({ op: 'set', path: `users/${uid}/meta`, id: 'settings', data: { start: P.start, inc: P.inc, exp: P.exp } });
  const ex = await D.get('funds', F.id).catch(() => null);
  const members = ex?.members || { [uid]: { r: 'editor', n: me.name, u: me.username } }; if (!members[uid]) members[uid] = { r: 'editor', n: me.name, u: me.username };
  ops.push({ op: 'set', path: 'funds', id: F.id, data: { name: F.name, icon: F.icon, heads: F.heads, groups: F.groups, createdBy: ex?.createdBy || uid, createdAt: ex?.createdAt || Date.now(), members, memberIds: Object.keys(members) } });
  F.tx.forEach(t => { const { id, ...d } = t; ops.push({ op: 'set', path: `funds/${F.id}/tx`, id, data: { ...d, ts: Date.parse(d.date) || 0 } }); });
  F.people.forEach((p, i) => { const { id, ...d } = p; ops.push({ op: 'set', path: `funds/${F.id}/people`, id, data: { ...d, ts: i } }); });
  await D.batch(ops); toast('শিটের তথ্য যোগ হয়েছে');
}
async function buildBackup() {
  const tx = await D.list(txPath()); const notes = await D.list(`users/${S.target}/notes`); const plan = await D.list(`users/${S.target}/plan`); const people = await D.list(`users/${S.target}/people`), ln = await D.list(`users/${S.target}/ln`), acc = await D.list(`users/${S.target}/acc`), xf = await D.list(`users/${S.target}/xf`); const st = await D.get(`users/${S.target}/meta`, 'settings'); const funds = [];
  for (const f of DB.funds) funds.push({ fund: f, tx: await D.list(`funds/${f.id}/tx`), people: await D.list(`funds/${f.id}/people`) });
  const photos = []; const addPh = async (tag, path) => { try { (await D.list(path)).forEach(r => r.img && photos.push({ w: tag, id: r.id, img: r.img, ts: r.ts || 0 })); } catch (e) {} };
  await addPh('p', attPersonal()); for (const f of DB.funds) await addPh('f:' + f.id, attFund(f.id)); for (const k of fm.KS) await addPh('m:' + k, `users/${S.target}/fm_${k}_att`);
  return { app: 'amar-hishab', v: 3, ts: Date.now(), photos, user: { name: S.me.name, username: S.me.username }, personal: { settings: st && strip(st), tx, notes, plan, people, ln, acc, xf, prefs: { ...P } }, ...(await (async () => { const fx = await fm.exportAll(); const o = { fundTransfers: fx.ftx }; fm.KS.forEach(k => { o[k] = fx[k]; }); return o; })()), funds };
}
async function restore(b) {
  if (!b || b.app !== 'amar-hishab') throw new Error('এটি আমার হিসাবের ব্যাকআপ ফাইল নয়');
  const ops = []; (b.personal?.tx || []).forEach(t => ops.push({ op: 'set', path: txPath(), id: t.id, data: strip(t) }));
  (b.personal?.notes || []).forEach(t => ops.push({ op: 'set', path: `users/${S.target}/notes`, id: t.id, data: strip(t) }));
  (b.personal?.plan || []).forEach(t => ops.push({ op: 'set', path: `users/${S.target}/plan`, id: t.id, data: strip(t) }));
  (b.personal?.people || []).forEach(t => ops.push({ op: 'set', path: `users/${S.target}/people`, id: t.id, data: strip(t) }));
  (b.personal?.acc || []).forEach(t => ops.push({ op: 'set', path: `users/${S.target}/acc`, id: t.id, data: strip(t) }));
  (b.personal?.xf || []).forEach(t => ops.push({ op: 'set', path: `users/${S.target}/xf`, id: t.id, data: strip(t) }));
  (b.personal?.ln || []).forEach(t => ops.push({ op: 'set', path: `users/${S.target}/ln`, id: t.id, data: strip(t) }));
  fm.restoreOps({ ...b, ftx: b.fundTransfers }).forEach(o => ops.push(o));
  if (b.personal?.prefs) { ops.push({ op: 'set', path: `users/${S.target}/meta`, id: 'prefs', data: normalize(b.personal.prefs) }); }
  if (b.personal?.settings) ops.push({ op: 'set', path: `users/${S.target}/meta`, id: 'settings', data: b.personal.settings });
  for (const x of b.funds || []) { const f = strip(x.fund); const members = { ...(f.members || {}) }; if (!members[S.me.uid]) members[S.me.uid] = { r: 'editor', n: S.me.name, u: S.me.username }; ops.push({ op: 'set', path: 'funds', id: x.fund.id, data: { ...f, members, memberIds: Object.keys(members), createdBy: f.createdBy || S.me.uid } }); (x.tx || []).forEach(t => ops.push({ op: 'set', path: `funds/${x.fund.id}/tx`, id: t.id, data: strip(t) })); (x.people || []).forEach(t => ops.push({ op: 'set', path: `funds/${x.fund.id}/people`, id: t.id, data: strip(t) })); }
  await D.batch(ops); let np = 0;
  for (const x of b.photos || []) { try { const p = x.w === 'p' ? attPersonal() : x.w.startsWith('f:') ? attFund(x.w.slice(2)) : `users/${S.target}/fm_${x.w.slice(2)}_att`; await D.set(p, x.id, { img: x.img, ts: x.ts || Date.now() }); np++; } catch (e) {} }
  toast(`ফেরানো হয়েছে — ${toBn(ops.length)}টি রেকর্ড${np ? ' ও ' + toBn(np) + 'টি ছবি' : ''}`);
}
async function saveFile(name, text, mime, share) {
  const C = window.Capacitor;
  if (C?.isNativePlatform?.() && C.Plugins?.Filesystem && C.Plugins?.Share) { try { const r = await C.Plugins.Filesystem.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' }); await C.Plugins.Share.share({ title: name, url: r.uri, dialogTitle: 'ফাইলটি কোথায় রাখবেন?' }); return true; } catch (e) { if (/cancel/i.test(e.message || '')) return true; } }
  if (download(name, text, mime, share)) return true;
  toast('ফাইল সংরক্ষণ করা যায়নি'); return false;
}
const csvOf = rows => '﻿' + rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
const TYL = { income: 'আয়', expense: 'ব্যয়', loan: 'ঋণ পরিশোধ', saving: 'সঞ্চয়', ln: 'ঋণ/ধার', transfer: 'ট্রান্সফার' };
function txRows() {
  return [['তারিখ', 'ধরন', 'শিরোনাম', 'খাত/ব্যক্তি', 'অ্যাকাউন্ট', 'টাকা', 'নোট'], ...allItems().sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts).map(i => [i.date, TYL[i.type] || i.type, i.title, i.cat || i.person || '', i.accs.map(accName).join(' → '), (i.sign < 0 ? -1 : 1) * i.amt, i.note || ''])];
}
function saveBin(name, mime, u8, share) {
  let bin = ''; for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); const b64 = btoa(bin);
  try { if (window.Android && window.Android.deliver && window.Android.deliver(name, mime, b64, share ? 1 : 0)) return true; } catch (e) {}
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u8], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return true;
}
function exportXlsx() {
  const months = [...new Set([...DB.tx.map(t => t.date.slice(0, 7)), ...DB.ln.map(x => x.date.slice(0, 7))])].sort();
  const sheets = [['লেনদেন', txRows()], ['অ্যাকাউন্ট', [['অ্যাকাউন্ট', 'শুরুর ব্যালেন্স', 'বর্তমান ব্যালেন্স'], ...accAll().map(a => [a.name, +a.open || 0, accBal(a)])]],
    ['ঋণ ও ধার', [['ব্যক্তি', 'ফোন', 'মোট দিয়েছি', 'মোট নিয়েছি', 'ফেরত পেয়েছি', 'ফেরত দিয়েছি', 'বাকি (+পাব / −দেব)'], ...DB.people.map(p => { const s = pStats(p); return [p.name, p.phone || '', s.lend, s.borrow, s.rin, s.rout, s.net]; })]],
    ['মাসওয়ারি', [['মাস', 'আয়', 'ব্যয়', 'নিট'], ...months.map(m => { const q = sums(m); return [m, q.income, q.expense, q.income - q.expense]; })]]];
  saveBin(`amar-hishab-${todayStr()}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xlsx(sheets)); toast('Excel ফাইল তৈরি হয়েছে');
}
async function wipeEverything() {
  const t = S.target, ops = [], paths = [txPath(), `users/${t}/tx`, `users/${t}/people`, `users/${t}/ln`, `users/${t}/acc`, `users/${t}/xf`, `users/${t}/ftx`, `users/${t}/backups`];
  fm.KS.forEach(k => ['tx', 'acc', 'ppl', 'cfg'].forEach(c => paths.push(`users/${t}/fm_${k}_${c}`)));
  for (const pa of [...new Set(paths)]) { try { for (const x of await D.list(pa)) ops.push({ op: 'del', path: pa, id: x.id }); } catch (e) {} }
  try { for (const f of await D.list('funds')) { for (const sub of ['tx', 'people']) { try { for (const x of await D.list(`funds/${f.id}/${sub}`)) ops.push({ op: 'del', path: `funds/${f.id}/${sub}`, id: x.id }); } catch (e) {} } ops.push({ op: 'del', path: 'funds', id: f.id }); } } catch (e) {}
  ops.push({ op: 'del', path: `users/${t}/meta`, id: 'settings' });
  for (let k = 0; k < ops.length; k += 400) await D.batch(ops.slice(k, k + 400));
  try { ['ah_lastacc', 'ah_premig_backup'].forEach(k => localStorage.removeItem(k)); if (window.caches) for (const k of await caches.keys()) await caches.delete(k); if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
  S.recOpen = false; S.month = todayStr().slice(0, 7); S.q = ''; S.bcat = S.bacc = ''; S.bt = 'all';
  return ops.length;
}
async function zeroAll() {
  if (!await confirmSheet('সব আয়-ব্যয়, ঋণ, অ্যাকাউন্ট, মসজিদ ও মাদ্রাসা ফান্ডের তথ্য মুছে সব ৳০ করা হবে। আগে ব্যাকআপ ফাইল তৈরি হবে।', 'এগিয়ে যান', true)) return;
  if (!await confirmSheet('সত্যিই সব হিসাব শূন্য করবেন? এটি ফেরানো যাবে না (শুধু ব্যাকআপ ফাইল থেকে)।', 'হ্যাঁ, শূন্য করুন', true)) return;
  try {
    const b = await buildBackup(); if (!await saveFile(`amar-hishab-before-reset-${todayStr()}.json`, JSON.stringify(b), 'application/json')) return;
    await wipeEverything(); toast('সব হিসাব শূন্য হয়েছে'); go('#/home');
  } catch (e) { toast(e.message || 'শূন্য করা যায়নি'); }
}
const gdAutoDays = () => { try { const v = localStorage.getItem('ah_gdauto'); return v === null ? 7 : +v; } catch (e) { return 7; } };
let gdBusy = false;
async function gdAutoRun() {
  try {
    const d = gdAutoDays(); if (!d || !gdOn() || gdBusy || !S.me || (DB.tx.length + allFunds().length) < 1) return;
    const last = gdInfo().last || 0; if (Date.now() - last < d * 864e5) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    gdBusy = true; const b = await buildBackup(); await gdUpload(`amar-hishab-backup-${todayStr()}-auto.json`, JSON.stringify(b));
    try { localStorage.setItem('ah_lastfile', String(Date.now())); } catch (e) {} toast('Drive-এ স্বয়ংক্রিয় ব্যাকআপ হয়েছে ✓');
  } catch (e) { if (gdExpired()) { try { paint(); } catch (x) {} } } finally { gdBusy = false; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(gdAutoRun, 4000); });
setTimeout(gdAutoRun, 9000);
async function doBackupDrive() {
  try { toast('Drive-এ আপলোড হচ্ছে…', 6000); const b = await buildBackup(); await gdUpload(`amar-hishab-backup-${todayStr()}-${Date.now().toString(36).slice(-4)}.json`, JSON.stringify(b)); try { localStorage.setItem('ah_lastfile', String(Date.now())); } catch (e) {} toast('Google Drive-এ ব্যাকআপ আপলোড হয়েছে ✓'); }
  catch (e) { toast('Drive ব্যর্থ: ' + (e.message || e), 5000); }
}
async function doBackupFile(share) { try { const b = await buildBackup(); if (await saveFile(`amar-hishab-backup-${todayStr()}.json`, JSON.stringify(b), 'application/json', share)) { try { localStorage.setItem('ah_lastfile', String(Date.now())); } catch (e) {} toast(share ? 'ব্যাকআপ তৈরি — এবার Drive বেছে নিন' : 'ব্যাকআপ ফাইল তৈরি হয়েছে'); } } catch (e) { toast(e.message); } }
function syncBox() {
  const i = D.syncInfo ? D.syncInfo() : null; if (!i) return '';
  const tm = t => t ? new Date(t).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' }) : 'এখনও হয়নি';
  const st = i.authLost ? ['warn', 'লগইন সেশন নবায়ন দরকার'] : i.busy ? ['', 'সিঙ্ক চলছে…'] : i.err ? ['warn', i.err] : i.pending ? ['', toBn(i.pending) + 'টি এন্ট্রি সিঙ্কের অপেক্ষায় (ফোনে নিরাপদ)'] : ['ok', 'সব তথ্য ক্লাউডে জমা আছে ✓'];
  return `<div class="syn" id="syncbox"><p class="sub"><b>অফলাইন-ফার্স্ট:</b> অ্যাপ সবসময় ফোনের তথ্য থেকে চলে। Firebase শুধু নিরাপদ ক্লাউড ব্যাকআপ। প্রতি রাত ১২টায় (অ্যাপ খোলা থাকলে, নইলে পরের বার খোলার সময়) পূর্ণ ব্যাকআপ ও যাচাই হয়।</p>
  <div class="srow"><b>অবস্থা</b><span class="chip ${st[0] === 'ok' ? 'gold' : ''}">${esc(st[1])}</span></div>
  <div class="srow"><b>সর্বশেষ সফল সিঙ্ক</b><span>${tm(i.lastOk)}</span></div>
  <div class="srow"><b>সর্বশেষ রাতের ব্যাকআপ</b><span>${tm(i.lastBackup)}</span></div>
  <div class="srow"><b>অপেক্ষমাণ (Pending)</b><span id="syp">${toBn(i.pending)}</span></div>
  <div class="srow"><b>আজ Firebase Read / Write</b><span id="syrw">${toBn(i.r)} / ${toBn(i.w)}</span></div>
  <button class="btn pri" data-act="syncnow" ${i.busy ? 'disabled' : ''}>এখনই সিঙ্ক ও ব্যাকআপ করুন</button><button class="btn ghost" data-act="cloudrestore" ${i.busy ? 'disabled' : ''}>ক্লাউড থেকে তথ্য ফেরান</button></div>`;
}
async function doSnap() { try { const b = await buildBackup(); const json = JSON.stringify(b); if (json.length > 900000) throw new Error('ডেটা বড় হয়ে গেছে — ফাইলে ব্যাকআপ নিন'); await D.add(`users/${S.me.uid}/backups`, { ts: Date.now(), json, size: json.length, label: new Date().toLocaleString('bn-BD') }); toast('অনলাইন ব্যাকআপ নেওয়া হয়েছে'); } catch (e) { toast(e.message); } }
async function showSnaps() {
  const l = (await D.list(`users/${S.me.uid}/backups`)).sort((a, b) => b.ts - a.ts);
  if (!l.length) return toast('এখনও কোনো অনলাইন ব্যাকআপ নেই');
  menuSheet('অনলাইন ব্যাকআপ', l.slice(0, 12).map(s => ({ l: `${new Date(s.ts).toLocaleString('bn-BD')} · ${toBn(Math.round(s.size / 1024))} KB`, f: () => menuSheet('এই ব্যাকআপ দিয়ে কী করবেন?', [{ l: 'এখনকার তথ্যের জায়গায় ফেরান', f: async () => { if (await confirmSheet('এই ব্যাকআপের সব এন্ট্রি ফিরে আসবে। নতুন এন্ট্রি থাকলে তা থেকে যাবে।', 'ফেরান')) try { await restore(JSON.parse(s.json)); } catch (e) { toast(e.message); } } }, { l: 'এই ব্যাকআপ মুছুন', f: async () => { await D.del(`users/${S.me.uid}/backups`, s.id); toast('মুছে ফেলা হয়েছে'); } }]) })));
}

// ---------- ক্লিক ও ইনপুট ----------
function fab() {
  const r = route();
  if (r.name === 'fund') { const f = DB.funds.find(x => x.id === r.a); if (!f) return; if (r.b === 'in' || r.b === 'out') return ftxForm(f, r.b); if (r.b === 'people') return fpersonForm(f); return menuSheet('কী যোগ করবেন?', [{ l: 'কালেকশন', f: () => ftxForm(f, 'in') }, { l: 'খরচ', f: () => ftxForm(f, 'out') }, { l: 'পরিচিতি', f: () => fpersonForm(f) }]); }
  if (r.name === 'funds') return newFund();
  txForm(null, r.name === 'book' ? S.book : 'expense');
}
const fundOf = id => DB.funds.find(f => f.id === id);
document.addEventListener('click', e => { if (e.target.closest('button,.bn2,.ab,.qa,.chips button,[data-act]')) buzz(8); }, true);
document.addEventListener('focusin', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) document.body.classList.add('kb'); });
document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) document.body.classList.remove('kb'); }, 120));
$app.addEventListener('click', async e => {
  if (S.lp) { S.lp = 0; if (e.target.closest('[data-lp]')) return; }
  const dl = e.target.closest('.drawer a.dm'); if (dl) { e.preventDefault(); return closeDr(dl.getAttribute('href')); }
  const el = e.target.closest('[data-act]'); if (!el) return; const a = el.dataset.act, d = el.dataset;
  if (el.closest('.drawer') && a !== 'menu' && el.tagName !== 'A') closeDr();
  try {
    if (a === 'intr-owner') return relock();
    if (S.intr) return;
    if (cv.isAct(a)) return await cv.onAct(a, d);
    if (a.startsWith('fm-')) return await fm.onAct(a, d);
    if (a.startsWith('nt-')) return await nt.onAct(a, d);
    if (a.startsWith('pl-') || a.startsWith('rc-')) return await pl.onAct(a, d);
    if (a === 'ins-open') return insOpen();
    switch (a) {
      case 'fab': return fab();
      case 'qa': { buzz(); { const cx = ctxOf(route()); if (cx.type === 'fund') { if (cx.kind === 'fm') { const rt = route(); if (rt.b === 'person' && rt.c) return fm.txFormFor(cx.id, 'in', { ctx: 1, type: 'in', who: rt.c, date: todayStr(), amt: '', cat: '', note: '', for: '', acc: fm.accVisFirst(cx.id) }); return fm.txFormFor(cx.id, 'in'); } const ff = DB.funds.find(x => x.id === cx.id); if (ff) return ftxForm(ff, 'in'); } } const sv = (d, w = 2.4) => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; const it = [['inc', sv('<path d="M12 5v14M5 12h14"/>', 3), 'আয়', () => txForm(null, 'income')], ['exp', sv('<path d="M5 12h14"/>', 3), 'ব্যয়', () => txForm(null, 'expense')], ['l1', '📤', 'ধার দিলাম', 'অন্যকে টাকা দিয়েছি', () => qLoan('lend')], ['l2', '📥', 'ধার নিলাম', 'অন্যের থেকে নিয়েছি', () => qLoan('borrow')], ['l3', '🔁', 'ট্রান্সফার', 'অ্যাকাউন্ট থেকে অ্যাকাউন্টে', () => xfForm()], ['l4', '✨', 'স্মার্ট এন্ট্রি', 'লিখে বা বলে এন্ট্রি দিন', () => { go('#/smart'); setTimeout(() => { const q = document.getElementById('sm_txt'); q && q.focus(); }, 350); }]]; const row = (x, i) => `<button class="qr ${x[0]}" data-i="${i}"><span class="qe">${x[1]}</span><span class="qt"><b>${x[2]}</b><small>${x[3]}</small></span><span class="qc">›</span></button>`; return openSheet(`<div class="qhd"><h3>নতুন এন্ট্রি</h3></div><div class="qtop"><button class="qp inc" data-i="0">${it[0][1]}<b>আয়</b></button><button class="qp exp" data-i="1">${it[1][1]}<b>ব্যয়</b></button></div><div class="qlist">${[2, 3, 4, 5].map(i => row(it[i], i)).join('')}</div>`, sh => sh.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { closeSheet(); it[b.dataset.i][b.dataset.i < 2 ? 3 : 4](); })); }
      case 'menu': return toggleDrawer();
      case 'rec': S.recOpen = !S.recOpen; return paint();
      case 'pf': { P[d.k] = d.k === 'fs' ? +d.v : d.v; return savePrefs(); }
      case 'pf-accent': P.accent = d.v; return savePrefs();
      case 'sm-go': case 'sm-mic': case 'sm-tg': case 'sm-per': case 'sm-ref': case 'sm-why': case 'sm-fh': case 'sm-pt': case 'sm-wi': case 'sm-ex': case 'sm-q': return sm.onAct(a, d, el, e);
      case 'mend-toggle': P.mend = P.mend === false; MEK = ''; savePrefs(); armMonthEnd(); toast(P.mend ? 'মাস শেষের নোটিফিকেশন চালু' : 'মাস শেষের নোটিফিকেশন বন্ধ'); return paint();
      case 'msum-now': return showMonthSum(todayStr().slice(0, 7));
      case 'pf-clear': P[d.k] = ''; return savePrefs();
      case 'pf-logo': return document.getElementById('pf_logo').click();
      case 'pf-logo-clear': P.logo = ''; return savePrefs();
      case 'dash-up': case 'dash-dn': { const i = +d.i, j = a === 'dash-up' ? i - 1 : i + 1; if (P.dash[j]) { [P.dash[i], P.dash[j]] = [P.dash[j], P.dash[i]]; } return savePrefs(); }
      case 'ins-tg': P.insOn = P.insOn === false; return savePrefs();
      case 'dash-tg': P.dash[+d.i].on = !P.dash[+d.i].on; return savePrefs();
      case 'rt': S.rt = d.v; return paint();
      case 'yr': S.ry = String(+(S.ry || S.month.slice(0, 4)) + +d.d); return paint();
      case 'rall': S.rall = !S.rall; return paint();
      case 'calday': S.brng = 'custom'; S.bfrom = S.bto = d.d; S.bt = 'all'; S.q = ''; return go('#/book/all');
      case 'csv-xlsx': return exportXlsx();
      case 'f-pstmt': { const f = fundOf(d.f), p = f && (DB.fpeople[f.id] || []).find(x => x.id === d.id); return p && stmtFund(f, p); }
      case 'f-rcpt': { const f = fundOf(d.f), t = f && (DB.ftx[f.id] || []).find(x => x.id === d.id); return t && rcptFund(f, t); }
      case 'att-view': { toast('ছবি লোড হচ্ছে…', 1200); try { const r = await D.get(d.p, d.id); if (r && r.img) return viewPhoto(r.img); toast('ছবি পাওয়া যায়নি'); } catch (e) { toast('ছবি লোড হয়নি'); } return; }
      case 'audit': return auditAll();
      case 'f-unpaid': { const f = DB.funds.find(x => x.id === d.f); return f && unpaidList(f); }
      case 'frp': { const src = fundSrc(d.f); if (!src) return; const X = d.x === '1', gen = X ? rp.xlsxReport : rp.pdfReport, t = todayStr();
        if (d.m === 'month') { const m = S.month; return gen({ src, type: 'month', from: m + '-01', to: m + '-' + String(new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate()).padStart(2, '0') }); }
        if (d.m === 'range') return formSheet({ title: (X ? 'Excel' : 'PDF') + ' রিপোর্ট — ' + src.name, values: { from: t.slice(0, 8) + '01', to: t }, saveLabel: X ? 'Excel বানান' : 'PDF বানান', fields: () => [{ k: 'from', label: 'শুরুর তারিখ', type: 'date', req: true }, { k: 'to', label: 'শেষ তারিখ', type: 'date', req: true }], onSave: async o => { closeSheet(); gen({ src, type: 'range', from: o.from, to: o.to }); } });
        const cy = +t.slice(0, 4), ys = new Set([cy]); src.tx.forEach(x => ys.add(+x.date.slice(0, 4))); const yl = [...ys].filter(n => n > 2000 && n <= cy).sort((a, b) => b - a).slice(0, 4);
        return formSheet({ title: 'বাৎসরিক ' + (X ? 'Excel' : 'PDF') + ' — ' + src.name, values: { y: String(cy), det: '' }, saveLabel: X ? 'Excel বানান' : 'PDF বানান', fields: () => [{ k: 'y', label: 'সাল', type: 'seg', options: yl.map(n => ({ v: String(n), l: toBn(n) })) }].concat(X ? [] : [{ k: 'det', label: 'লেনদেনের বিস্তারিত', type: 'seg', options: [{ v: '', l: 'শুধু সারাংশ' }, { v: '1', l: 'বিস্তারিত লেনদেনসহ' }] }]), onSave: async o => { closeSheet(); gen({ src, type: 'year', from: o.y + '-01-01', to: o.y + '-12-31', detail: o.det === '1' }); } }); }
      case 'rp-xlsx': return rp.monthXlsx();
      case 'rp-pdf': return rp.monthPdf();
      case 'rp-range': case 'rp-xrange': { const X = a === 'rp-xrange', t = todayStr(); return formSheet({ title: X ? 'তারিখ বেছে Excel রিপোর্ট' : 'তারিখ বেছে PDF রিপোর্ট', values: { from: t.slice(0, 8) + '01', to: t }, saveLabel: X ? 'Excel বানান' : 'PDF বানান', fields: () => [{ k: 'from', label: 'শুরুর তারিখ', type: 'date', req: true }, { k: 'to', label: 'শেষ তারিখ', type: 'date', req: true }], onSave: async o => { closeSheet(); (X ? rp.xlsxReport : rp.pdfReport)({ type: 'range', from: o.from, to: o.to }); } }); }
      case 'rp-year': case 'rp-xyear': { const X = a === 'rp-xyear', cy = +todayStr().slice(0, 4), ys = new Set([cy]); (DB.tx || []).forEach(x => { if (x.date) ys.add(+x.date.slice(0, 4)); }); const yl = [...ys].filter(n => n > 2000 && n <= cy).sort((a, b) => b - a).slice(0, 4); return formSheet({ title: X ? 'বাৎসরিক Excel রিপোর্ট' : 'বাৎসরিক PDF রিপোর্ট', values: { y: String(cy), det: '' }, saveLabel: X ? 'Excel বানান' : 'PDF বানান', fields: () => [{ k: 'y', label: 'সাল', type: 'seg', options: yl.map(n => ({ v: String(n), l: toBn(n) })) }].concat(X ? [] : [{ k: 'det', label: 'লেনদেনের বিস্তারিত', type: 'seg', options: [{ v: '', l: 'শুধু সারাংশ' }, { v: '1', l: 'বিস্তারিত লেনদেনসহ' }] }]), onSave: async o => { closeSheet(); (X ? rp.xlsxReport : rp.pdfReport)({ type: 'year', from: o.y + '-01-01', to: o.y + '-12-31', detail: o.det === '1' }); } }); }
      case 'ft-edit': return fm.ftForm(fm.FM.ftx.find(x => x.id === d.id));
      case 'bt': S.bt = d.v; return paint();
      case 'xf-edit': return xfForm(DB.xf.find(x => x.id === d.id));
      case 'acc-edit': return accForm(accAll().find(a => a.id === d.id));
      case 'acc-new': return accForm();
      case 'xf-new': return xfForm();
      case 'htab': S.htab = d.v; return paint();
      case 'catgo': S.pendQ = d.c; return go(d.t === 'income' ? '#/book/income' : '#/book/expense');
      case 'theme-toggle': { const n = isDark() ? 'light' : 'dark'; try { localStorage.setItem('ah_theme', n); } catch (x) {} document.documentElement.classList.add('tchg'); applyTheme(n); paint(); setTimeout(() => document.documentElement.classList.remove('tchg'), 450); requestAnimationFrame(() => document.querySelector('.thm')?.classList.add('spin')); return; }
      case 'theme-cycle': { const ks = THEMES.map(x => x[0]); const n = ks[(ks.indexOf(curTheme()) + 1) % ks.length]; try { localStorage.setItem('ah_theme', n); } catch (x) {} applyTheme(n); return paint(); }
      case 'quick': { const f = fundOf(route().a); switch (d.k) { case 'tx-income': return txForm(null, 'income'); case 'tx-expense': return txForm(null, 'expense'); case 'new-fund': return newFund(); case 'f-in': return ftxForm(f, 'in'); case 'f-out': return ftxForm(f, 'out'); case 'f-person': return fpersonForm(f); case 'acc-new': return accForm(); case 'xf-new': return xfForm(); case 'ln-person': return personForm(); case 'cat-income': return catForm(null, 'income'); case 'cat-expense': return catForm(null, 'expense'); default: if (d.k.startsWith('fmin:') || d.k.startsWith('fmout:')) return fm.onAct('fm-new', { k: d.k.split(':')[1], t: d.k.startsWith('fmin:') ? 'in' : 'out' }); if (d.k.startsWith('fmpn:')) return fm.onAct('fm-pnew', { k: d.k.split(':')[1] }); if (d.k.startsWith('fmft:')) return fm.onAct('fm-ft', {}); if (d.k.startsWith('ln-')) { const p = DB.people.find(x => x.id === route().a); return p && lnForm(p, null, d.k.slice(3)); } } return; }
      case 'month': S.month = shiftMonth(S.month, +d.d); return paint();
      case 'add-tx': return txForm(null, d.t);
      case 'edit-tx': return txForm(DB.tx.find(t => t.id === d.id));
      case 'new-fund': return newFund();
      case 'debt-bd': return debtSheet();
      case 'open-fund': { const f = allFunds().find(x => x.id === d.f); if (!S.lp && f) location.hash = f.href; return; }
      case 'fund-menu': return fundMenu(d.f);
      case 'fund-unhide': { P.hidF = (P.hidF || []).filter(x => x !== d.f); toast('হোম তালিকায় ফিরিয়ে আনা হয়েছে'); return savePrefs(); }
      case 'debt-close': return closeSheet();
      case 'fund-debt': { const f = allFunds().find(x => x.id === d.f); if (!f) return; if (!(P.debtF || []).includes(f.id)) { P.debtF = [...(P.debtF || []), f.id]; toast('আমার দেনায় অন্তর্ভুক্ত হয়েছে'); return savePrefs(); } return debtToggle(f); }
      case 'fund-debt-all': { if (d.v === '1') { P.debtF = allFunds().map(f => f.id); toast('সব ফান্ড অন্তর্ভুক্ত হয়েছে'); } else { if (!(P.debtF || []).length) return; if (!(await confirmSheet('সব ফান্ড “আমার দেনা” থেকে বাদ দেবেন? ফান্ডের মূল হিসাব অক্ষত থাকবে।', 'সব বাদ দিন'))) return; P.debtF = []; toast('সব ফান্ড দেনার হিসাব থেকে বাদ হয়েছে'); } return savePrefs(); }
      case 'fund-rates': return ratesForm(fundOf(d.f));
      case 'edit-fund': return editFund(fundOf(d.f));
      case 'del-fund': { const f = fundOf(d.f); if (await confirmSheet(`"${f.name}" ফান্ড ও এর সব লেনদেন চিরতরে মুছে যাবে।`, 'মুছে ফেলুন', true)) { await D.delTree('funds', f.id); go('#/funds'); toast('ফান্ড মুছে ফেলা হয়েছে'); } return; }
      case 'edit-ftx': { const f = fundOf(d.f); return ftxForm(f, route().b, (DB.ftx[f.id] || []).find(t => t.id === d.id)); }
      case 'edit-person': { const f = fundOf(d.f); return fpersonForm(f, (DB.fpeople[f.id] || []).find(t => t.id === d.id)); }
      case 'pgroup': S.pgroup = d.g; return paint();
      case 'add-member': return addMember(fundOf(d.f));
      case 'rm-member': { const f = fundOf(d.f); if (!await confirmSheet('এই সদস্যকে সরাবেন?', 'সরান', true)) return; const members = { ...f.members }; delete members[d.id]; return D.set('funds', f.id, { ...strip(f), members, memberIds: Object.keys(members) }); }
      case 'csv-fund': { const f = fundOf(d.f); return saveFile(`${f.name}.csv`, csvOf([['তারিখ', 'ধরন', 'নাম/সামান', 'বাবদ', 'টাকা', 'পরিমাণ', 'ফোন', 'নোট'], ...(DB.ftx[f.id] || []).sort((x, y) => (x.date || '').localeCompare(y.date || '')).map(t => [t.date, t.type === 'in' ? 'কালেকশন' : 'খরচ', t.name, t.head, t.amt, t.qty, t.phone, t.note])]), 'text/csv'); }
      case 'csv-me': return saveFile('amar-hishab.csv', csvOf(txRows()), 'text/csv');
      case 'csv-me-old': return saveFile('amar-hishab.csv', csvOf([['তারিখ', 'ধরন', 'আইটেম', 'খাত', 'টাকা', 'নোট'], ...DB.tx.slice().sort((x, y) => x.date.localeCompare(y.date)).map(t => [t.dateUnknown ? '' : t.date, TYPE_L[t.type], t.item, t.cat, t.amt, t.note])]), 'text/csv');
      case 'theme': try { localStorage.setItem('ah_theme', d.v); } catch (x) {} applyTheme(d.v); return paint();
      case 'edit-cats': return go('#/cats');
      case 'lf': S.lf = d.v; return paint();
      case 'ln-person': return personForm();
      case 'ln-add': { const q = DB.people.find(x => x.id === d.id); return q ? lnForm(q, null, d.kind) : null; }
      case 'ln-person-edit': return personForm(DB.people.find(x => x.id === d.id));
      case 'ln-person-del': return delPerson(DB.people.find(x => x.id === d.id));
      case 'ln-edit': { const x = DB.ln.find(e => e.id === d.id); return lnForm(DB.people.find(p => p.id === x.pid), x); }
      case 'cat-mv': { const l = catList().slice(); const i = l.findIndex(c => c.id === d.id); const t = l[i].type; let j = i + +d.d; while (l[j] && l[j].type !== t) j += +d.d; if (l[j]) { [l[i], l[j]] = [l[j], l[i]]; await saveSettings({ cats: l }); } return;}
      case 'cat-hide': { const l = catList().map(c => c.id === d.id ? { ...c, h: !c.h } : c); return saveSettings({ cats: l }); }
      case 'cat-edit': return catForm(catList().find(c => c.id === d.id));
      case 'edit-start': return startForm();
      case 'chpw': return changePw();
      case 'chem': return changeEm();
      case 'logout': return D.logout();
      case 'export': return doBackupFile().then(() => paint());
      case 'gd-conn': return gdConnect(() => paint());
      case 'gd-auto': return menuSheet('স্বয়ংক্রিয় Drive ব্যাকআপ (অ্যাপ খোলার সময়)', [{ l: 'প্রতি ৭ দিনে', d: 7 }, { l: 'প্রতিদিন', d: 1 }, { l: 'বন্ধ', d: 0 }].map(o => ({ l: (gdAutoDays() === o.d ? '✓ ' : '') + o.l, f: () => { try { localStorage.setItem('ah_gdauto', String(o.d)); } catch (e) {} paint(); } })));
      case 'gd-up': return doBackupDrive().then(() => paint());
      case 'gd-off': if (await confirmSheet('Drive-এর সংযোগ বিচ্ছিন্ন করবেন? (Drive-এ থাকা ব্যাকআপ ফাইল মুছবে না)', 'বিচ্ছিন্ন করুন')) { gdOff(); toast('বিচ্ছিন্ন হয়েছে'); paint(); } return;
      case 'export-share': return doBackupFile(true).then(() => paint());
      case 'bk-dis': try { localStorage.setItem('ah_bkdis', String(Date.now())); } catch (x) {} return paint();
      case 'zero': return zeroAll();
      case 'sg': S.sg = S.sg === d.g ? '' : d.g; return paint();
      case 'import': return document.getElementById('file').click();
      case 'syncnow': { toast('সিঙ্ক শুরু হয়েছে…'); const ok = await D.backupNow(); toast(ok ? 'ব্যাকআপ সফল ✓' : 'সিঙ্ক হয়নি — ফোনে তথ্য নিরাপদ, পরে আবার হবে'); return paint(); }
      case 'cloudrestore': { if (!await confirmSheet('ক্লাউডে যা জমা আছে সেই অনুযায়ী এই ফোনের তথ্য মিলিয়ে নেওয়া হবে। যে তথ্য এখনও সিঙ্ক হয়নি তা অক্ষত থাকবে। ফেরাবেন?', 'ফেরান')) return; try { const n = await D.restoreFromCloud(); toast(toBn(n) + 'টি তথ্য ফেরানো হয়েছে'); } catch (e) { toast(e.message); } return paint(); }
      case 'lk-on': case 'lk-chg': case 'lk-off': case 'lk-bio': case 'lk-to': return lockAction(a, d.v, paint);
      case 'pf-uname': { P.uname = (document.getElementById('pf_uname').value || '').trim(); toast('নাম সংরক্ষিত হয়েছে'); return savePrefs(); }
      case 'font-pick': return document.getElementById('pf_font').click();
      case 'font-clear': try { localStorage.removeItem('ah_font'); } catch (e) {} applyUserFont(); toast('ডিফল্ট ফন্টে ফেরা হয়েছে'); return paint();
      case 'snap': return doSnap();
      case 'snaps': return showSnaps();
      case 'back-self': S.target = S.me.uid; bind(); return go('#/home');
      case 'new-user': return newUser();
      case 'q-new': return quoteForm(null);
      case 'q-edit': return quoteForm((DB.quotes || []).find(x => x.id === d.id));
      case 'signup': await D.setAppConfig({ signup: d.v === '1' }); S.appCfg.signup = d.v === '1'; return paint();
      case 'seed': if (await confirmSheet('শিটের এন্ট্রিগুলো আবার যোগ হবে; আপনি যেসব এন্ট্রি বদলেছেন তা আগের অবস্থায় ফিরে যাবে।', 'ইমপোর্ট করুন')) await importSeed(S.me.uid); return;
      case 'user-menu': { const u = DB.users.find(x => x.id === d.id); const self = u.id === S.me.uid; const it = [{ l: 'এই ব্যবহারকারীর খাতা দেখুন', f: () => { S.target = u.id; bind(); go('#/home'); } }, { l: u.role === 'super' ? 'সাধারণ ব্যবহারকারী করুন' : 'সুপার এডমিন করুন', f: () => D.update('users', u.id, { role: u.role === 'super' ? 'user' : 'super' }) }, { l: u.active === false ? 'অ্যাকাউন্ট চালু করুন' : 'অ্যাকাউন্ট বন্ধ করুন', f: () => D.update('users', u.id, { active: u.active === false }) }]; return menuSheet(u.name, self ? [it[0]] : it); }
      case 'to-signup': S.authMode = 'signup'; S.authErr = ''; S.av = { name: '', id: '' }; return renderAuth();
      case 'to-login': S.authMode = 'login'; S.authErr = ''; return renderAuth();
      case 'forgot': return forgot();
    }
  } catch (err) { console.error(err); (S.errs ||= []).push(String(err.stack || err).slice(0, 300)); toast(err instanceof TypeError || err instanceof ReferenceError || err instanceof RangeError ? 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।' : (err.message || 'কাজটি হয়নি')); }
});
$app.addEventListener('input', e => {
  if (fm.onInput(e.target.id, e.target.value)) return;
  if (sm.onInput(e.target.id, e.target.value)) return;
  if (e.target.id === 'gsq') { S.gq = e.target.value; const l = document.getElementById('gsl'); if (l) l.innerHTML = searchList(S.gq); return; }
  if (e.target.id === 'q') { S.q = e.target.value; document.getElementById('list').innerHTML = bookList(); }
  if (e.target.id === 'lq') { S.lq = e.target.value; document.getElementById('llist').innerHTML = loanRows(); }
  if (e.target.id === 'q' && false) {}
  if (e.target.id === 'fq') { S.fq = e.target.value; const f = fundOf(route().a); if (f) document.getElementById('flist').innerHTML = fundList(f); }
});

function applyUserFont() {
  let st = document.getElementById('userFont'); if (!st) { st = document.createElement('style'); st.id = 'userFont'; document.head.appendChild(st); }
  let d = null; try { d = localStorage.getItem('ah_font'); } catch (e) {}
  st.textContent = d ? `@font-face{font-family:'AhUser';font-weight:100 900;font-style:normal;font-display:swap;src:url(${d})}:root{--sans:'AhUser','AhSans','Hind Siliguri','Noto Sans Bengali',system-ui,sans-serif}` : '';
}
function fontFromFile(f) {
  if (f.size > 3.5 * 1024 * 1024) return toast('ফন্ট ফাইল অনেক বড় (৩.৫ MB-এর বেশি)');
  const r = new FileReader(); r.onload = () => { try { localStorage.setItem('ah_font', r.result); applyUserFont(); toast('ফন্ট বসানো হয়েছে'); paint(); } catch (e) { toast('ফন্ট সংরক্ষণ করা যায়নি (জায়গা কম)'); } }; r.readAsDataURL(f);
}
function savePrefs() { saveLocal(); applyPrefs(); paint(); D.set(`users/${S.target}/meta`, 'prefs', { ...P }).catch(() => {}); }
function logoFromFile(f) {
  const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => cropLogo(im); im.onerror = () => toast('ছবিটি পড়া যায়নি'); im.src = r.result; }; r.readAsDataURL(f);
}
function cropLogo(im) {
  const base = Math.min(im.width, im.height);
  openSheet(`<h3>লোগো ঠিক করুন</h3><div style="display:flex;justify-content:center"><canvas id="lc" width="240" height="240" style="width:240px;height:240px;border-radius:50%;background:#eee;touch-action:none"></canvas></div>
  <label>জুম</label><input id="lz" type="range" min="1" max="4" step="0.02" value="1" style="width:100%">
  <label>ডানে-বামে</label><input id="lx" type="range" min="0" max="1" step="0.01" value="0.5" style="width:100%">
  <label>উপরে-নিচে</label><input id="ly" type="range" min="0" max="1" step="0.01" value="0.4" style="width:100%">
  <p class="sub">ছবি টেনেও সরাতে পারবেন। পুরো ছবি দেখাতে জুম কমান।</p>
  <button class="btn pri" data-ok>সংরক্ষণ</button><button class="btn ghost" data-no>বাতিল</button>`, sh => {
    const cv = sh.querySelector('#lc'), z = sh.querySelector('#lz'), X = sh.querySelector('#lx'), Y = sh.querySelector('#ly');
    const draw = (c, n) => { const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); const sz = base / +z.value, sx = (im.width - sz) * +X.value, sy = (im.height - sz) * +Y.value; x.drawImage(im, sx, sy, sz, sz, 0, 0, n, n); };
    const up = () => draw(cv, 240); [z, X, Y].forEach(e => e.oninput = up); up();
    let d = null; cv.onpointerdown = e => { d = [e.clientX, e.clientY, +X.value, +Y.value]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!d) return; const k = +z.value; X.value = Math.min(1, Math.max(0, d[2] - (e.clientX - d[0]) / 240 * k * base / Math.max(1, im.width - base / k))) ; Y.value = Math.min(1, Math.max(0, d[3] - (e.clientY - d[1]) / 240 * k * base / Math.max(1, im.height - base / k))); up(); };
    cv.onpointerup = () => { d = null; };
    sh.querySelector('[data-no]').onclick = closeSheet;
    sh.querySelector('[data-ok]').onclick = () => { const c = document.createElement('canvas'); c.width = c.height = 192; draw(c, 192); P.logo = c.toDataURL('image/jpeg', 0.85); closeSheet(); savePrefs(); toast('লোগো বদলেছে'); };
  });
}
$app.addEventListener('change', e => {
  const id = e.target.id;
  if (fm.onChange(id, e.target.value, e.target)) return;
  if (/^(bacc|bcat|bsort|brng)$/.test(id)) { S[id] = e.target.value; return paint(); }
  if (id === 'bfrom' || id === 'bto') { S[id] = e.target.value; return paint(); }
  if (id === 'pf_name') { P.name = e.target.value.trim() || DEF.name; return savePrefs(); }
  if (id === 'pf_logo' && e.target.files[0]) return logoFromFile(e.target.files[0]);
  if (id === 'pf_font' && e.target.files[0]) return fontFromFile(e.target.files[0]);
  if (/^pf_(accent|cInc|cExp|cLoan|cSav)$/.test(id)) { P[id.slice(3)] = e.target.value; return savePrefs(); }
  if (e.target.id === 'lsort') { S.ls = e.target.value; document.getElementById('llist').innerHTML = loanRows(); }
  if (e.target.id === 'fperiod') { S.fperiod = e.target.value; paint(); }
  if (e.target.id === 'file' && e.target.files[0]) { const f0 = e.target.files[0]; e.target.value = ''; const fr = new FileReader(); fr.onload = () => { let b; try { b = JSON.parse(fr.result); if (!b || b.app !== 'amar-hishab') throw 0; } catch (x) { return toast('এটি আমার হিসাবের ব্যাকআপ ফাইল নয়'); } menuSheet('বর্তমান ডেটার ব্যাকআপ নিতে চান?', [{ l: '✅ হ্যাঁ — আগে ব্যাকআপ নিন, তারপর ফেরান', f: async () => { await doBackupFile(); await restore(b); } }, { l: 'না — সরাসরি ফেরান', f: async () => { if (await confirmSheet('ফাইলের সব তথ্য এই অ্যাকাউন্টে যোগ হবে; একই এন্ট্রি থাকলে ফাইলের তথ্য দিয়ে বদলে যাবে।', 'ফেরান')) await restore(b); } }]); }; fr.readAsText(f0); }
});

// ---------- চালু ----------
async function onUser(u) {
  if (u) { const first = !S.me || S.me.uid !== u.uid; S.me = u; try { if (u.name) localStorage.setItem('ah_lastname', u.name); } catch (e) {} if (first) { navReset(); S.target = u.uid; S.authErr = ''; try { if (!cloud && localStorage.getItem('ah_zero_v19') !== '1') { await wipeEverything(); localStorage.setItem('ah_zero_v19', '1'); } } catch (e) { console.error(e); } bind(); D.getAppConfig().then(c => { S.appCfg = c; paint(); }).catch(() => {}); location.hash = S.pgo || '#/home'; S.pgo = ''; } paint(); }
  else { S.me = null; S.target = null; unbind(); S.authMode = S.authMode === 'signup' ? 'signup' : await authMode(); renderAuth(); }
}
const cv = installCv({ getName: appName, repaint: paint, fetchQuotes: async () => D.list('quotes') });
const nt = installNt({ D: new Proxy({}, { get: (_, k) => (...a) => D[k](...a) }), S, DB, esc, toBn, formSheet, confirmSheet, menuSheet, toast, newId, go, paint, SWATCH, MONTHS, txForm: (...a) => txForm(...a), todayStr, stayHome: () => route().name === 'home', txPath: () => txPath(), catOpts: (...a) => catOpts(...a), defAcc: () => defAcc(), tk });
const pl = installPl({ D: new Proxy({}, { get: (_, k) => (...a) => D[k](...a) }), S, DB, esc, toBn, tk, num, formSheet, confirmSheet, menuSheet, toast, newId, go, paint, monthLabel, todayStr, catList, txForm: (...a) => txForm(...a) });
const sm = installSm({ DB, esc, tk, toBn, todayStr, shiftMonth, monthLabel, sums, monthTx, monthNet, totalBal, paint, memo: (k, f) => MEMO[k] ||= f(), memoDrop: p => Object.keys(MEMO).forEach(k => { if (k.startsWith(p)) delete MEMO[k]; }), dayInfo: d => { let inc = 0, exp = 0, net = 0; monthTx(d.slice(0, 7)).forEach(x => { if (x.date !== d) return; const v = +x.amt || 0; if (x.type === 'income') { inc += v; net += v; } else if (x.type === 'expense') { exp += v; net -= v; } else if (x.type === 'loan' || x.type === 'saving') net -= v; }); DB.ln.forEach(x => { if (x.date === d) net += lnCash(x); }); fm.FM.ftx.forEach(x => { if (x.date === d) net += ftCash(x); }); return { inc, exp, net }; }, debts: () => { let get = 0, give = 0; DB.people.forEach(p => { const n = pStats(p).net; if (n > 0) get += n; else give -= n; }); return { get, give }; }, menuSheet, fundForm: (fid, type, pre) => { if (String(fid).startsWith('fm_')) return fm.txFormFor(fid.slice(3), type, pre ? { type, ...pre } : null); const f = DB.funds.find(x => x.id === fid); if (f) return ftxForm(f, type); }, ftForm: (pre, fid) => { const k = fid && String(fid).startsWith('fm_') ? fid.slice(3) : null, acc = k && fm.accVisFirst ? fm.accVisFirst(k) : null; return fm.ftForm(null, acc ? { ...pre, to: k + ':' + acc } : pre); }, loanQuick: kind => { if (!DB.people.length) { toast('আগে একজন ব্যক্তি যোগ করুন'); return personForm(); } menuSheet(kind === 'lend' ? 'কাকে ধার দিলেন?' : 'কার কাছ থেকে ধার নিলেন?', [...DB.people.map(p => ({ l: p.name, f: () => lnForm(p, null, kind, { kind }) })), { l: '＋ নতুন ব্যক্তি', f: () => personForm() }]); }, funds: () => allFunds(), fundTx: id => id.startsWith('fm_') ? (fm.FM[id.slice(3)] ? fm.FM[id.slice(3)].tx : []) : (DB.ftx[id] || []), debtRows: () => { const out = []; DB.people.forEach(p => { const es = DB.ln.filter(x => x.pid === p.id).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.ts || 0) - (b.ts || 0)), q = { get: [], give: [] }; es.forEach(x => { const v = +x.amt || 0; if (x.kind === 'lend') q.get.push({ d: x.date, a: v }); else if (x.kind === 'borrow') q.give.push({ d: x.date, a: v }); else { const L = x.kind === 'repay_in' ? q.get : q.give; let r = v; while (r > 0 && L.length) { const t = L[0], u = Math.min(t.a, r); t.a -= u; r -= u; if (t.a <= 0) L.shift(); } } }); ['get', 'give'].forEach(sd => { const rem = q[sd].reduce((z, t) => z + t.a, 0); if (rem > 0) out.push({ name: p.name, side: sd, amt: rem, since: q[sd][0].d, pid: p.id }); }); }); return out; }, pl, catList: () => catList(), txForm: (...a) => txForm(...a), toast });
const rp = installRp({ S, DB, tk, toBn, monthLabel, shiftMonth, monthTx, accName, saveBin, toast, pl, todayStr });
// ---------- স্মার্ট ইনসাইট কার্ড ----------
const INS = { list: [], state: 'few', i: 0, pause: 0, swiped: 0, last: Date.now() };
const B2E = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const chWrap = (svg, cap) => `<span class="ins-ch" aria-hidden="true">${svg}<small>${cap}</small></span>`;
const chBars = (v, lab, hi, cap) => { const mx = Math.max(...v, 1); return chWrap(`<span class="icb">${v.map((e, k) => `<span class="${k === hi ? 'hi' : ''}" style="--h:${Math.max(7, Math.round(Math.max(e, 0) / mx * 100))}%;--d:${k * 80}ms"></span>`).join('')}</span>${lab ? `<span class="icl">${lab.map(l => `<i>${l}</i>`).join('')}</span>` : ''}`, cap); };
const chH = (items, cap) => { const mx = Math.max(...items.map(x => x[1]), 1); return chWrap(`<span class="ich">${items.map((x, k) => `<span class="${k === 0 ? 'hi' : ''}"><em>${esc(x[0])}</em><b style="--w:${Math.max(6, Math.round(x[1] / mx * 100))}%;--d:${k * 90}ms"></b></span>`).join('')}</span>`, cap); };
const chRing = (pct, cap) => { const p = Math.max(0, Math.min(100, pct)), C = 2 * Math.PI * 22; return chWrap(`<svg class="icr" viewBox="0 0 56 56"><circle cx="28" cy="28" r="22" class="t"/><circle cx="28" cy="28" r="22" class="a${pct > 100 ? ' ov' : ''}" style="--C:${C.toFixed(1)};--o:${(C * (1 - p / 100)).toFixed(1)}" transform="rotate(-90 28 28)"/><text x="28" y="32" text-anchor="middle">${toBn(Math.round(pct))}%</text></svg>`, cap); };
const chLine = (v, cap) => { const W = 92, H = 50, mn = Math.min(...v), mx = Math.max(...v), r = (mx - mn) || 1, X = i => 3 + i * (W - 6) / (v.length - 1), Y = x => H - 5 - (x - mn) / r * (H - 12); const d = v.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x).toFixed(1)).join(' '); const z = mn < 0 && mx > 0 ? `<line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="z"/>` : ''; return chWrap(`<svg class="icn" viewBox="0 0 ${W} ${H}">${z}<path d="${d} L${X(v.length - 1)} ${H} L${X(0)} ${H}Z" class="fl"/><path d="${d}" class="ln" pathLength="1"/><circle cx="${X(v.length - 1).toFixed(1)}" cy="${Y(v[v.length - 1]).toFixed(1)}" r="3.2" class="dt"/></svg>`, cap); };
const dstr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function expDays(n) { const v = [], now = new Date(); for (let k = n - 1; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - k), ds = dstr(d); let e = 0; monthTx(ds.slice(0, 7)).forEach(x => { if (x.date === ds && x.type === 'expense') e += +x.amt || 0; }); v.push(e); } return v; }
function catTop(m, n) { const c = {}; monthTx(m).forEach(t => { if (t.type === 'expense') { const k = t.cat || 'অন্যান্য'; c[k] = (c[k] || 0) + (+t.amt || 0); } }); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n); }
const numIn = t => { const q = B2E(t || '').replace(/,/g, '').match(/\d+(\.\d+)?/); return q ? +q[0] : 0; };
const catSum = (m, cat, upto) => { let e = 0; monthTx(m).forEach(t => { if (t.type === 'expense' && (t.cat || 'অন্যান্য') === cat && (!upto || +t.date.slice(8) <= upto)) e += +t.amt || 0; }); return e; };
function insChart(x) {
  try {
    const id = String(x.id || ''), ti = String(x.title || ''), m = S.month, cur = sums(m), pm = shiftMonth(m, -1), prev = sums(pm), dMax = a => a.indexOf(Math.max(...a));
    const td = todayStr(), isCur = m === td.slice(0, 7), upto = isCur ? +td.slice(8) : 0;
    const pctIn = () => { const q = B2E((x.cs || '') + ' ' + (x.big || '')).match(/(\d+)\s*%/); return q ? +q[1] : null; };
    // বিশেষ তথ্য-ভিত্তিক কার্ড (আইডি ছাড়া, শিরোনাম দেখে)
    if (ti.startsWith('অস্বাভাবিক বড় এন্ট্রি')) { const big = numIn(x.big || ti), nor = numIn((String(x.cs || x.sub || '').split('সাধারণ খরচ')[1]) || ''); if (big && nor) return chBars([nor, big], ['সাধারণ', 'এই এন্ট্রি'], 1, 'খাতের স্বাভাবিক খরচ'); return ''; }
    const cm = ti.match(/^(.+?): এ মাসে/); if (cm) { const c = cm[1]; return chBars([catSum(pm, c), catSum(m, c)], ['গত মাস', 'এ মাস'], 1, c.length > 9 ? c.slice(0, 8) + '…' : c); }
    if (ti.includes('মাসের গতি')) { const dim = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), dd = Math.max(1, +td.slice(8)); return chBars([prev.expense, Math.round(cur.expense / dd * dim)], ['গত মাস', 'এ গতিতে'], 1, 'মাসের মোট ব্যয়'); }
    if (id === 'mom') return chBars([prev.expense, cur.expense], ['গত মাস', 'এ মাস'], 1, 'মাসের ব্যয়');
    if (id === 'save' || id === 'over') return chBars([cur.income, cur.expense], ['আয়', 'ব্যয়'], id === 'over' ? 1 : 0, 'আয় বনাম ব্যয়');
    if (id === 'topcat') { const t = catTop(m, 3); if (t.length) return chH(t, 'শীর্ষ খাত'); return ''; }
    if (id === 'catchg') { const c = ti.split(' খাতে')[0]; return chBars([catSum(pm, c, upto), catSum(m, c, upto)], ['গত মাস', 'এ মাস'], 1, c.length > 9 ? c.slice(0, 8) + '…' : c); }
    if (id === 'small') { const sv = numIn(x.big); if (sv && cur.expense) return chBars([sv, Math.max(0, cur.expense - sv)], ['ছোট খরচ', 'বাকি'], 0, 'মোট খরচের ভাগ'); return ''; }
    if (id === 'repeat') { const tot = numIn((String(x.cs || '').split('মোট')[1]) || ''); if (tot && cur.expense) return chRing(tot / cur.expense * 100, 'মোট খরচের অংশ'); return ''; }
    if (id === 'topday') { const dm = {}; monthTx(m).forEach(t => { if (t.type === 'expense') dm[t.date] = (dm[t.date] || 0) + (+t.amt || 0); }); const t = Object.entries(dm).sort((a, b) => b[1] - a[1]).slice(0, 5).sort((a, b) => a[0] < b[0] ? -1 : 1); if (t.length) { const v = t.map(z => z[1]); return chBars(v, t.map(z => toBn(+z[0].slice(8))), dMax(v), 'শীর্ষ ৫ দিনের ব্যয়'); } return ''; }
    if (id === 'unusual') { const v = expDays(7); if (Math.max(...v) > 0) return chBars(v, null, dMax(v), '৭ দিনের ব্যয়'); return ''; }
    if (id === 'wday') { const sum = [0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0], now = new Date(); for (let k = 0; k < 90; k++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - k); cnt[d.getDay()]++; } const lo = dstr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 89)); [m, shiftMonth(m, -1), shiftMonth(m, -2), shiftMonth(m, -3)].forEach(k => monthTx(k).forEach(t => { if (t.type === 'expense' && t.date >= lo && t.date <= dstr(now)) { const w = new Date(+t.date.slice(0, 4), +t.date.slice(5, 7) - 1, +t.date.slice(8, 10)).getDay(); sum[w] += +t.amt || 0; } })); const v = sum.map((a, i) => a / Math.max(1, cnt[i])); return chBars(v, ['র', 'সো', 'ম', 'বু', 'বৃ', 'শু', 'শ'], dMax(v), 'বারভিত্তিক গড় ব্যয়'); }
    if (id === 'trend') { const v = [shiftMonth(m, -2), shiftMonth(m, -1), m].map(k => sums(k).expense); return chBars(v, ['২ মাস', 'গত মাস', 'এ মাস'], 2, '৩ মাসের ব্যয়'); }
    if (id === 'fc') { const dim = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), dd = Math.max(1, +td.slice(8)); return chBars([cur.expense, Math.round(cur.expense / dd * dim)], ['এখন', 'মাসশেষ'], 1, 'ব্যয়ের গতি'); }
    if (id === 'debt' || id === 'recv') { let g = 0, o = 0; DB.people.forEach(p => { const n = pStats(p).net; if (n > 0) g += n; else o -= n; }); if (g + o > 0) return chBars([g, o], ['পাওনা', 'দেনা'], id === 'debt' ? 1 : 0, 'দেনা-পাওনা'); return ''; }
    if (/^(bo|bw|bf)/.test(id) || id.startsWith('goal')) { const p = pctIn(); if (p != null) return chRing(p, id.startsWith('goal') ? 'লক্ষ্য পূরণ' : 'বাজেট ব্যবহার'); return ''; }
    if (x.ic === '🔮' && sm) { const F = sm.forecast(); if (F && F.full && F.full.mid) { const a = F.full.mid.slice(0, 31), v = []; for (let i = 0; i < 12; i++) v.push(a[Math.round(i * (a.length - 1) / 11)]); return chLine(v, '৩০ দিনের পূর্বাভাস'); } }
    if (x.state === 'few') { const v = expDays(7); if (Math.max(...v) > 0) return chBars(v, null, dMax(v), '৭ দিনের ব্যয়'); }
  } catch (e) { console.error(e); }
  return '';
}
// একই বিষয়ের একাধিক কার্ড (সাধারণ ইনসাইট + স্মার্ট সহায়ক) মিলিয়ে একটি কার্ডে
function insTopic(x) {
  const id = String(x.id || ''), ti = String(x.title || ''); let m;
  if ((m = ti.match(/^(.+?): এ মাসে/))) return 'cat:' + m[1];
  if (id === 'catchg' || id === 'topcat') return 'cat:' + ti.split(' খাতে')[0];
  if (/^(bo|bw|bf)/.test(id)) return 'cat:' + ti.split(' বাজেট')[0];
  if (id === 'fc' || ti.includes('মাসের গতি')) return 'pace';
  if (id.startsWith('goal') || (x.ic === '🎯' && ti.includes('লক্ষ্য'))) return 'goal';
  if (id === 'debt' || id === 'recv') return 'debt';
  return '';
}
function mergeIns(list) {
  const at = {}, out = [];
  list.forEach(x => { const k = insTopic(x); if (!k) return out.push(x); if (at[k] == null) { at[k] = out.length; return out.push(x); } const p = out[at[k]]; (p.extra ||= []); if (p.extra.length < 2) p.extra.push({ t: x.title, b: x.big, cs: x.cs || x.sub }); });
  return out;
}
const insExtra = x => x.extra && x.extra.length ? `<span class="ins-x">${x.extra.map(e => `<small>＋ ${esc(e.t)}${e.b ? ' — ' + esc(e.b) : ''}</small>`).join('')}</span>` : '';
const insInner = () => {
  const K = '<span class="ins-k">🧠 স্মার্ট আর্থিক বিশ্লেষণ</span>';
  if (INS.state === 'few') return `<div class="insb tone-info"><div class="ins-t">${K}<b class="ins-h">আপনার মাসিক প্যাটার্ন তৈরি হচ্ছে</b><small class="ins-s">আরও কিছু হিসাব যোগ হলে বিস্তারিত বিশ্লেষণ দেখা যাবে।</small></div>${insChart({ state: 'few' }) || '<span class="ins-ic">📊</span>'}</div>`;
  const x = INS.list[INS.i]; if (!x) return '';
  const tag = x.d.k !== 'none' ? 'button' : 'div';
  return `<${tag} class="insb tone-${x.tone}"${tag === 'button' ? ` data-act="ins-open" aria-label="বিস্তারিত দেখুন: ${esc(x.title)}"` : ''}><div class="ins-t">${K}<b class="ins-h">${esc(x.title)}</b>${x.big ? `<strong class="ins-big">${esc(x.big)}</strong>` : ''}<small class="ins-s">${esc(x.cs || x.sub)}</small>${insExtra(x)}${tag === 'button' ? '<span class="ins-a">বিস্তারিত দেখুন →</span>' : ''}</div>${insChart(x) || `<span class="ins-ic">${x.ic}</span>`}</${tag}>`;
};
function fitIns() {
  document.querySelectorAll('.insb .ins-h,.insb .ins-s').forEach(el => { el.style.fontSize = ''; let f = parseFloat(getComputedStyle(el).fontSize); for (let k = 0; k < 8 && el.scrollWidth > el.clientWidth + 1 && f > 11; k++) { f -= 0.75; el.style.fontSize = f + 'px'; } });
}
const insDots = () => INS.list.length > 1 ? INS.list.map((_, k) => `<span class="${k === INS.i ? 'on' : ''}"></span>`).join('') : '';
function insCard() {
  if (!S.loaded.tx) return '';
  const r = (MEMO['ins' + S.month] ||= (() => {
    const ps = DB.people.map(p => ({ p, net: pStats(p).net })), gv = ps.filter(x => x.net > 0).sort((a, b) => b.net - a.net), gi = ps.filter(x => x.net < 0).sort((a, b) => a.net - b.net);
    const debts = { get: gv.reduce((a, x) => a + x.net, 0), give: -gi.reduce((a, x) => a + x.net, 0), topGet: gv[0] && { n: gv[0].p.name, v: gv[0].net }, topGive: gi[0] && { n: gi[0].p.name, v: -gi[0].net } };
    let seen = {}; try { seen = JSON.parse(localStorage.getItem('ah_ins_seen') || '{}'); } catch (e) {}
    const res = buildInsights({ tx: DB.tx, month: S.month, today: todayStr(), debts, seen, plan: pl.insightData() });
    const top = res.list[0]; if (top && top.key && !seen[top.key]) { seen[top.key] = todayStr(); const ks = Object.keys(seen); if (ks.length > 200) ks.sort((a, b) => seen[a] < seen[b] ? -1 : 1).slice(0, ks.length - 200).forEach(k => delete seen[k]); try { localStorage.setItem('ah_ins_seen', JSON.stringify(seen)); } catch (e) {} }
    try { const h = sm.homeItems(); res.list = mergeIns([...h.warn, ...h.mid, ...res.list, ...h.tail]); if (res.list.length) res.state = 'ok'; } catch (e) { console.error(e); }
    return res; })());
  INS.list = r.list; INS.state = r.state; if (INS.i >= r.list.length) INS.i = 0;
  return `<section class="sec insc" aria-label="স্মার্ট ইনসাইট"><div class="insw">${insInner()}</div><div class="insd" aria-hidden="true">${insDots()}</div></section>`;
}
function insGo(dir) {
  const w = document.querySelector('.insw'), n = INS.list.length; if (!w || n < 2) return;
  w.classList.add('out');
  setTimeout(() => { const w2 = document.querySelector('.insw'); if (!w2) return; INS.i = (INS.i + dir + n) % n; INS.last = Date.now(); w2.innerHTML = insInner(); const d = document.querySelector('.insd'); if (d) d.innerHTML = insDots(); fitIns(); w2.classList.remove('out'); w2.classList.add('in'); setTimeout(() => w2.classList.remove('in'), 280); }, 190);
}
function insOpen() {
  if (Date.now() - INS.swiped < 350) return; const x = INS.list[INS.i]; if (!x) return; const d = x.d;
  if (d.k === 'smart') return go('#/smart');
  if (d.k === 'loans') return go('#/loans');
  if (d.k === 'day') { S.brng = 'custom'; S.bfrom = S.bto = d.date; S.bt = 'all'; S.q = ''; return go('#/book/all'); }
  const html = detailHtml(x); if (!html) return;
  openSheet(html, sh => { const b = sh.querySelector('[data-ins=cat]'); if (b) b.onclick = () => { closeSheet(); S.pendQ = b.dataset.c; go('#/book/expense'); }; });
}
window.__INS = INS; window.__INS_R = () => { const w = document.querySelector('.insw'); if (w) { w.innerHTML = insInner(); fitIns(); } };
setInterval(() => { if (document.hidden || Date.now() - INS.last < 5000 || INS.list.length < 2 || !document.querySelector('.insc')) return; if (document.getElementById('sheetRoot').classList.contains('open')) { INS.last = Date.now(); return; } insGo(1); }, 500);
{ let sx = 0, sy = 0, on = false; $app.addEventListener('touchstart', e => { on = !!e.target.closest('.insc'); if (on) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  $app.addEventListener('touchend', e => { if (!on) return; on = false; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { INS.swiped = Date.now(); insGo(dx < 0 ? 1 : -1); } }, { passive: true }); }
const fm = installFm({ D: new Proxy({}, { get: (_, k) => (...a) => D[k](...a) }), S, esc, tk, toBn, todayStr, shiftMonth, monthLabel, MONTHS, dateText, formSheet, confirmSheet, menuSheet, toast, newId, firstGlyph, SWATCH, donut, monthbar, go, paint, strip, cicE, hue, persAccs: () => accAll(), repCard: id => fundRepCard(id), shareText, photoField, attSave, attIc, openSheet, closeSheet, docPdf: s => rp.docPdf(s), receiptOut: (r, t) => rp.receiptOut(r, t), brand: () => appName() });
// ---------- মাস শেষের সারাংশ ----------
const mAdd = (m, n) => shiftMonth(m, n), lastDay = m => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
function monthSumData(m) {
  const s = sums(m), cats = {}; monthTx(m).filter(t => t.type === 'expense').forEach(t => { const c = t.cat || 'অন্যান্য'; cats[c] = (cats[c] || 0) + (+t.amt || 0); });
  const top = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 3), pm = mAdd(m, -1), ps = sums(pm), AF = allFunds();
  return { m, s, net: monthNet(m), top, ps, pm, AF, neg: AF.filter(f => f.bal < 0), has: monthTx(m).length > 0 };
}
function monthSumText(d) {
  const L = [`📅 ${monthLabel(d.m)} — মাসের সারাংশ`, '', `↗ আয়: ${tk(d.s.income)}`, `↘ ব্যয়: ${tk(d.s.expense)}`];
  if (d.s.saving) L.push(`🐷 সঞ্চয়: ${tk(d.s.saving)}`); if (d.s.loan) L.push(`💳 ঋণ পরিশোধ: ${tk(d.s.loan)}`);
  L.push(`💰 মাসের উদ্বৃত্ত: ${d.net < 0 ? '−' : ''}${tk(Math.abs(d.net))}`);
  if (d.top.length) { L.push('', 'সবচেয়ে বেশি খরচ:'); d.top.forEach(([c, a]) => L.push(`• ${c}: ${tk(a)}`)); }
  if (d.AF.length) { L.push('', 'ফান্ডের অবস্থা:'); d.AF.forEach(f => L.push(`• ${f.name}: ${f.bal < 0 ? '−' : ''}${tk(Math.abs(f.bal))}${f.bal < 0 ? ' (ঘাটতি)' : ''}`)); }
  L.push('', '— আমার হিসাব'); return L.join('\n');
}

async function monthCardPng(m) {
  const d = monthSumData(m), cats = {}; monthTx(m).filter(t => t.type === 'expense').forEach(t => { const c = t.cat || 'অন্যান্য'; cats[c] = (cats[c] || 0) + (+t.amt || 0); });
  const top = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 5); let pw = 0, dn = 0; DB.people.forEach(q => { const n = pStats(q).net; if (n > 0) pw += n; else dn -= n; });
  const W = 1080, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), F = 'Noto Sans Bengali, Hind Siliguri, sans-serif';
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0A1744'); bg.addColorStop(.55, '#1B2A7A'); bg.addColorStop(1, '#3A2A8F'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const rr = (x, y, w, h, r, f, st) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = 2; g.stroke(); } };
  const tx = (t, x, y, sz, col, wt = 600, al = 'left') => { g.font = `${wt} ${sz}px ${F}`; g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); };
  tx('✦ ' + appName(), 70, 120, 44, '#C7D2FE', 700); tx(monthLabel(m), W - 70, 120, 38, '#DCE4FF', 600, 'right');
  tx('মাসিক রিপোর্ট কার্ড', 70, 190, 34, '#8FA2E0', 500);
  tx('মাসের উদ্বৃত্ত', 70, 300, 36, '#8FA2E0', 500); tx((d.net < 0 ? '−' : '') + tk(Math.abs(d.net)), 70, 410, 120, d.net < 0 ? '#FDA4AF' : '#FFFFFF', 800);
  rr(70, 460, 440, 150, 36, 'rgba(34,197,94,.18)', 'rgba(52,211,153,.45)'); tx('↗ আয়', 100, 520, 34, '#86EFAC', 600); tx(tk(d.s.income), 100, 584, 56, '#D1FAE5', 800);
  rr(570, 460, 440, 150, 36, 'rgba(244,63,94,.18)', 'rgba(251,113,133,.45)'); tx('↘ ব্যয়', 600, 520, 34, '#FDA4AF', 600); tx(tk(d.s.expense), 600, 584, 56, '#FFE4E6', 800);
  const rate = d.s.income > 0 ? Math.round(d.net / d.s.income * 100) : null, avg = Math.round(d.s.expense / lastDay(m));
  rr(70, 650, 940, 120, 30, 'rgba(255,255,255,.09)'); tx('🐷 সঞ্চয়ের হার', 100, 706, 30, '#B6C3F5', 500); tx(rate === null ? '—' : toBn(rate) + '%', 100, 750, 46, '#fff', 800); tx('📅 দিনে গড় ব্যয়', 560, 706, 30, '#B6C3F5', 500); tx(tk(avg), 560, 750, 46, '#fff', 800);
  tx('সবচেয়ে বেশি খরচ', 70, 850, 38, '#C7D2FE', 700); const mx = top.length ? top[0][1] : 1, cols = ['#FBBF24', '#FB7185', '#A78BFA', '#34D399', '#60A5FA'];
  top.forEach(([c, a], i) => { const y = 900 + i * 98; tx(c, 70, y + 36, 34, '#fff', 600); tx(tk(a), W - 70, y + 36, 34, '#DCE4FF', 700, 'right'); rr(70, y + 52, 940, 16, 8, 'rgba(255,255,255,.12)'); rr(70, y + 52, Math.max(24, 940 * a / mx), 16, 8, cols[i % 5]); });
  if (!top.length) tx('এই মাসে কোনো খরচ নেই', 70, 940, 34, '#8FA2E0', 500);
  if (pw || dn) { rr(70, 1370, 940, 70, 24, 'rgba(255,255,255,.08)'); tx('পাব ' + tk(pw), 100, 1417, 32, '#86EFAC', 700); tx('দেব ' + tk(dn), 980, 1417, 32, '#FDA4AF', 700, 'right'); }
  tx('— ' + appName() + ' দিয়ে তৈরি', W / 2, 1478, 26, '#7F90D1', 500, 'center');
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')); return new Uint8Array(await blob.arrayBuffer());
}
function showMonthSum(m) {
  const d = monthSumData(m), diff = d.ps.expense > 0 ? Math.round((d.s.expense - d.ps.expense) / d.ps.expense * 100) : null;
  const cmp = diff === null ? '' : `<p class="msc">গত মাসের (${monthLabel(d.pm)}) চেয়ে ব্যয় ${diff === 0 ? 'একই' : toBn(Math.abs(diff)) + '% ' + (diff > 0 ? '<b class="exp">বেশি</b>' : '<b class="inc">কম</b>')}</p>`;
  const html = `<h3>📅 ${esc(monthLabel(m))} — মাসের সারাংশ</h3>
  <div class="msg"><div class="msb inc"><small>↗ আয়</small><b>${tk(d.s.income)}</b></div><div class="msb exp"><small>↘ ব্যয়</small><b>${tk(d.s.expense)}</b></div></div>
  <div class="msn ${d.net < 0 ? 'exp' : 'inc'}"><small>মাসের উদ্বৃত্ত</small><b>${d.net < 0 ? '−' : ''}${tk(Math.abs(d.net))}</b></div>${cmp}
  ${d.has && d.s.income > 0 ? `<div class="msg"><div class="msb"><small>🐷 সঞ্চয়ের হার</small><b>${toBn(Math.round(d.net / d.s.income * 100))}%</b></div><div class="msb"><small>📅 দিনে গড় ব্যয়</small><b>${tk(Math.round(d.s.expense / lastDay(m)))}</b></div></div>` : ''}
  ${d.has ? '' : '<p class="sub">এই মাসে কোনো হিসাব যোগ করা হয়নি।</p>'}
  ${d.top.length ? `<h4 class="msh">সবচেয়ে বেশি খরচ</h4>${d.top.map(([c, a]) => `<div class="msr"><span>${esc(c)}</span><b>${tk(a)}</b></div>`).join('')}` : ''}
  ${d.AF.length ? `<h4 class="msh">ফান্ডের অবস্থা</h4>${d.AF.map(f => `<div class="msr"><span>${esc(f.icon || '')} ${esc(f.name)}</span><b class="${f.bal < 0 ? 'exp' : ''}">${f.bal < 0 ? '−' : ''}${tk(Math.abs(f.bal))}</b></div>`).join('')}${d.neg.length ? `<p class="msc"><b class="exp">⚠️ ঘাটতি:</b> ${d.neg.map(f => esc(f.name)).join(', ')} — অন্য ফান্ড থেকে বিয়োগ করা হয়নি।</p>` : ''}` : ''}
  <div class="row2" style="display:flex;gap:8px;margin-top:14px"><button class="btn gold" id="mssh" style="flex:1">💬 লেখা</button><button class="btn gold" id="mscd" style="flex:1">🖼 কার্ড</button><button class="btn ghost" id="msx" style="flex:1">বন্ধ</button></div>`;
  openSheet(html, sh => { sh.querySelector('#msx').onclick = closeSheet; sh.querySelector('#mssh').onclick = () => shareText(`${monthLabel(m)} — মাসের সারাংশ`, monthSumText(d)); sh.querySelector('#mscd').onclick = async () => { try { const u8 = await monthCardPng(m); saveBin(`amar-hishab-${m}-card.png`, 'image/png', u8, 1); toast('রিপোর্ট কার্ড তৈরি হয়েছে'); } catch (e) { toast('কার্ড তৈরি করা যায়নি'); } }; });
}
let MEK = '';
function armMonthEnd() {
  try { const A = window.Android; if (!A || typeof A.remind !== 'function' || !S.me || !S.loaded.tx) return;
    if (P.mend === false) { if (MEK !== 'off') { MEK = 'off'; A.unremind('ah_monthend'); } return; }
    const now = new Date(); let m = todayStr().slice(0, 7), t = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, lastDay(m), 20, 0, 0); if (t.getTime() <= now.getTime() + 60000) { m = mAdd(m, 1); t = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, lastDay(m), 20, 0, 0); }
    const k = String(t.getTime()); if (MEK === k) return; MEK = k;
    if (typeof A.setTone === 'function') A.setTone('ah_monthend', 'android.resource://bd.amarhishab.app/raw/ah_gentle');
    A.remind('ah_monthend', '📅 মাস শেষ — হিসাবের সারাংশ', 'এই মাসের আয়, ব্যয় ও ফান্ডের অবস্থা এক নজরে দেখুন।', '#/msum', 0, k);
  } catch (e) {}
}
function autoMonthSum() {
  try { if (!S.me || S.intr) return; const td = todayStr(), cur = td.slice(0, 7); let m = '';
    if (S.pms) { S.pms = 0; m = +td.slice(8) >= lastDay(cur) - 1 ? cur : mAdd(cur, -1); }
    else if (P.mend !== false && +td.slice(8) <= 3) { const pm = mAdd(cur, -1); if ((localStorage.getItem('ah_msum_seen') || '') < pm && monthTx(pm).length) m = pm; }
    if (!m) return; localStorage.setItem('ah_msum_seen', m); showMonthSum(m); } catch (e) {}
}
(async function boot() {
  try { const g = window.Android && window.Android.pendingGo && window.Android.pendingGo(); if (g === '#/msum') S.pms = 1; else if (g && /^#\/note\/[\w-]+$/.test(g)) S.pgo = g; else if (g === 'add:income' || g === 'add:expense') S.padd = g.slice(4); } catch (e) {}
  loadLocal(); applyPrefs(); applyTheme(curTheme()); applyUserFont();
  initLock({ intruder: v => { S.intr = !!v; try { document.querySelectorAll('.sheet,.sheetbg,.modal,.toast').forEach(e => e.remove()); } catch (e) {} render(); if (!v) setTimeout(() => cv.openAll(), 80); }, photo: () => P.logo || DEFAULT_LOGO, name: () => { const bnOnly = n => (/[\u0980-\u09FF]/.test(n || '') ? n : ''); try { return P.uname || bnOnly(S.me && S.me.name) || bnOnly(localStorage.getItem('ah_lastname')) || bnOnly(((JSON.parse(localStorage.getItem('ah_session_v1')) || {}).prof || {}).name); } catch (e) { return ''; } }, verify: pw => D.verify(pw) });
  const lat = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><polygon points='${starPoints(32, 32, 30, 19)}' fill='none' stroke='white' stroke-opacity='.07' stroke-width='1'/></svg>`);
  document.documentElement.style.setProperty('--lattice', `url("data:image/svg+xml,${lat}")`);
  try { D = await loadData(); await D.init(); if (D.onSync) D.onSync(() => { if (/^#\/settings/.test(location.hash) && !document.querySelector('#sheetRoot .sheet')) { const b = document.getElementById('syncbox'); if (b) paint(); } }); D.onAuth(onUser); }
  catch (e) { console.error(e); $app.innerHTML = `<div class="auth"><div class="aw"><div class="mark">${starSvg(72, 'var(--acc)')}</div><h1>চালু করা যায়নি</h1><p class="tag">Firebase সংযোগ হয়নি। ইন্টারনেট ও config.js-এর মান দেখুন।</p><p class="err">${esc(e.message)}</p><button class="btn gold" onclick="location.reload()">আবার চেষ্টা করুন</button></div></div>`; }
  try { window.Android && window.Android.ready && window.Android.ready(); } catch (e) {}
  setTimeout(() => { try { if (!S.me) return; const has = DB.tx.length + allFunds().length > 0; const lf = +localStorage.getItem('ah_lastfile') || 0, rd = +localStorage.getItem('ah_remind') || 0, now = Date.now(); if (has && now - lf > 7 * 864e5 && now - rd > 864e5) { localStorage.setItem('ah_remind', String(now)); toast('💾 ৭ দিনের বেশি ব্যাকআপ ফাইল নেওয়া হয়নি — সেটিংস → ডাটা ও ব্যাকআপে নিন', 6000); } } catch (e) {} }, 9000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
