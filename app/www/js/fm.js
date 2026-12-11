// মসজিদ ফান্ড ও মাদ্রাসা ফান্ড — আমার হিসাবের ভেতরে সম্পূর্ণ আলাদা, স্বাধীন হিসাব-মডিউল
export const KINDS = {
  mosque: {
    n: 'মসজিদ ফান্ড', e: '🕌', c1: '#0f7a5a', c2: '#d9a441', bg: '#eaf5ee', per: 'দাতা/সদস্য', pers: 'দাতা ও সদস্য', inL: 'কালেকশন / জমা', pn: 'নতুন দাতা/সদস্য',
    cats: { in: [['মাসিক চাঁদা', '🕌', '#0f7a5a'], ['দান', '💰', '#d9a441'], ['বিশেষ অনুদান', '🎁', '#d6336c'], ['অন্যান্য আয়', '📦', '#6f675c']], out: [['বিদ্যুৎ', '💡', '#2f6fd6'], ['পানি', '💧', '#0fa3b1'], ['পরিষ্কার-পরিচ্ছন্নতা', '🧹', '#1d9d73'], ['মাইক/সাউন্ড', '🎙️', '#8e44ad'], ['মসজিদ রক্ষণাবেক্ষণ', '🕌', '#0f7a5a'], ['ইমাম/মুয়াজ্জিন', '👨‍🏫', '#e5484d'], ['ধর্মীয় কার্যক্রম', '📚', '#d9a441'], ['মেরামত', '🔧', '#ff8a4c'], ['অন্যান্য', '📦', '#6f675c']] },
    widgets: ['bal', 'coll', 'exp', 'cnt', 'due', 'recent', 'chart'], fields: ['phone', 'addr', 'note', 'monthly'],
  },
  madrasa: {
    n: 'মাদ্রাসা ফান্ড', e: '📚', c1: '#4b3fd1', c2: '#f0b400', bg: '#efeefb', per: 'শিক্ষার্থী', pers: 'শিক্ষার্থী ও অভিভাবক', inL: 'আয় / জমা', pn: 'নতুন শিক্ষার্থী',
    cats: { in: [['ছাত্র বেতন', '📚', '#4b3fd1'], ['ভর্তি ফি', '🎓', '#2f6fd6'], ['দান', '🎁', '#d6336c'], ['অনুদান', '💰', '#d9a441'], ['মাসিক সহযোগিতা', '🤝', '#1d9d73'], ['প্রতিষ্ঠানিক অনুদান', '🏛️', '#8e44ad'], ['অন্যান্য', '📦', '#6f675c']], out: [['শিক্ষক বেতন', '👨‍🏫', '#8e44ad'], ['খাবার', '🍚', '#ff8a4c'], ['বাসস্থান', '🏠', '#2f6fd6'], ['বিদ্যুৎ', '💡', '#f0b400'], ['পানি', '💧', '#0fa3b1'], ['বই/শিক্ষা সামগ্রী', '📚', '#4b3fd1'], ['পরিষ্কার-পরিচ্ছন্নতা', '🧹', '#1d9d73'], ['মেরামত', '🔧', '#e5484d'], ['চিকিৎসা', '🏥', '#d6336c'], ['অন্যান্য', '📦', '#6f675c']] },
    widgets: ['bal', 'inc', 'exp', 'cnt', 'stu', 'status', 'recent', 'chart'], fields: ['guardian', 'phone', 'cls', 'sid', 'note', 'monthly'],
  },
  wifi: {
    n: 'ওয়াইফাই ফান্ড', e: '📶', c1: '#0b7285', c2: '#f59f00', bg: '#e6f4f7', per: 'সদস্য', pers: 'সদস্য (ব্যবহারকারী)', inL: 'মাসিক বিল জমা', pn: 'নতুন সদস্য', bill: true,
    cats: { in: [['মাসিক বিল জমা', '📶', '#0b7285'], ['প্রাথমিক চাঁদা (সেটআপ)', '🧰', '#2f6fd6'], ['অন্যান্য জমা', '📦', '#6f675c']], out: [['ইন্টারনেট বিল', '🌐', '#0b7285'], ['সেটআপ খরচ (যন্ত্রপাতি)', '🛠️', '#8e44ad'], ['মিস্ত্রি/মজুরি', '👷', '#d9a441'], ['অন্যান্য খরচ', '📦', '#6f675c']] },
    widgets: ['bal', 'bill', 'coll', 'exp', 'cnt', 'recent', 'chart'], fields: ['phone', 'note', 'monthly'],
  },
};
export const KS = Object.keys(KINDS);
const WL = { bill: 'মাসিক বিল সারাংশ', bal: 'বর্তমান ব্যালেন্স', coll: 'মোট কালেকশন', inc: 'মোট আয়', exp: 'মোট খরচ', cnt: 'মোট লেনদেন', due: 'পাওনা/বকেয়া', stu: 'শিক্ষার্থী কালেকশন', status: 'ফান্ড স্ট্যাটাস', recent: 'সাম্প্রতিক লেনদেন', chart: 'চার্ট' };
const FL = { phone: 'মোবাইল', addr: 'ঠিকানা/পরিচয়', note: 'নোট', monthly: 'মাসিক পরিমাণ', guardian: 'অভিভাবকের নাম', cls: 'ক্লাস/সেকশন', sid: 'স্টুডেন্ট আইডি' };
const PERIODS = [['day', 'দৈনিক'], ['week', 'সাপ্তাহিক'], ['month', 'মাসিক'], ['year', 'বার্ষিক'], ['custom', 'কাস্টম']];
const BGS = { wifi: ['#e6f4f7', '#ffffff', '#fff4e0', '#eef2f7'], mosque: ['#eaf5ee', '#ffffff', '#f4efe3', '#e8f1f8'], madrasa: ['#efeefb', '#ffffff', '#fbf1e6', '#e8f6f4'] };

export function install(c) {
  const { D, S, openSheet, closeSheet, esc, tk, toBn, todayStr, shiftMonth, monthLabel, MONTHS, dateText, formSheet, confirmSheet, menuSheet, toast, newId, firstGlyph, SWATCH, donut, monthbar, go, paint, strip, cicE, shareText, photoField, attSave, attIc, docPdf, receiptOut, brand } = c;
  const FM = { ftx: [] }; KS.forEach(k => { FM[k] = { cfg: null, tx: [], acc: [], ppl: [] }; });
  const P = k => `users/${S.target}/fm_${k}_`;
  const FP = () => `users/${S.target}/ftx`;
  const pad = n => String(n).padStart(2, '0');
  const sum = (l, f = x => x.amt) => l.reduce((a, x) => a + (+f(x) || 0), 0);
  const first = s => [...String(s || '').trim()][0] || '•';

  // ---------- কনফিগ ----------
  const mkCat = (k, t, [n, e, col]) => ({ id: t + ':' + n, name: n, type: t, e, c: col });
  function cfg(k) {
    const K = KINDS[k], r = FM[k].cfg || {};
    const cats = Array.isArray(r.cats) ? r.cats : [...K.cats.in.map(x => mkCat(k, 'in', x)), ...K.cats.out.map(x => mkCat(k, 'out', x))];
    const ws = []; const seen = new Set(); (Array.isArray(r.widgets) ? r.widgets : []).forEach(w => { if (WL[w.id] && K.widgets.includes(w.id) && !seen.has(w.id)) { seen.add(w.id); ws.push({ id: w.id, on: w.on !== false }); } });
    K.widgets.forEach(id => { if (!seen.has(id)) ws.push({ id, on: true }); });
    return { name: r.name || K.n, e: r.e || K.e, logo: r.logo || '', c1: r.c1 || K.c1, c2: r.c2 || K.c2, bg: r.bg || K.bg, cats, widgets: ws, fields: Array.isArray(r.fields) ? r.fields : K.fields, rp: r.rp || 'month', rates: (r.rates && typeof r.rates === 'object') ? r.rates : {}, billAmt: r.billAmt === undefined ? 600 : +r.billAmt || 0 };
  }
  const saveCfg = (k, patch) => D.set(P(k) + 'cfg', 'cfg', { ...cfg(k), ...patch });
  const accAll = k => FM[k].acc.length ? FM[k].acc.slice().sort((a, b) => (a.order || 0) - (b.order || 0) || (a.createdAt || 0) - (b.createdAt || 0)) : (k === 'wifi' ? [{ id: 'cash', name: 'ক্যাশ (মাসিক বিল)', e: '💵', c: '#1d9d73', open: 0, order: 0 }, { id: 'setup', name: 'সেটআপ হিসাব', e: '🧰', c: '#2f6fd6', open: 0, order: 1 }] : [{ id: 'cash', name: 'ক্যাশ', e: '💵', c: '#1d9d73', open: 0, order: 0 }, { id: 'bank', name: 'ব্যাংক', e: '🏦', c: '#2f6fd6', open: 0, order: 1 }]);
  const accVis = k => accAll(k).filter(a => !a.h);
  const accId = (k, id) => { const l = accAll(k); return l.some(a => a.id === id) ? id : l[0].id; };
  async function ensureAcc(k) { if (FM[k].acc.length) return; const now = Date.now(); await D.batch(accAll(k).map((a, i) => ({ op: 'set', path: P(k) + 'acc', id: a.id, data: { name: a.name, e: a.e, c: a.c, open: 0, h: false, order: i, createdAt: now + i } }))); }
  const catInfo = (k, name, t) => { const l = cfg(k).cats; const x = l.find(y => y.name === name && (!t || y.type === t)) || l.find(y => y.name === name); return x ? { e: x.e, c: x.c } : { e: '🏷️', c: '#6f675c' }; };
  const person = (k, id) => FM[k].ppl.find(p => p.id === id);

  // ---------- হিসাব ----------
  const epAcc = ep => { const [a, ...b] = String(ep).split(':'); return [a, b.join(':')]; };
  function accBal(k, a) {
    let b = +a.open || 0;
    FM[k].tx.forEach(t => { if (accId(k, t.acc) === a.id) b += (t.type === 'in' ? 1 : -1) * (+t.amt || 0); });
    FM.ftx.forEach(x => { const [fa, fi] = epAcc(x.from), [ta, ti] = epAcc(x.to); if (fa === k && accId(k, fi) === a.id) b -= +x.amt || 0; if (ta === k && accId(k, ti) === a.id) b += +x.amt || 0; });
    return b;
  }
  const bal = k => accAll(k).reduce((s, a) => s + accBal(k, a), 0);
  const inMonth = (l, m) => l.filter(t => t.date.slice(0, 7) === m);
  const paidFor = (k, pid, mon) => sum(FM[k].tx.filter(t => t.type === 'in' && t.who === pid && (t.for || t.date.slice(0, 7)) === mon));
  function status(k, p, mon) { const e = +p.monthly || 0, pd = paidFor(k, p.id, mon); if (e > 0) return pd >= e ? 'paid' : pd > 0 ? 'part' : 'unpaid'; return pd > 0 ? 'paid' : 'none'; }
  const SL = { paid: ['🟢', 'পরিশোধ'], part: ['🟡', 'আংশিক'], unpaid: ['🔴', 'বকেয়া'], none: ['⚪', '—'] };
  const dues = (k, m) => FM[k].ppl.filter(p => p.active !== false && +p.monthly > 0).reduce((s, p) => s + Math.max(0, (+p.monthly) - paidFor(k, p.id, m)), 0);

  // ---------- মাসিক বিল (ওয়াইফাই ধরনের ফান্ড) ----------
  const bAcc = t => accId('wifi', t.acc) !== 'setup';
  const bPaid = (k, pid, m) => sum(FM[k].tx.filter(t => t.type === 'in' && t.who === pid && bAcc(t) && (t.for || t.date.slice(0, 7)) === m));
  function billSum(k, m) {
    const ins = FM[k].tx.filter(t => t.type === 'in' && bAcc(t)), outs = FM[k].tx.filter(t => t.type === 'out' && bAcc(t));
    const im = t => t.for || t.date.slice(0, 7), om = t => t.date.slice(0, 7);
    const carry = sum(accAll(k).filter(a => a.id !== 'setup'), a => a.open || 0) + sum(ins.filter(t => im(t) < m)) - sum(outs.filter(t => om(t) < m));
    const coll = sum(ins.filter(t => im(t) === m)), bill = sum(outs.filter(t => om(t) === m));
    return { carry, coll, bill, total: carry + coll, close: carry + coll - bill, bills: outs.filter(t => om(t) === m), paidN: FM[k].ppl.filter(p => p.active !== false && bPaid(k, p.id, m) > 0).length, allN: FM[k].ppl.filter(p => p.active !== false).length };
  }
  function billCard(k, m, full) {
    const b = billSum(k, m), cf = cfg(k);
    return `<section class="fmcard billc"><h2>${monthLabel(m)} — বিলের হিসাব</h2><div class="brow"><span>গতমাসের জমা</span><b>${tk(b.carry)}</b></div><div class="brow"><span>এ মাসে সদস্যদের জমা (${toBn(b.paidN)}/${toBn(b.allN)} জন)</span><b class="inc">+ ${tk(b.coll)}</b></div>${b.allN ? `<i class="pbar"><u style="width:${Math.round(b.paidN / b.allN * 100)}%"></u></i>` : ''}<div class="brow t"><span>মোট জমা</span><b>${tk(b.total)}</b></div><div class="brow"><span>বিল পরিশোধ</span><b class="exp">− ${tk(b.bill)}</b></div><div class="brow t big"><span>বর্তমান জমা (মাস শেষে)</span><b class="${b.close < 0 ? 'exp' : 'inc'}">${tk(b.close)}</b></div>${full ? '' : `<a class="lnk lnkb" href="#/fm/${k}/mon">মাসিক বিল দেখুন ›</a>`}</section>`;
  }
  function billTab(k) {
    const m = S.month, cf = cfg(k), b = billSum(k, m), act = FM[k].ppl.filter(p => p.active !== false).sort((a, b2) => a.name.localeCompare(b2.name, 'bn'));
    const per = act.length ? Math.ceil(cf.billAmt / act.length) : 0;
    return `${monthbar(m, 'month')}${billCard(k, m, true)}
    <section class="fmcard"><div class="h-row"><h2>ইন্টারনেট বিল</h2><button class="minibtn" data-act="fm-billamt" data-k="${k}">মাসিক বিল ${tk(cf.billAmt)} ✎</button></div>
    ${b.bills.length ? `<div class="rows">${b.bills.map(t => `<button class="row" data-act="fm-edit" data-k="${k}" data-id="${t.id}">${cicE('🌐', '#0b7285')}<span class="rm"><b>${esc(t.cat || 'বিল')}</b><small>${esc(dateText(t.date))}${t.note ? ' · ' + esc(t.note) : ''}</small></span><span class="amt exp">−${tk(t.amt)}</span></button>`).join('')}</div>` : '<small>এ মাসের বিল এখনো পরিশোধ হয়নি</small>'}
    <button class="btn pri" data-act="fm-bill" data-k="${k}" data-m="${m}">${b.bills.length ? '＋ আরেকটি খরচ/বিল' : '🌐 বিল পরিশোধ করুন'}</button></section>
    <section class="fmcard"><h2>সদস্যদের জমা — ${monthLabel(m)}</h2>${act.length ? `<div class="rows">${act.map(p => { const pd = bPaid(k, p.id, m); return `<button class="row" data-act="fm-collect" data-k="${k}" data-p="${p.id}" data-m="${m}">${pavh(p)}<span class="rm"><b>${esc(p.name)}</b><small>${pd ? '🟢 জমা দিয়েছেন' : '🔴 এখনো দেননি'}${per ? ' · সমান ভাগ ' + tk(per) : ''}</small></span><span class="amt ${pd ? 'inc' : 'exp'}">${pd ? '+' + tk(pd) : '—'}</span></button>`; }).join('')}</div>` : '<div class="empty2"><b>এখনো কোনো সদস্য নেই</b><small>"সদস্য" ট্যাব থেকে যোগ করুন</small></div>'}</section>`;
  }
  // ---------- ইউনিফায়েড আইটেম ----------
  function items(k) {
    const L = [];
    FM[k].tx.forEach(t => { const i = catInfo(k, t.cat, t.type), p = t.who && person(k, t.who); L.push({ k: 'tx', att: t.att ? 1 : 0, id: t.id, date: t.date, ts: t.ts || 0, amt: +t.amt || 0, type: t.type, cat: t.cat || '', who: p ? p.name : '', note: t.note || '', title: p ? p.name : t.cat || (t.type === 'in' ? 'জমা' : 'খরচ'), sub: [p ? t.cat : '', FM[k].acc.length > 1 || true ? (accAll(k).find(a => a.id === accId(k, t.acc)) || {}).name : '', t.for ? 'মাস: ' + monthLabel(t.for) : '', t.note].filter(Boolean), e: i.e, c: i.c, accId: accId(k, t.acc) }); });
    FM.ftx.forEach(x => { const [fa, fi] = epAcc(x.from), [ta, ti] = epAcc(x.to); if (fa !== k && ta !== k) return; const incoming = ta === k && fa !== k ? 1 : fa === k && ta !== k ? -1 : 0; L.push({ k: 'ft', id: x.id, date: x.date, ts: x.ts || 0, amt: +x.amt || 0, type: 'xf', cat: '', who: '', note: x.note || '', title: epName(x.from) + ' → ' + epName(x.to), sub: [x.kind === 'loan' ? '🤝 ধার' : x.kind === 'repay' ? '↩️ ধার ফেরত' : 'ট্রান্সফার', x.note].filter(Boolean), e: '🔁', c: '#2f6fd6', sign: incoming, accId: '' }); });
    return L;
  }
  const epName = ep => { const [a, id] = epAcc(ep); if (a === 'p') { const l = c.persAccs(); const x = l.find(y => y.id === id); return '👤 ' + (x ? x.name : 'ব্যক্তিগত'); } if (KINDS[a]) { const x = accAll(a).find(y => y.id === id); return cfg(a).e + ' ' + (x ? x.name : cfg(a).name); } return ep; };
  const dgl = d => { const t = todayStr(); if (d === t) return 'আজ'; const y = new Date(t); y.setDate(y.getDate() - 1); return d === y.toISOString().slice(0, 10) ? 'গতকাল' : dateText(d); };
  const row = (k, it) => { const sg = it.type === 'in' ? 1 : it.type === 'out' ? -1 : it.sign || 0; return `<button class="row" data-act="fm-edit" data-k="${k}" data-kk="${it.k}" data-id="${esc(it.id)}">${cicE(esc(it.e), it.c)}<span class="rm"><b>${esc(it.title)}${it.k === 'tx' && it.att ? attIc(P(k) + 'att', it.id, it) : ''}${it.k === 'tx' && it.type === 'in' ? `<span class="atic" data-act="fm-rcpt" data-k="${k}" data-id="${esc(it.id)}" aria-label="রশিদ">${LI.clip}</span>` : ''}</b><small>${(it.k === 'tx' ? it.sub.filter((x, ix) => !(FM[k].acc.length || true) || (ix === 0 && x) || /^মাস: /.test(x)) : it.sub).map(esc).join(' · ')}</small></span><span class="amt ${sg > 0 ? 'inc' : sg < 0 ? 'exp' : 'ldone'}">${sg > 0 ? '+' : sg < 0 ? '−' : ''}${tk(it.amt)}</span></button>`; };
  const empty = (t, k) => `<div class="empty2"><b>${t}</b>${k ? `<div class="eb"><button class="a" data-act="fm-new" data-k="${k}" data-t="in">＋ জমা যোগ করুন</button><button class="b" data-act="fm-new" data-k="${k}" data-t="out">− খরচ যোগ করুন</button></div>` : ''}</div>`;

  const SV = d => `<svg viewBox="0 0 24 24" class="li" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const LI = { dash: SV('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>'), tx: SV('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'), ppl: SV('<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 20a6 6 0 0 0-3-5"/>'), mon: SV('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'), rep: SV('<path d="M5 20V10M12 20V4M19 20v-7"/>'), set: SV('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'), ok: SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), warn: SV('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.1"/>'), clock: SV('<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.5"/>'), clip: SV('<path d="M8 12.5l6.5-6.5a3 3 0 0 1 4.2 4.2L10 18.9a5 5 0 0 1-7-7l8-8"/>'), pdf: SV('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>'), edit: SV('<path d="M4 20h4L19 9l-4-4L4 16z"/>'), mosque: SV('<path d="M12 3c-2.5 2-4 3.5-4 6h8c0-2.5-1.5-4-4-6zM5 21V12h14v9M9 21v-4a3 3 0 0 1 6 0v4"/>'), book: SV('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/>'), wifi: SV('<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5v.1"/>') };
  const kIc = k => { const cf = cfg(k); return cf.logo ? `<img class="lg" src="${esc(cf.logo)}" width="44" height="44" alt="">` : (cf.e === KINDS[k].e ? (LI[{ mosque: 'mosque', madrasa: 'book', wifi: 'wifi' }[k]] || `<span class="fme">${esc(cf.e)}</span>`) : `<span class="fme">${esc(cf.e)}</span>`); };
  // ---------- মূল ভিউ ----------
  const TABS = [['dash', 'ড্যাশবোর্ড'], ['tx', 'লেনদেন'], ['ppl', 'ব্যক্তি'], ['mon', 'মাসিক'], ['rep', 'রিপোর্ট'], ['set', 'সেটিংস']];
  function view(r) {
    const k = r.a; S.fmk = k; if (!KINDS[k]) return `<div class="empty"><b>ফান্ড পাওয়া যায়নি</b><a class="btn pri" href="#/home">হোমে যান</a></div>`;
    const cf = cfg(k), tab = r.b || 'dash', K = KINDS[k];
    const mtx = inMonth(FM[k].tx, S.month), mIn = sum(mtx.filter(t => t.type === 'in')), mOut = sum(mtx.filter(t => t.type === 'out'));
    const hero = `<div class="fmh2 ${k}"><span class="fmhb">${kIc(k)}</span><div class="fmhm"><small>বর্তমান ব্যালেন্স</small><b class="${bal(k) < 0 ? 'neg' : ''}">${tk(bal(k))}</b></div></div><div class="fmchips"><em class="i">জমা ${tk(mIn)}</em><em class="e">খরচ ${tk(mOut)}</em><em>${toBn(mtx.length)}টি লেনদেন</em></div>`;
    const tabs = `<div class="fmtabs2" role="tablist">${TABS.map(([t, l]) => `<a href="#/fm/${k}/${t}" role="tab" class="${tab === t ? 'on' : ''}"${tab === t ? ' aria-selected="true"' : ''}>${LI[t]}<span>${(K.bill && t === 'mon' ? 'মাসিক বিল' : l).replace('ব্যক্তি', K.per.split('/')[0])}</span></a>`).join('')}</div>`;
    let body = '';
    if (!S.fmReady) body = '<div class="skel"></div><div class="skel"></div>';
    else if (tab === 'dash') body = dash(k); else if (tab === 'tx') body = txTab(k); else if (tab === 'ppl') body = pplTab(k); else if (tab === 'mon') body = K.bill ? billTab(k) : monTab(k); else if (tab === 'rep') body = repTab(k); else if (tab === 'set') body = setTab(k); else if (tab === 'person') body = personPage(k, r.c);
    return `<div class="fmroot" style="--fa:${cf.c1};--fb:${cf.c2};--fbg:${cf.bg}">${hero}${tabs}${body}</div>`;
  }
  function chartBlock(k, m, rng) {
    const t = S.fmct === 'in' ? 'in' : 'out'; const l = FM[k].tx.filter(x => x.type === t && rng(x.date)); const g = {}; l.forEach(x => { g[x.cat || 'অন্যান্য'] = (g[x.cat || 'অন্যান্য'] || 0) + (+x.amt || 0); });
    const arr = Object.entries(g).sort((a, b) => b[1] - a[1]), total = sum(arr, x => x[1]);
    const legend = arr.map(([n, v]) => { const i = catInfo(k, n, t); return `<div class="crow">${cicE(esc(i.e), i.c)}<span class="cm"><b>${esc(n)}</b><small>${toBn(Math.round(v / total * 100))}%</small></span><span class="ca">${tk(v)}</span></div>`; }).join('');
    return `<section class="hcard sec"><div class="tabs3">${[['out', 'খরচ'], ['in', cfg(k).name === '' ? 'জমা' : 'জমা/আয়']].map(([v, l]) => `<button data-act="fm-ct" data-k="${k}" data-v="${v}" class="${t === v ? 'on' : ''}">${l}</button>`).join('')}</div>${total ? donut(arr, total, t === 'in' ? 'মোট জমা' : 'মোট খরচ', tk(total), 'fm', n => catInfo(k, n, t)) + legend : `<div class="cempty"><i></i><span>এই মাসে কোনো ${t === 'in' ? 'জমা' : 'খরচ'} নেই</span></div>`}</section>`;
  }
  function dash(k) {
    const m = S.month, cf = cfg(k), tx = inMonth(FM[k].tx, m), inc = sum(tx.filter(t => t.type === 'in')), out = sum(tx.filter(t => t.type === 'out'));
    const act = FM[k].ppl.filter(p => p.active !== false && +p.monthly > 0), np = act.filter(p => status(k, p, m) === 'paid').length, nu = act.filter(p => status(k, p, m) === 'unpaid').length, ne = act.length;
    const W = {
      bal: () => `<section class="fmcard accl"><h2>অ্যাকাউন্ট অনুযায়ী ব্যালেন্স</h2>${accAll(k).map(a => { const v = accBal(k, a); return `<div class="arow"><span class="dot" style="background:${a.c || 'var(--fa)'}"></span><b>${esc(a.name)}</b><span class="av ${v < 0 ? 'neg' : ''}">${v < 0 ? LI.warn : ''}${tk(v)}</span></div>`; }).join('')}</section>`,
      bill: () => billCard(k, m, false),
      coll: () => `<div class="fmtile i"><span>মোট কালেকশন</span><b>${tk(inc)}</b></div>`, inc: () => `<div class="fmtile i"><span>মোট আয়</span><b>${tk(inc)}</b></div>`,
      exp: () => `<div class="fmtile e"><span>মোট খরচ</span><b>${tk(out)}</b></div>`, cnt: () => `<div class="fmtile"><span>মোট লেনদেন</span><b>${toBn(tx.length)}টি</b></div>`,
      due: () => `<a class="fmcard" href="#/fm/${k}/mon"><h2>পাওনা/বকেয়া</h2><b class="big exp">${tk(dues(k, m))}</b><small>${ne ? toBn(nu) + ' জন বকেয়া · ' + toBn(np) + ' জন পরিশোধ' : 'মাসিক চাঁদা নির্ধারিত নেই'}</small></a>`,
      stu: () => `<a class="fmcard" href="#/fm/${k}/mon"><h2>শিক্ষার্থী কালেকশন</h2><div class="cmpr"><div><span>নির্ধারিত</span><b>${tk(sum(act, p => p.monthly))}</b></div><div><span>আদায়</span><b>${tk(sum(act, p => Math.min(+p.monthly, paidFor(k, p.id, m))))}</b></div></div><small>${toBn(ne)} জনের মধ্যে ${toBn(np)} জন পরিশোধ, ${toBn(nu)} জন বকেয়া</small></a>`,
      status: () => { const net = inc - out, b = bal(k); return `<section class="fmcard"><h2>ফান্ড স্ট্যাটাস</h2><b class="big ${net >= 0 ? 'inc' : 'exp'}">${net >= 0 ? '✓ উদ্বৃত্ত ' : '⚠ ঘাটতি '}${tk(Math.abs(net))}</b><small>এই মাসের আয়-ব্যয় · ${b >= 0 ? 'ফান্ডের অবস্থা স্বাভাবিক' : 'ফান্ড ঋণাত্মক — সতর্ক হোন'}</small></section>`; },
      recent: () => { const l = items(k).sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts).slice(0, 5); let pd = ''; return `<section class="sec"><div class="h-row"><h2>সাম্প্রতিক লেনদেন</h2><a class="lnk" href="#/fm/${k}/tx">সব দেখুন</a></div><div class="rows">${l.length ? l.map(i => { const h = i.date !== pd ? `<div class="dgrp">${dgl(i.date)}</div>` : ''; pd = i.date; return h + row(k, i); }).join('') : '<div class="cempty"><i></i><span>এখনো কোনো লেনদেন নেই</span></div>'}</div></section>`; },
      chart: () => chartBlock(k, m, d => d.slice(0, 7) === m),
    };
    const TILE = ['coll', 'inc', 'exp', 'cnt']; let out2 = '', buf = '';
    const flush = () => { if (buf) out2 += `<div class="fmtiles">${buf}</div>`; buf = ''; };
    cf.widgets.filter(w => w.on).forEach(w => { if (TILE.includes(w.id)) buf += W[w.id](); else { flush(); out2 += W[w.id](); } }); flush();
    return `${monthbar(m, 'month')}${out2 || '<div class="empty2"><b>কোনো উইজেট চালু নেই</b><small>সেটিংস থেকে চালু করুন</small></div>'}`;
  }
  // লেনদেন
  function filtered(k) {
    let l = items(k); const rng = S.fmrng || 'month';
    if (rng === 'month') l = l.filter(i => i.date.slice(0, 7) === S.month); else if (rng === 'custom') l = l.filter(i => (!S.fmfrom || i.date >= S.fmfrom) && (!S.fmto || i.date <= S.fmto));
    const t = S.fmt || 'all'; if (t === 'in' || t === 'out') l = l.filter(i => i.type === t); else if (t === 'xf') l = l.filter(i => i.k === 'ft');
    if (S.fmcat) l = l.filter(i => i.cat === S.fmcat); if (S.fmwho) l = l.filter(i => i.k === 'tx' && FM[k].tx.find(x => x.id === i.id)?.who === S.fmwho);
    if (S.fmq) { const q = S.fmq.trim().toLowerCase(); l = l.filter(i => (i.title + ' ' + i.sub.join(' ') + ' ' + i.cat + ' ' + i.who + ' ' + i.note + ' ' + i.amt + ' ' + i.date + ' ' + dateText(i.date)).toLowerCase().includes(q)); }
    return l.sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  }
  function listHtml(k) {
    const l = filtered(k); if (!l.length) return `<div class="rows">${empty(S.fmq || S.fmcat || S.fmwho ? 'কিছু পাওয়া যায়নি' : 'এখনো কোনো হিসাব নেই', k)}</div>`;
    const g = {}; l.forEach(i => (g[i.date] ||= []).push(i));
    return Object.keys(g).sort((a, b) => b.localeCompare(a)).map(d => `<div class="day">${esc(dateText(d))}</div><div class="rows">${g[d].map(i => row(k, i)).join('')}</div>`).join('');
  }
  const sel = (id, cur, opts) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  function txTab(k) {
    const rng = S.fmrng || 'month', l = filtered(k), inc = sum(l.filter(i => i.type === 'in')), out = sum(l.filter(i => i.type === 'out'));
    return `${rng === 'month' ? monthbar(S.month, 'month') : ''}<div class="chips">${[['all', 'সব'], ['in', 'জমা'], ['out', 'খরচ'], ['xf', 'ট্রান্সফার']].map(([v, t]) => `<button data-act="fm-t" data-v="${v}" class="${(S.fmt || 'all') === v ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="total"><span>জমা <b class="inc">${tk(inc)}</b></span><span>খরচ <b class="exp">${tk(out)}</b></span></div>
    <input class="search" id="fmq" type="search" placeholder="নাম, খাত, টাকা, নোট বা তারিখ খুঁজুন" value="${esc(S.fmq || '')}" autocomplete="off">
    <div class="fgrid">${sel('fmcat', S.fmcat || '', [['', 'সব খাত'], ...[...new Set([...cfg(k).cats.map(x => x.name), ...FM[k].tx.map(t => t.cat).filter(Boolean)])].map(x => [x, x])])}${sel('fmwho', S.fmwho || '', [['', 'সব ব্যক্তি'], ...FM[k].ppl.map(p => [p.id, p.name])])}${sel('fmrng', rng, [['month', 'এই মাস'], ['all', 'সব সময়'], ['custom', 'তারিখ বেছে']])}</div>
    ${rng === 'custom' ? `<div class="fgrid"><label>থেকে<input id="fmfrom" type="date" value="${S.fmfrom || ''}"></label><label>পর্যন্ত<input id="fmto" type="date" value="${S.fmto || ''}"></label></div>` : ''}<div id="fmlist">${listHtml(k)}</div>`;
  }
  // ব্যক্তি
  const pavh = (p, big) => `<span class="pav${big ? ' big' : ''}" style="background:${c.hue(p.name)}">${esc(p.e || first(p.name))}</span>`;
  function pplTab(k) {
    const K = KINDS[k], q = (S.fmpq || '').trim().toLowerCase(); let l = FM[k].ppl.slice();
    if (S.fmpa === 'act') l = l.filter(p => p.active !== false); else if (S.fmpa === 'off') l = l.filter(p => p.active === false);
    if (q) l = l.filter(p => [p.name, p.guardian, p.phone, p.cls, p.sid, p.addr, p.note].join(' ').toLowerCase().includes(q));
    l.sort((a, b) => a.name.localeCompare(b.name, 'bn'));
    return `<div class="chips">${[['all', 'সব'], ['act', 'সক্রিয়'], ['off', 'নিষ্ক্রিয়']].map(([v, t]) => `<button data-act="fm-pa" data-v="${v}" class="${(S.fmpa || 'all') === v ? 'on' : ''}">${t}</button>`).join('')}</div>
    <input class="search" id="fmpq" type="search" placeholder="নাম, মোবাইল ইত্যাদি খুঁজুন" value="${esc(S.fmpq || '')}" autocomplete="off"><div id="fmplist">${pplList(k, l)}</div>`;
  }
  const pplList = (k, l) => { const K = KINDS[k]; return l.length ? `<div class="rows">${l.map(p => `<a class="lrow" href="#/fm/${k}/person/${p.id}">${pavh(p)}<span class="rm"><b>${esc(p.name)}${p.active === false ? ' <span class="tag hid">নিষ্ক্রিয়</span>' : ''}</b><small>${[p.guardian && 'অভিভাবক: ' + p.guardian, p.cls, p.phone].filter(Boolean).map(esc).join(' · ') || '—'}</small></span><span class="amt">${+p.monthly ? tk(p.monthly) + '<small style="display:block;font-size:12px;color:var(--mut)">মাসিক</small>' : ''}</span></a>`).join('')}</div>` : `<div class="rows"><div class="empty2"><b>এখনো কেউ নেই</b><div class="eb"><button class="b" data-act="fm-pnew" data-k="${k}">＋ ${K.pn}</button></div></div></div>`; };
  function personPage(k, id) {
    const p = person(k, id); if (!p) return `<div class="empty"><b>ব্যক্তিকে পাওয়া যায়নি</b></div>`;
    const y = S.fmy || S.month.slice(0, 4), td = todayStr(), cm = td.slice(0, 7), e = +p.monthly || 0;
    const ptx = FM[k].tx.filter(t => t.type === 'in' && t.who === id), tot = sum(ptx), last = ptx.map(t => t.date).sort().pop();
    let nPaid = 0, nDue = 0;
    const rows = Array.from({ length: 12 }, (_, i) => {
      const mon = y + '-' + pad(i + 1), st = status(k, p, mon), pd = paidFor(k, id, mon), past = mon <= cm;
      const kind = st === 'paid' ? 'ok' : (e > 0 && past && st !== 'none') ? 'due' : 'fut'; if (st === 'paid') nPaid++; else if (kind === 'due') nDue++;
      const badge = kind === 'ok' ? LI.ok : kind === 'due' ? LI.warn : LI.clock;
      const right = pd ? `<span class="amt inc">${tk(pd)}</span>` : kind === 'due' ? '<span class="dchip">বকেয়া</span>' : '<span class="amt">—</span>';
      const bar = st === 'part' && e ? `<i class="pbar"><u style="width:${Math.min(100, Math.round(pd / e * 100))}%"></u></i>` : '';
      return `<button class="row mrow ${kind}" data-act="fm-collect" data-k="${k}" data-p="${id}" data-m="${mon}"><span class="mbd ${kind}">${badge}</span><span class="rm"><b>${MONTHS[i]} ${toBn(y)}</b><small>${e ? 'নির্ধারিত ' + tk(e) : SL[st][1]}</small>${bar}</span><span class="mr">${right}</span></button>`;
    }).join('');
    const info = [p.guardian && 'অভিভাবক: ' + p.guardian, p.cls && 'ক্লাস: ' + p.cls, p.sid && 'আইডি: ' + p.sid, p.phone, p.addr, p.note].filter(Boolean).map(esc).join(' · ');
    return `<section class="fmcard pcard"><div class="lt">${pavh(p, true)}<div><b class="pnm">${esc(p.name)}</b>${info ? `<small>${info}</small>` : ''}</div></div><p class="ptot">মোট দিয়েছেন <b>${tk(tot)}</b></p>
    <div class="pst"><div><b>${toBn(nPaid)}</b><span>পরিশোধিত মাস</span></div>${e ? `<div><b class="${nDue ? 'exp' : ''}">${toBn(nDue)}</b><span>বকেয়া মাস</span></div>` : ''}${last ? `<div><b>${esc(dateText(last))}</b><span>শেষ পরিশোধ</span></div>` : ''}</div>
    <div class="pbt"><button class="btn ghost" data-act="fm-pedit" data-k="${k}" data-id="${id}">${LI.edit}সম্পাদনা</button><button class="btn pri" data-act="fm-pstmt" data-k="${k}" data-id="${id}">${LI.pdf}স্টেটমেন্ট PDF</button></div></section>
    <div class="monthbar mb-s"><button data-act="fm-yr" data-d="-1" aria-label="আগের বছর">‹</button><label class="mlabel"><span>${toBn(y)}</span></label><button data-act="fm-yr" data-d="1" aria-label="পরের বছর">›</button></div>
    ${e ? `<p class="ysum">এ বছর: ${toBn(nPaid)} মাস পরিশোধ · ${toBn(nDue)} মাস বকেয়া</p>` : ''}<div class="rows">${rows}</div>`;
  }
  // মাসিক
  function monTab(k) {
    const m = S.month, act = FM[k].ppl.filter(p => p.active !== false && (+p.monthly > 0 || paidFor(k, p.id, m) > 0)).sort((a, b) => a.name.localeCompare(b.name, 'bn'));
    const ex = sum(act, p => p.monthly);
    const cnt = { paid: 0, part: 0, unpaid: 0 }; act.forEach(p => { const s = status(k, p, m); if (cnt[s] !== undefined) cnt[s]++; });
    return `${monthbar(m, 'month')}<div class="lstat"><div><span>🟢 পরিশোধ</span><b>${toBn(cnt.paid)}</b></div><div><span>🟡 আংশিক</span><b>${toBn(cnt.part)}</b></div><div><span>🔴 বকেয়া</span><b>${toBn(cnt.unpaid)}</b></div></div>
    <div class="total"><span>নির্ধারিত <b>${tk(ex)}</b></span><span>বকেয়া <b class="exp">${tk(dues(k, m))}</b></span></div>
    ${cnt.unpaid + cnt.part ? `<button class="btn ghost wide" data-act="fm-share-due" data-k="${k}" data-m="${m}" style="margin:8px 0">📤 বাকিদের তালিকা শেয়ার করুন</button>` : ''}
    ${act.length ? `<div class="rows">${act.map(p => { const st = status(k, p, m), pd = paidFor(k, p.id, m); return `<button class="row" data-act="fm-collect" data-k="${k}" data-p="${p.id}" data-m="${m}">${pavh(p)}<span class="rm"><b>${esc(p.name)}</b><small>${SL[st][0]} ${SL[st][1]} · নির্ধারিত ${tk(p.monthly || 0)}</small></span><span class="amt ${pd ? 'inc' : 'exp'}">${tk(pd)}</span></button>`; }).join('')}</div>` : `<div class="rows"><div class="empty2"><b>মাসিক পরিমাণসহ কোনো ব্যক্তি নেই</b><small>ব্যক্তি যোগ করার সময় "মাসিক পরিমাণ" দিন</small></div></div>`}`;
  }
  // রিপোর্ট
  function range(k) {
    const f = S.fr || { p: cfg(k).rp, d: todayStr() }; const d = f.d || todayStr(); let a, b, lab;
    if (f.p === 'day') { a = b = d; lab = dateText(d); }
    else if (f.p === 'week') { const dt = new Date(d + 'T00:00:00'), dow = (dt.getDay() + 1) % 7; const s = new Date(dt); s.setDate(dt.getDate() - dow); const e = new Date(s); e.setDate(s.getDate() + 6); const iso = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; a = iso(s); b = iso(e); lab = dateText(a) + ' — ' + dateText(b); }
    else if (f.p === 'month') { a = S.month + '-01'; b = S.month + '-31'; lab = monthLabel(S.month); }
    else if (f.p === 'year') { const y = S.fmy || S.month.slice(0, 4); a = y + '-01-01'; b = y + '-12-31'; lab = toBn(y); }
    else { a = f.from || '0000-00-00'; b = f.to || '9999-99-99'; lab = (f.from ? dateText(f.from) : 'শুরু') + ' — ' + (f.to ? dateText(f.to) : 'আজ'); }
    return { f, a, b, lab, test: x => x >= a && x <= b };
  }
  const bars = (arr, pr) => arr.map(([n, v, e, col]) => `<div class="crow">${cicE(esc(e), col)}<span class="cm"><b>${esc(n)}</b><small>${pr ? toBn(Math.round(v / pr * 100)) + '%' : ''}</small><i class="bar"><u style="width:${Math.max(2, pr ? v / pr * 100 : 0)}%;background:${col}"></u></i></span><span class="ca">${tk(v)}</span></div>`).join('');
  function catAgg(k, t, test) { const g = {}; FM[k].tx.forEach(x => { if (x.type === t && test(x.date)) g[x.cat || 'অন্যান্য'] = (g[x.cat || 'অন্যান্য'] || 0) + (+x.amt || 0); }); const arr = Object.entries(g).sort((a, b) => b[1] - a[1]).map(([n, v]) => { const i = catInfo(k, n, t); return [n, v, i.e, i.c]; }); return { arr, total: sum(arr, x => x[1]) }; }
  function repTab(k) {
    const R = range(k), f = R.f; const y = S.fmy || S.month.slice(0, 4);
    const ctl = f.p === 'day' || f.p === 'week' ? `<input id="frd" type="date" value="${f.d || todayStr()}" style="margin-bottom:8px">` : f.p === 'month' ? monthbar(S.month, 'month') : f.p === 'year' ? `<div class="monthbar"><button data-act="fm-yr" data-d="-1">‹</button><label class="mlabel"><span>${toBn(y)}</span></label><button data-act="fm-yr" data-d="1">›</button></div>` : `<div class="fgrid"><label>থেকে<input id="frf" type="date" value="${f.from || ''}"></label><label>পর্যন্ত<input id="frt" type="date" value="${f.to || ''}"></label></div>`;
    const ci = catAgg(k, 'in', R.test), co = catAgg(k, 'out', R.test), inT = ci.total, outT = co.total;
    const who = {}; FM[k].tx.forEach(x => { if (x.type === 'in' && x.who && R.test(x.date)) who[x.who] = (who[x.who] || 0) + (+x.amt || 0); });
    const wl = Object.entries(who).sort((a, b) => b[1] - a[1]).map(([id, v]) => { const p = person(k, id); return [p ? p.name : '—', v, p?.e || first(p?.name), c.hue(p?.name || '')]; });
    const yy = S.fmy || S.month.slice(0, 4); const months = Array.from({ length: 12 }, (_, i) => { const mon = yy + '-' + pad(i + 1), t = inMonth(FM[k].tx, mon); return [MONTHS[i], sum(t.filter(x => x.type === 'in')), sum(t.filter(x => x.type === 'out'))]; });
    const all = [...new Set(FM[k].tx.map(t => t.date.slice(0, 7)))].sort(); let run = sum(accAll(k), a => a.open || 0); const balRows = all.map(mon => { const t = inMonth(FM[k].tx, mon); const net = sum(t.filter(x => x.type === 'in')) - sum(t.filter(x => x.type === 'out')); run += net; return [mon, net, run]; });
    return (c.repCard ? c.repCard('fm_' + k) : '') + `<div class="chips">${PERIODS.map(([v, l]) => `<button data-act="fm-rp" data-v="${v}" class="${f.p === v ? 'on' : ''}">${l}</button>`).join('')}</div>${ctl}
    <section class="fmcard"><h2>${esc(R.lab)}</h2><div class="cmpr"><div><span>মোট জমা</span><b class="inc">${tk(inT)}</b></div><div><span>মোট খরচ</span><b class="exp">${tk(outT)}</b></div></div><small>নিট: ${tk(inT - outT)}</small></section>
    <section class="hcard sec"><h2>জমার রিপোর্ট (খাত অনুযায়ী)</h2>${donut(ci.arr.map(x => [x[0], x[1]]), inT, 'মোট জমা', tk(inT), 'fm', n => catInfo(k, n, 'in'))}${bars(ci.arr, inT) || empty('কিছু নেই')}</section>
    <section class="hcard sec"><h2>খরচের রিপোর্ট (খাত অনুযায়ী)</h2>${donut(co.arr.map(x => [x[0], x[1]]), outT, 'মোট খরচ', tk(outT), 'fm', n => catInfo(k, n, 'out'))}${bars(co.arr, outT) || empty('কিছু নেই')}</section>
    <section class="fmcard"><h2>${KINDS[k].per.split('/')[0]} রিপোর্ট — কে কত দিয়েছেন</h2>${bars(wl, sum(wl, x => x[1])) || '<small>এই সময়ে কোনো ব্যক্তিভিত্তিক জমা নেই</small>'}</section>
    <section class="fmcard"><h2>মাসভিত্তিক কালেকশন — ${toBn(yy)}</h2><table class="rt"><tr><th>মাস</th><th>জমা</th><th>খরচ</th></tr>${months.map(x => `<tr><td>${x[0]}</td><td class="inc">${tk(x[1])}</td><td class="exp">${tk(x[2])}</td></tr>`).join('')}</table><div class="monthbar"><button data-act="fm-yr" data-d="-1">‹</button><label class="mlabel"><span>${toBn(yy)}</span></label><button data-act="fm-yr" data-d="1">›</button></div></section>
    <section class="fmcard"><h2>ব্যালেন্স রিপোর্ট (শুরু থেকে বর্তমান)</h2><table class="rt"><tr><th>মাস</th><th>নিট</th><th>ব্যালেন্স</th></tr>${balRows.map(x => `<tr><td>${monthLabel(x[0])}</td><td class="${x[1] >= 0 ? 'inc' : 'exp'}">${tk(x[1])}</td><td>${tk(x[2])}</td></tr>`).join('') || '<tr><td colspan="3">কিছু নেই</td></tr>'}<tr class="tt"><td>বর্তমান</td><td></td><td>${tk(bal(k))}</td></tr></table></section>`;
  }
  // সেটিংস
  function setTab(k) {
    const cf = cfg(k), K = KINDS[k]; const cats = t => cf.cats.filter(x => x.type === t);
    const cl = (t, title) => { const a = cats(t); return `<h3 class="hn2">${title}</h3><div class="rows">${a.map((x, i) => `<div class="srow${x.h ? ' dim' : ''}">${cicE(esc(x.e), x.c)}<b data-act="fm-cedit" data-k="${k}" data-id="${esc(x.id)}" style="cursor:pointer">${esc(x.name)}${x.h ? ' <span class="tag hid">লুকানো</span>' : ''}</b><button data-act="fm-cmv" data-k="${k}" data-id="${esc(x.id)}" data-d="-1" ${i ? '' : 'disabled'}>▲</button><button data-act="fm-cmv" data-k="${k}" data-id="${esc(x.id)}" data-d="1" ${i < a.length - 1 ? '' : 'disabled'}>▼</button><button data-act="fm-chide" data-k="${k}" data-id="${esc(x.id)}">${x.h ? '👁' : '🙈'}</button></div>`).join('')}</div><button class="btn ghost" data-act="fm-cnew" data-k="${k}" data-t="${t}">＋ নতুন ${t === 'in' ? 'জমার' : 'খরচের'} খাত</button>`; };
    return `<section class="card"><h2>ফান্ডের পরিচয়</h2><div class="lgprev">${cf.logo ? `<img class="lg" src="${esc(cf.logo)}" width="56" height="56" alt="">` : `<span class="fme" style="font-size:40px">${esc(cf.e)}</span>`}<b style="font-size:19px">${esc(cf.name)}</b></div>
    <label for="fmn">ফান্ডের নাম</label><input id="fmn" value="${esc(cf.name)}" maxlength="30"><label for="fme">ইমোজি (ফোনের কীবোর্ড থেকে লিখুন/পেস্ট করুন)</label><input id="fme" class="emi" value="${esc(cf.e)}">
    <button class="btn ghost" data-act="fm-logo" data-k="${k}">ফান্ডের লোগো বাছুন</button>${cf.logo ? `<button class="btn ghost" data-act="fm-logo-clear" data-k="${k}">লোগো সরান</button>` : ''}<input id="fmlogo" type="file" accept="image/*" hidden>
    <div class="fsrow"><label for="fmc1">প্রাইমারি রং</label><input id="fmc1" type="color" value="${cf.c1}"></div><div class="fsrow"><label for="fmc2">সেকেন্ডারি রং</label><input id="fmc2" type="color" value="${cf.c2}"></div>
    <label>ব্যাকগ্রাউন্ড</label><div class="swrow">${BGS[k].map(b => `<button type="button" data-act="fm-bg" data-k="${k}" data-v="${b}" class="${cf.bg === b ? 'on' : ''}" style="background:${b};border:1.5px solid var(--line)"></button>`).join('')}<label class="swc">🎨<input id="fmbg" type="color" value="${cf.bg}"></label></div></section>
    <section class="card"><h2>খাত (ইমোজি, রং, ক্রম)</h2>${cl('in', 'জমা / আয়ের খাত')}${cl('out', 'খরচের খাত')}</section>
    <section class="card"><h2>অ্যাকাউন্ট</h2><div class="rows">${accAll(k).map(a => `<button class="row${a.h ? ' dim' : ''}" data-act="fm-aedit" data-k="${k}" data-id="${esc(a.id)}">${cicE(esc(a.e), a.c)}<span class="rm"><b>${esc(a.name)}${a.h ? ' <span class="tag hid">লুকানো</span>' : ''}</b><small>শুরুর ব্যালেন্স ${tk(+a.open || 0)}</small></span><span class="amt">${tk(accBal(k, a))}</span></button>`).join('')}</div><button class="btn ghost" data-act="fm-anew" data-k="${k}">＋ নতুন অ্যাকাউন্ট</button><button class="btn ghost" data-act="fm-ft" data-k="${k}" data-from="${k}:${accAll(k)[0] ? accAll(k)[0].id : ''}">🔁 অন্য ফান্ডে ট্রান্সফার / ধার</button><button class="btn ghost" data-act="fm-loans" data-k="${k}">📒 ধারের হিসাব দেখুন</button></section>
    <section class="card"><h2>💲 ফি-এর হার</h2><p class="sub">যেমন: মাসিক ফি, তানজিম ফি, ভর্তি ফি — একবার ঠিক করলে জমার ফর্মে এক ট্যাপে টাকা বসবে।</p><button class="btn ghost" data-act="fm-rates" data-k="${k}">হার ঠিক করুন${Object.keys(cf.rates || {}).length ? ' (' + toBn(Object.keys(cf.rates).length) + 'টি ঠিক আছে)' : ''}</button></section>
    <section class="card"><h2>ড্যাশবোর্ড উইজেট</h2>${cf.widgets.map((w, i) => `<div class="srow"><b>${WL[w.id]}</b><button data-act="fm-wmv" data-k="${k}" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'}>▲</button><button data-act="fm-wmv" data-k="${k}" data-i="${i}" data-d="1" ${i < cf.widgets.length - 1 ? '' : 'disabled'}>▼</button><button data-act="fm-wtg" data-k="${k}" data-i="${i}" class="${w.on ? 'on' : ''}">${w.on ? 'দেখাচ্ছে' : 'লুকানো'}</button></div>`).join('')}</section>
    <section class="card"><h2>${K.per.split('/')[0]}-এর তথ্যের ঘর</h2><p class="sub">নাম সবসময় থাকবে। বাকিগুলো চালু/বন্ধ করুন।</p>${K.fields.map(f => `<div class="srow"><b>${FL[f]}</b><button data-act="fm-ftg" data-k="${k}" data-f="${f}" class="${cf.fields.includes(f) ? 'on' : ''}">${cf.fields.includes(f) ? 'চালু' : 'বন্ধ'}</button></div>`).join('')}</section>
    <section class="card"><h2>রিপোর্ট অপশন</h2><label>ডিফল্ট রিপোর্ট সময়</label><div class="seg wrap">${PERIODS.map(([v, l]) => `<button data-act="fm-rpd" data-k="${k}" data-v="${v}" class="${cf.rp === v ? 'on' : ''}">${l}</button>`).join('')}</div></section>`;
  }
  // ---------- ফর্ম ----------
  const catOpts = (k, t, cur) => { const o = cfg(k).cats.filter(x => x.type === t && (!x.h || x.name === cur)).map(x => ({ v: x.name, l: x.name, e: x.e, c: x.c })); if (cur && !o.some(x => x.v === cur)) { const i = catInfo(k, cur, t); o.push({ v: cur, l: cur, e: i.e, c: i.c }); } return o; };
  const accOpts = (k, cur) => { const o = accVis(k).map(a => ({ v: a.id, l: a.e + ' ' + a.name })); if (cur && !o.some(x => x.v === cur)) { const a = accAll(k).find(x => x.id === cur); if (a) o.push({ v: a.id, l: a.e + ' ' + a.name }); } return o; };
  const monOpts = () => { const out = [{ v: '', l: '— তারিখের মাস —' }]; const base = todayStr().slice(0, 7); for (let i = -18; i <= 6; i++) { const m = shiftMonth(base, i); out.push({ v: m, l: monthLabel(m) }); } return out.reverse().sort((a, b) => a.v ? (b.v ? b.v.localeCompare(a.v) : -1) : 1); };
  const rateChips = (k, cat) => { const R = cfg(k).rates || {}, ks = cat && R[cat] ? [cat] : Object.keys(R).filter(x => +R[x] > 0); return ks.length ? [{ type: 'fill', target: 'amt', options: ks.map(x => [String(+R[x]), `💲 ${x} ${tk(+R[x])}`]) }] : []; };
  function ratesForm(k) {
    const ins = cfg(k).cats.filter(x => x.type === 'in' && !x.h); const R = cfg(k).rates || {};
    formSheet({ title: '💲 ফি-এর হার (একবার ঠিক করুন)', zeroOk: true, saveLabel: 'সংরক্ষণ করুন', values: Object.fromEntries(ins.map((c, i) => ['r' + i, R[c.name] || ''])),
      fields: () => [...ins.map((c, i) => ({ k: 'r' + i, label: c.e + ' ' + c.name, type: 'money', ph: 'হার নেই' }))],
      onSave: async o => { const rates = {}; ins.forEach((c, i) => { if (+o['r' + i] > 0) rates[c.name] = +o['r' + i]; }); await saveCfg(k, { rates }); toast('হার সংরক্ষিত'); } });
  }
  function memInfo(k, p, m, t) {
    const e = +p.monthly || 0, self = t && t.type === 'in' && t.who === p.id && bAcc(t) && (t.for || t.date.slice(0, 7)) === m ? (+t.amt || 0) : 0;
    const pd = Math.max(0, bPaid(k, p.id, m) - self); return { e, pd, due: e > 0 ? Math.max(0, e - pd) : 0 };
  }
  function wifiFields(k, v, t, base) {
    const typeSeg = { k: 'type', type: 'seg', options: [{ v: 'in', l: '🟢 জমা' }, { v: 'out', l: '🔴 খরচ' }] }, isIn = v.type === 'in';
    const accF = { k: 'acc', label: 'অ্যাকাউন্ট', type: 'select', options: accOpts(k, base?.acc), adv: true }, dateF = { k: 'date', label: 'তারিখ', type: 'datep', req: true };
    if (!isIn) return [typeSeg, { k: 'amt', label: 'পরিমাণ (টাকা)', type: 'money', big: true, req: true, ph: '০' }, { k: 'cat', label: 'খাত (কিসে খরচ)', type: 'cats', options: [{ v: '', l: '—' }, ...catOpts(k, 'out', v.cat)] }, dateF, { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text' }, { ...photoField(P(k) + 'att', t?.id, t?.att), adv: true }, accF];
    const act = FM[k].ppl.filter(x => x.active !== false || x.id === v.who).sort((a, b) => a.name.localeCompare(b.name, 'bn')), p = v.who ? person(k, v.who) : null, cm = todayStr().slice(0, 7), m = v.for || (v.date || todayStr()).slice(0, 7);
    let marks = {}, chips = [], note = '', fills = [];
    if (!act.length) note = `<div class="mst empty"><b>এখনও কোনো সদস্য নেই</b><small>আগে “সদস্য” তালিকায় সদস্যদের নাম ও মাসিক পরিমাণ যোগ করুন, তারপর এখানে নাম বেছে জমা দিন।</small></div>`;
    else if (!p) note = `<div class="mst empty"><small>সদস্য বাছাই করলে তার মাসিক পরিমাণ, এ মাসে কত দিয়েছে ও কত বকেয়া — সব এখানে দেখা যাবে। সদস্য ছাড়া জমা (যেমন সেটআপ চাঁদা) হলে নিচে খাত বাছুন।</small></div>`;
    else {
      const I = memInfo(k, p, m, t), cd = p.createdAt ? new Date(p.createdAt) : null, from = [shiftMonth(cm, -11), cd ? cd.getFullYear() + '-' + pad(cd.getMonth() + 1) : ''].sort().pop();
      if (I.e > 0) for (let mm = from; mm <= cm; mm = shiftMonth(mm, 1)) { const x = memInfo(k, p, mm, t); marks[mm] = x.due > 0 ? 'due' : 'ok'; if (x.due > 0 && mm !== m) chips.push({ m: mm, d: x.due }); }
      const stc = I.e > 0 ? (I.pd >= I.e ? ['পরিশোধ', 'ok'] : I.pd > 0 ? ['আংশিক', 'part'] : ['বকেয়া', 'due']) : I.pd > 0 ? ['জমা আছে', 'ok'] : ['', ''];
      note = `<div class="mst"><div class="mh"><span class="mav">${esc(p.e || '👤')}</span><div><b>${esc(p.name)}</b><small>${I.e > 0 ? 'মাসিক ' + tk(I.e) : 'মাসিক পরিমাণ ঠিক করা নেই'} · ${monthLabel(m)}</small></div>${stc[0] ? `<span class="mpl ${stc[1]}">${stc[0]}</span>` : ''}</div>
      <div class="m3"><div><span>নির্ধারিত</span><b>${I.e > 0 ? tk(I.e) : '—'}</b></div><div><span>এ মাসে দিয়েছে</span><b class="inc">${tk(I.pd)}</b></div><div><span>বকেয়া</span><b class="${I.due > 0 ? 'exp' : 'inc'}">${I.e > 0 ? (I.due > 0 ? tk(I.due) : 'নেই ✓') : '—'}</b></div></div>
      ${chips.length ? `<div class="mdue"><small>অন্য মাসের বকেয়া — ট্যাপ করলে সেই মাস বাছাই হবে</small><div>${chips.reverse().slice(0, 6).map(c => `<button type="button" data-setf="for" data-val="${c.m}">${monthLabel(c.m).split(' ')[0]} · ${tk(c.d)}</button>`).join('')}</div></div>` : ''}
      ${I.e > 0 ? '<small class="mnote">বকেয়া গোনা হয় সদস্য যোগ করার মাস (সর্বোচ্চ ১২ মাস) থেকে।</small>' : ''}</div>`;
      if (!t && (v.amt === '' || v.amt == null) && I.due > 0) v.amt = String(I.due);
      if (I.due > 0) fills.push([String(I.due), `💲 পুরো বকেয়া ${tk(I.due)}`]); if (I.e > 0 && I.e !== I.due) fills.push([String(I.e), `📅 মাসিক ${tk(I.e)}`]);
    }
    return [typeSeg,
      { k: 'who', label: 'সদস্য', type: 'select', redraw: true, options: [{ v: '', l: act.length ? '— সদস্য বাছুন (বা সদস্য ছাড়া জমা) —' : '— কোনো সদস্য নেই —' }, ...act.map(x => ({ v: x.id, l: x.name + (+x.monthly > 0 ? ' · মাসিক ' + tk(x.monthly) : '') }))] },
      ...(p ? [{ k: 'for', label: 'কোন মাসের জমা', type: 'mgrid', val: m, marks }] : []), { type: 'note', html: note },
      { k: 'amt', label: 'কত টাকা দিল', type: 'money', big: true, req: true, ph: '০' }, ...(fills.length ? [{ type: 'fill', target: 'amt', options: fills }] : []),
      ...(!p ? [{ k: 'cat', label: 'খাত (কোথা থেকে)', type: 'cats', options: [{ v: '', l: '—' }, ...catOpts(k, 'in', v.cat)] }] : []),
      dateF, { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text' }, { ...photoField(P(k) + 'att', t?.id, t?.att), adv: true }, accF];
  }
  const ctxT = (k, cur) => ({ name: cfg(k).name, icon: cfg(k).e && !String(cfg(k).e).startsWith('data:') ? esc(cfg(k).e) : '', color: cfg(k).c1, items: [['in', 'জমা'], ['out', 'খরচ'], ['xf', 'ট্রান্সফার']], cur, pick: v => v === 'xf' ? ftForm(null, null) : txForm(k, null, v) });
  function txForm(k, t, type, pre) {
    const base = t || pre, ty0 = base ? base.type : type || 'in'; let warned = '';
    formSheet({ title: t ? 'এন্ট্রি সম্পাদনা' : 'নতুন এন্ট্রি', ctxTabs: !t && (!pre || pre.ctx) ? ctxT(k, ty0) : null, advOpen: !!t || !!pre,
      values: base ? { ...base, acc: accId(k, base.acc), date: pre && !t ? (pre.date || todayStr()) : base.date, who: base.who || '', for: base.for || '' } : { type: ty0, date: todayStr(), amt: '', cat: '', note: '', who: '', for: k === 'wifi' ? todayStr().slice(0, 7) : '', acc: accVis(k)[0].id },
      fields: v => k === 'wifi' ? wifiFields(k, v, t, base) : [{ k: 'type', type: 'seg', options: [{ v: 'in', l: '🟢 জমা' }, { v: 'out', l: '🔴 খরচ' }] }, { k: 'amt', label: 'পরিমাণ (টাকা)', type: 'money', big: true, req: true, ph: '০' }, ...(v.type === 'in' ? rateChips(k, v.cat) : []),
        { k: 'cat', label: v.type === 'in' ? 'খাত (কোথা থেকে)' : 'খাত (কিসে খরচ)', type: 'cats', options: [{ v: '', l: '—' }, ...catOpts(k, v.type, v.cat)] },
        { k: 'who', label: KINDS[k].per.split('/')[0] + ' (ঐচ্ছিক)', type: 'select', options: [{ v: '', l: '—' }, ...FM[k].ppl.filter(p => p.active !== false || p.id === v.who).map(p => ({ v: p.id, l: p.name }))], adv: true },
        ...(v.type === 'in' ? [{ k: 'for', label: 'যে মাসের জন্য (মাসিক হিসাবে)', type: 'select', options: monOpts(), adv: true }] : []),
        { ...photoField(P(k) + 'att', t?.id, t?.att), adv: true },
        { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text', adv: true }, { k: 'date', label: 'তারিখ', type: 'datep', req: true, adv: true }, { k: 'acc', label: 'অ্যাকাউন্ট', type: 'select', options: accOpts(k, base?.acc), adv: true }],
      onSave: async o => { const dp = FM[k].tx.find(x => x.id !== t?.id && x.type === o.type && x.date === o.date && +x.amt === +o.amt), dk = [o.date, +o.amt, o.type].join('|'); if (dp && warned !== dk) { warned = dk; const w = dp.who && person(k, dp.who); throw new Error(`⚠ একই তারিখে একই টাকার (${tk(+o.amt)}) ${o.type === 'in' ? 'জমা' : 'খরচ'} আগেই আছে${w ? ': “' + w.name + '”' : dp.cat ? ': ' + dp.cat : ''}। ডুপ্লিকেট না হলে আবার “সংরক্ষণ করুন” চাপুন।`); } const tid = t ? t.id : newId(), at = await attSave(P(k) + 'att', tid, o.photo, t?.att); const rec = { type: o.type, amt: o.amt, date: o.date, cat: o.cat || (k === 'wifi' && o.type === 'in' && cfg(k).cats.some(x => x.type === 'in' && x.name === 'মাসিক বিল জমা') ? 'মাসিক বিল জমা' : ''), who: o.type === 'in' ? (o.who || '') : '', for: o.type === 'in' ? (o.for || (o.who ? o.date.slice(0, 7) : '')) : '', note: o.note, acc: accId(k, o.acc), ts: t?.ts || Date.now() }; if (at) rec.att = 1; const wp = k === 'wifi' && o.type === 'in' && o.who ? person(k, o.who) : null, mm = rec.for || o.date.slice(0, 7), left = wp && +wp.monthly > 0 ? Math.max(0, +wp.monthly - bPaid(k, wp.id, mm) + (t && t.who === wp.id && bAcc(t) && (t.for || t.date.slice(0, 7)) === mm ? (+t.amt || 0) : 0) - (bAcc(rec) ? +o.amt : 0)) : 0; await D.set(P(k) + 'tx', tid, rec); S.month = o.date.slice(0, 7); if (wp && +wp.monthly > 0) { toast(`${wp.name}: ${left > 0 ? 'বকেয়া থাকল ' + tk(left) : monthLabel(mm) + ' — পুরো পরিশোধ ✓'}`, 3800); } else toast(t ? 'বদলানো হয়েছে' : 'যোগ হয়েছে'); },
      onDelete: t ? async () => { await D.del(P(k) + 'tx', t.id); if (t.att) { try { await D.del(P(k) + 'att', t.id); } catch (e) {} } toast('মুছে ফেলা হয়েছে'); } : null });
  }
  function personForm(k, p) {
    const cf = cfg(k), K = KINDS[k], has = f => cf.fields.includes(f);
    formSheet({ title: p ? K.per.split('/')[0] + ' সম্পাদনা' : K.pn, zeroOk: true, delMsg: 'এই ব্যক্তিকে মুছে ফেলতে চান? তার আগের লেনদেন থাকবে, শুধু নাম সরবে।',
      values: p ? { ...p, active: p.active === false ? '0' : '1' } : { name: '', e: '', guardian: '', phone: '', cls: '', sid: '', addr: '', note: '', monthly: '', active: '1' },
      fields: () => [{ k: 'name', label: 'নাম', type: 'text', req: true }, { k: 'e', label: 'ইমোজি/অবতার', type: 'text', cls: 'emi', ph: '🙂' },
        ...(has('guardian') ? [{ k: 'guardian', label: 'অভিভাবকের নাম', type: 'text' }] : []), ...(has('cls') ? [{ k: 'cls', label: 'ক্লাস/সেকশন', type: 'text' }] : []), ...(has('sid') ? [{ k: 'sid', label: 'স্টুডেন্ট আইডি', type: 'text' }] : []),
        ...(has('phone') ? [{ k: 'phone', label: 'মোবাইল', type: 'tel' }] : []), ...(has('addr') ? [{ k: 'addr', label: 'ঠিকানা/পরিচয়', type: 'text' }] : []), ...(has('monthly') ? [{ k: 'monthly', label: 'মাসিক পরিমাণ (টাকা)', type: 'money' }] : []), ...(has('note') ? [{ k: 'note', label: 'নোট', type: 'text' }] : []),
        { k: 'active', type: 'seg', options: [{ v: '1', l: 'সক্রিয়' }, { v: '0', l: 'নিষ্ক্রিয়' }] }],
      onSave: async o => { const id = p ? p.id : newId(); await D.set(P(k) + 'ppl', id, { name: o.name.trim(), e: firstGlyph(o.e), guardian: o.guardian || '', cls: o.cls || '', sid: o.sid || '', phone: o.phone || '', addr: o.addr || '', note: o.note || '', monthly: o.monthly || 0, active: o.active !== '0', createdAt: p?.createdAt || Date.now() }); toast('সংরক্ষিত'); },
      onDelete: p ? async () => { await D.del(P(k) + 'ppl', p.id); go(`#/fm/${k}/ppl`); toast('মুছে ফেলা হয়েছে'); } : null });
  }
  function catForm(k, x, t) {
    formSheet({ title: x ? 'খাত সম্পাদনা' : 'নতুন খাত', delMsg: 'এই খাত মুছে ফেলতে চান? আগের এন্ট্রি থাকবে।', values: x ? { ...x, h: x.h ? '1' : '' } : { name: '', e: '', c: SWATCH[0], h: '' },
      fields: () => [{ k: 'name', label: 'খাতের নাম', type: 'text', req: true }, { k: 'e', label: 'ইমোজি (নিজের কীবোর্ড থেকে)', type: 'text', cls: 'emi', ph: '🙂' }, { type: 'fill', target: 'e', options: ['🕌', '📚', '💰', '🧾', '💡', '🍚', '👨‍🏫', '🔧', '🧹', '💧', '🎁', '🤝'] }, { k: 'c', label: 'রং', type: 'swatch', options: SWATCH }, { k: 'h', type: 'seg', options: [{ v: '', l: 'চালু' }, { v: '1', l: 'লুকানো' }] }],
      onSave: async o => { const nm = o.name.trim(), l = cfg(k).cats; if (l.some(y => y.id !== x?.id && y.type === (x?.type || t) && y.name === nm)) throw new Error('এই নামে খাত আগেই আছে'); const rec = { id: x?.id || (t + ':' + newId()), name: nm, type: x?.type || t, e: firstGlyph(o.e) || '🏷️', c: o.c || SWATCH[0], h: o.h === '1' }; await saveCfg(k, { cats: x ? l.map(y => y.id === x.id ? rec : y) : [...l, rec] }); toast('সংরক্ষিত'); },
      onDelete: x ? async () => { await saveCfg(k, { cats: cfg(k).cats.filter(y => y.id !== x.id) }); toast('মুছে ফেলা হয়েছে'); } : null });
  }
  function accForm(k, a) {
    formSheet({ title: a ? 'অ্যাকাউন্ট সম্পাদনা' : 'নতুন অ্যাকাউন্ট', zeroOk: true, delMsg: 'এই অ্যাকাউন্ট মুছে ফেলতে চান?', values: a ? { ...a, h: a.h ? '1' : '' } : { name: '', e: '', c: SWATCH[4], open: '', h: '' },
      fields: () => [{ k: 'name', label: 'নাম', type: 'text', req: true }, { k: 'e', label: 'ইমোজি', type: 'text', cls: 'emi', ph: '💵' }, { k: 'c', label: 'রং', type: 'swatch', options: SWATCH }, { k: 'open', label: 'শুরুর ব্যালেন্স', type: 'money' }, { k: 'h', type: 'seg', options: [{ v: '', l: 'চালু' }, { v: '1', l: 'লুকানো' }] }],
      onSave: async o => { await ensureAcc(k); const id = a?.id || 'a' + newId(), cur = accAll(k).find(x => x.id === id); await D.set(P(k) + 'acc', id, { name: o.name.trim(), e: firstGlyph(o.e) || '💵', c: o.c, open: o.open || 0, h: o.h === '1', order: cur?.order ?? accAll(k).length, createdAt: cur?.createdAt || Date.now() }); toast('সংরক্ষিত'); },
      onDelete: a ? async () => { const used = FM[k].tx.some(t => accId(k, t.acc) === a.id) || FM.ftx.some(x => x.from === k + ':' + a.id || x.to === k + ':' + a.id); if (used || accAll(k).length < 2) throw new Error('এই অ্যাকাউন্টে লেনদেন আছে — মোছার বদলে "লুকানো" করুন'); await ensureAcc(k); await D.del(P(k) + 'acc', a.id); } : null });
  }
  function eps() { const o = []; c.persAccs().filter(a => !a.h).forEach(a => o.push({ v: 'p:' + a.id, l: '👤 ব্যক্তিগত — ' + a.name })); KS.forEach(k => accVis(k).forEach(a => o.push({ v: k + ':' + a.id, l: cfg(k).e + ' ' + cfg(k).name + ' — ' + a.name }))); return o; }
  function ftForm(x, pre) {
    const base = x || pre, o = eps(); const ex = v => (!v || o.some(y => y.v === v)) ? o : [...o, { v, l: epName(v) }];
    formSheet({ title: x ? 'ট্রান্সফার সম্পাদনা' : 'ফান্ড ট্রান্সফার', ctxTabs: !x && !pre && /^#\/fm\//.test(location.hash) && S.fmk && KINDS[S.fmk] ? ctxT(S.fmk, 'xf') : null, delMsg: 'এই ট্রান্সফার মুছে ফেলতে চান?',
      values: base ? { kind: '', ...base, date: pre && !x ? (pre.date || todayStr()) : base.date } : { from: pre?.from || o[0].v, to: pre?.to || (o.find(y => y.v !== (pre?.from || o[0].v)) || o[0]).v, amt: '', date: todayStr(), note: '', kind: '' },
      fields: () => [{ k: 'kind', type: 'seg', options: [{ v: '', l: 'সাধারণ' }, { v: 'loan', l: '🤝 ধার দেওয়া' }, { v: 'repay', l: '↩️ ধার ফেরত' }] }, { k: 'from', label: 'কোথা থেকে', type: 'select', options: ex(base?.from) }, { k: 'to', label: 'কোথায়', type: 'select', options: ex(base?.to) }, { k: 'amt', label: 'পরিমাণ (টাকা)', type: 'money', big: true, req: true, ph: '০' }, { k: 'date', label: 'তারিখ', type: 'datep', req: true }, { k: 'note', label: 'নোট (ঐচ্ছিক)', type: 'text' }],
      onSave: async o2 => { if (o2.from === o2.to) throw new Error('দুটি আলাদা অ্যাকাউন্ট বাছুন'); await D.set(FP(), x ? x.id : newId(), { from: o2.from, to: o2.to, amt: o2.amt, date: o2.date, note: o2.note, kind: o2.kind || '', ts: x?.ts || Date.now() }); toast('ট্রান্সফার হয়েছে'); },
      onDelete: x ? async () => { await D.del(FP(), x.id); toast('মুছে ফেলা হয়েছে'); } : null });
  }
  function logoFromFile(f, cb) { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 192; const x = cv.getContext('2d'), s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 192, 192); cb(cv.toDataURL('image/png')); }; im.onerror = () => toast('ছবিটি পড়া যায়নি'); im.src = r.result; }; r.readAsDataURL(f); }

  // ---------- অ্যাকশন/ইনপুট ----------
  const mv = (arr, i, d) => { const j = i + d; if (arr[j]) [arr[i], arr[j]] = [arr[j], arr[i]]; return arr; };
  const rcptSpec = (k, t, p) => ({ brand: brand(), no: 'R-' + t.date.replace(/-/g, '').slice(2) + '-' + String(t.id).slice(-3).toUpperCase(), date: t.date, file: `Receipt-${t.date}-${String(t.id).slice(-4)}`, amt: tk(t.amt),
    lines: [['নাম', (p && p.name) || t.cat || '—'], ['খাত', t.cat || '—'], ...(t.for ? [['কোন মাসের', monthLabel(t.for)]] : []), ['প্রতিষ্ঠান/ফান্ড', cfg(k).name]] });
  async function onAct(a, d) {
    const k = d.k;
    switch (a) {
      case 'fm-new': return txForm(k, null, d.t);
      case 'fm-bill': { const co = cfg(k).cats.find(x => x.type === 'out' && x.name === 'ইন্টারনেট বিল') || cfg(k).cats.find(x => x.type === 'out' && !x.h); const dd = d.m === todayStr().slice(0, 7) ? todayStr() : d.m + '-10'; return txForm(k, null, 'out', { type: 'out', amt: cfg(k).billAmt || '', cat: co ? co.name : '', note: monthLabel(d.m) + '-এর বিল', date: dd, acc: accVis(k).find(a => a.id !== 'setup')?.id || accVis(k)[0].id, who: '', for: '' }); }
      case 'fm-billamt': return formSheet({ title: 'মাসিক ইন্টারনেট বিল', values: { amt: cfg(k).billAmt }, fields: () => [{ k: 'amt', label: 'প্রতি মাসের বিল (টাকা)', type: 'money', big: true, req: true, ph: '০' }], onSave: async o => { await saveCfg(k, { billAmt: +o.amt || 0 }); toast('সংরক্ষিত'); } });
      case 'fm-edit': if (d.kk === 'ft') return ftForm(FM.ftx.find(x => x.id === d.id)); return txForm(k, FM[k].tx.find(x => x.id === d.id));
      case 'fm-loans': { const net = {}; const nm = e => { const a = epAcc(e)[0]; return a === 'p' ? '👤 ব্যক্তিগত' : (cfg(a).e || '') + ' ' + cfg(a).name; };
        FM.ftx.filter(x => x.kind).forEach(x => { const fa = epAcc(x.from)[0], ta = epAcc(x.to)[0]; if (fa === ta) return; const am = +x.amt || 0, mine = fa === k ? 'from' : ta === k ? 'to' : ''; if (!mine) return; const c = mine === 'from' ? x.to : x.from, key = nm(c), sg = mine === 'from' ? 1 : -1; (net[key] = net[key] || { n: 0, h: [] }).n += sg * am; net[key].h.push(`${x.date} · ${x.kind === 'loan' ? (mine === 'from' ? 'দিয়েছি' : 'নিয়েছি') : (mine === 'from' ? 'ফেরত দিয়েছি' : 'ফেরত পেয়েছি')} ${tk(am)}`); });
        const e = Object.entries(net); return openSheet(`<h3>📒 ধারের হিসাব — ${esc(cfg(k).name)}</h3>${e.length ? e.map(([n, v]) => `<div class="dbrow"><span><b>${esc(n)}</b><small>${v.n > 0 ? 'ওরা আমাদের দেবে' : v.n < 0 ? 'আমরা ওদের দেব' : '✅ মিটে গেছে'}</small>${v.h.map(h => `<small>${esc(h)}</small>`).join('')}</span><b class="${v.n < 0 ? 'exp' : v.n > 0 ? 'inc' : ''}">${tk(Math.abs(v.n))}</b></div>`).join('') : '<p class="sub">কোনো ধার নেই। ট্রান্সফারে "🤝 ধার দেওয়া" বা "↩️ ধার ফেরত" বেছে নিলে এখানে হিসাব আসবে।</p>'}<button class="btn ghost wide" id="cls">বন্ধ করুন</button>`, r => { r.querySelector('#cls').onclick = closeSheet; }); }
      case 'fm-ft': return ftForm(null, d.from ? { from: d.from } : null);
      case 'fm-ct': S.fmct = d.v; return paint();
      case 'fm-t': S.fmt = d.v; return paint();
      case 'fm-pa': S.fmpa = d.v; return paint();
      case 'fm-pstmt': { const p = person(k, d.id); if (!p) return; const l = FM[k].tx.filter(t => t.type === 'in' && t.who === p.id).sort((a, b) => a.date.localeCompare(b.date) || (a.ts || 0) - (b.ts || 0)); const tot = sum(l), dm = x => toBn(x.slice(8) + '/' + x.slice(5, 7) + '/' + x.slice(0, 4));
        return docPdf({ file: `Statement-${todayStr()}-${String(p.id).slice(-4)}`, brand: brand(), title: cfg(k).name + ' — স্টেটমেন্ট', name: p.name, sub: [p.guardian && 'অভিভাবক: ' + p.guardian, p.cls && 'ক্লাস: ' + p.cls, p.phone].filter(Boolean).join(' · ') || cfg(k).name, share: 1,
          summary: [['মোট জমা', tk(tot), '#047857'], ['লেনদেন', toBn(l.length) + 'টি'], ['সর্বশেষ', l.length ? dm(l[l.length - 1].date) : '—'], ...(+p.monthly ? [['মাসিক নির্ধারিত', tk(p.monthly)]] : [])],
          cols: [{ h: 'তারিখ', w: 2 }, { h: 'খাত', w: 3 }, { h: 'মাস', w: 2 }, { h: 'টাকা', w: 2, al: 'right', b: 1 }], rows: l.map(t => [dm(t.date), t.cat || '—', t.for ? monthLabel(t.for) : '—', tk(t.amt)]), foot: ['মোট জমা', tk(tot)] }); }
      case 'fm-rcpt': { const t = FM[k].tx.find(x => x.id === d.id); if (!t) return; const p = t.who ? person(k, t.who) : null;
        return menuSheet('🧾 রশিদ — কোন রূপে?', [{ l: '🖼 ছবি (হোয়াটসঅ্যাপে পাঠাতে সুবিধা)', f: () => receiptOut(rcptSpec(k, t, p), 'png') }, { l: '📄 PDF', f: () => receiptOut(rcptSpec(k, t, p), 'pdf') }]); }
      case 'fm-rates': return ratesForm(k);
      case 'fm-pnew': return personForm(k);
      case 'fm-pedit': return personForm(k, person(k, d.id));
      case 'fm-yr': S.fmy = String(+(S.fmy || S.month.slice(0, 4)) + +d.d); return paint();
      case 'fm-collect': { const p = person(k, d.p); const rest = Math.max(0, (+p.monthly || 0) - paidFor(k, p.id, d.m)); const ci = cfg(k).cats.find(x => x.type === 'in' && !x.h); return txForm(k, null, 'in', { type: 'in', who: p.id, for: d.m, amt: rest || '', cat: ci ? ci.name : '', note: '', date: todayStr(), acc: accVis(k)[0].id }); }
      case 'fm-share-due': { const m = d.m, L = FM[k].ppl.filter(p => p.active !== false && +p.monthly > 0).map(p => [p.name, Math.max(0, (+p.monthly) - paidFor(k, p.id, m))]).filter(x => x[1] > 0); if (!L.length) return toast('কেউ বাকি নেই'); return shareText(cfg(k).name, `${cfg(k).name} — ${monthLabel(m)}\nবাকিদের তালিকা (${toBn(L.length)} জন, মোট ${tk(L.reduce((a, x) => a + x[1], 0))}):\n` + L.map((x, i) => `${toBn(i + 1)}. ${x[0]} — ${tk(x[1])}`).join('\n')); }
      case 'fm-rp': S.fr = { ...(S.fr || { d: todayStr() }), p: d.v }; return paint();
      case 'fm-cnew': return catForm(k, null, d.t);
      case 'fm-cedit': return catForm(k, cfg(k).cats.find(x => x.id === d.id));
      case 'fm-cmv': { const l = cfg(k).cats.slice(); const i = l.findIndex(x => x.id === d.id), t = l[i].type; let j = i + +d.d; while (l[j] && l[j].type !== t) j += +d.d; if (l[j]) { [l[i], l[j]] = [l[j], l[i]]; await saveCfg(k, { cats: l }); } return; }
      case 'fm-chide': return saveCfg(k, { cats: cfg(k).cats.map(x => x.id === d.id ? { ...x, h: !x.h } : x) });
      case 'fm-anew': return accForm(k);
      case 'fm-aedit': return accForm(k, accAll(k).find(x => x.id === d.id));
      case 'fm-wmv': return saveCfg(k, { widgets: mv(cfg(k).widgets.slice(), +d.i, +d.d) });
      case 'fm-wtg': return saveCfg(k, { widgets: cfg(k).widgets.map((w, i) => i === +d.i ? { ...w, on: !w.on } : w) });
      case 'fm-ftg': { const f = cfg(k).fields; return saveCfg(k, { fields: f.includes(d.f) ? f.filter(x => x !== d.f) : [...f, d.f] }); }
      case 'fm-rpd': return saveCfg(k, { rp: d.v });
      case 'fm-bg': return saveCfg(k, { bg: d.v });
      case 'fm-logo': return document.getElementById('fmlogo').click();
      case 'fm-logo-clear': return saveCfg(k, { logo: '' });
    }
  }
  function onInput(id, v) {
    if (id === 'fmq') { S.fmq = v; const e = document.getElementById('fmlist'); if (e) e.innerHTML = listHtml(S.fmk); return true; }
    if (id === 'fmpq') { S.fmpq = v; paint(); return true; }
    return false;
  }
  function onChange(id, v, el) {
    const k = S.fmk;
    if (/^(fmcat|fmwho|fmrng|fmfrom|fmto)$/.test(id)) { S[id] = v; paint(); return true; }
    if (id === 'frd') { S.fr = { ...(S.fr || {}), d: v }; paint(); return true; }
    if (id === 'frf') { S.fr = { ...(S.fr || {}), from: v }; paint(); return true; }
    if (id === 'frt') { S.fr = { ...(S.fr || {}), to: v }; paint(); return true; }
    if (id === 'fmn') { saveCfg(k, { name: v.trim() || KINDS[k].n }); return true; }
    if (id === 'fme') { saveCfg(k, { e: firstGlyph(v) || KINDS[k].e }); return true; }
    if (id === 'fmc1') { saveCfg(k, { c1: v }); return true; }
    if (id === 'fmc2') { saveCfg(k, { c2: v }); return true; }
    if (id === 'fmbg') { saveCfg(k, { bg: v }); return true; }
    if (id === 'fmlogo' && el.files[0]) { logoFromFile(el.files[0], u => { saveCfg(k, { logo: u }); toast('লোগো বদলেছে'); }); return true; }
    return false;
  }
  // ---------- ডেটা সংযোগ ----------
  function watch(subs, bump) {
    KS.forEach(k => {
      subs.push(D.watch(P(k) + 'tx', l => { FM[k].tx = l.filter(x => x.date); bump(); }));
      subs.push(D.watch(P(k) + 'acc', l => { FM[k].acc = l; bump(); }));
      subs.push(D.watch(P(k) + 'ppl', l => { FM[k].ppl = l; bump(); }));
      subs.push(D.watch(P(k) + 'cfg', l => { FM[k].cfg = l.find(x => x.id === 'cfg') ? strip(l.find(x => x.id === 'cfg')) : null; S.fmReady = true; bump(); }));
    });
    subs.push(D.watch(FP(), l => { FM.ftx = l.filter(x => x.date && x.from && x.to); bump(); }));
  }
  function reset() { KS.forEach(k => { FM[k] = { cfg: null, tx: [], acc: [], ppl: [] }; }); FM.ftx = []; S.fmReady = false; }
  async function exportAll() { const o = {}; for (const k of KS) o[k] = { cfg: (await D.get(P(k) + 'cfg', 'cfg').catch(() => null)) || null, tx: await D.list(P(k) + 'tx'), acc: await D.list(P(k) + 'acc'), ppl: await D.list(P(k) + 'ppl') }; o.ftx = await D.list(FP()); return o; }
  function restoreOps(b) { const ops = []; KS.forEach(k => { const x = b?.[k]; if (!x) return; if (x.cfg) ops.push({ op: 'set', path: P(k) + 'cfg', id: 'cfg', data: strip(x.cfg) }); ['tx', 'acc', 'ppl'].forEach(n => (x[n] || []).forEach(t => ops.push({ op: 'set', path: P(k) + n, id: t.id, data: strip(t) }))); }); (b?.ftx || []).forEach(t => ops.push({ op: 'set', path: FP(), id: t.id, data: strip(t) })); return ops; }
  const ftEffect = (ep) => { const [a, id] = epAcc(ep); return { a, id }; };
  return { KS, view, onAct, onInput, onChange, watch, reset, exportAll, restoreOps, cfg, bal, FM, ftForm, txFormFor: (k, type, pre) => txForm(k, null, type, pre), accVisFirst: k => (accVis(k)[0] || {}).id, epName, ftEffect, items, KINDS, setKind: k => { S.fmk = k; }, actBar: (r) => { const k = r.a, tab = r.b || 'dash'; if (!KINDS[k]) return null; if (tab === 'ppl') return ['out', 'fm-pnew', '＋ ' + KINDS[k].pn, k]; if (tab === 'dash' || tab === 'tx') return 'tx'; if (tab === 'person') return null; return null; } };
}
