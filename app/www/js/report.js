// মাসিক রিপোর্ট — Excel ও PDF (PDF = ব্রাউজারের নিজস্ব বাংলা রেন্ডারিং দিয়ে আঁকা ছবি-ভিত্তিক পেজ)
import { xlsx, colName } from './xlsx.js';
import { buildInsights } from './insight.js';
export function install(c) {
  const { S, DB, tk, toBn, monthLabel, shiftMonth, monthTx, accName, saveBin, toast, pl, todayStr } = c;
  const MN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'], MS = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
  const pad2 = n => String(n).padStart(2, '0'), isoD = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const addDays = (s, n) => isoD(new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8) + n));
  const diffDays = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8))) / 864e5);
  const dlab = s => toBn(s.slice(8)) + ' ' + MN[+s.slice(5, 7) - 1];
  const sumA = l => l.reduce((a, t) => a + (+t.amt || 0), 0);
  const grp = l => { const g = {}; l.forEach(t => { const k = t.cat || 'অন্যান্য'; g[k] = (g[k] || 0) + (+t.amt || 0); }); return Object.entries(g).sort((a, b) => b[1] - a[1]); };
  const inRange = (a, b, SL = DB.tx) => SL.filter(t => !t.dateUnknown && t.date && t.date >= a && t.date <= b).sort((x, y) => x.date.localeCompare(y.date) || (x.ts || 0) - (y.ts || 0));
  // o = { type: 'month'|'range'|'year', from, to, detail }
  const data = o => {
    const today = todayStr(); let from = o.from, to = o.to > today ? today : o.to, type = o.type;
    const SL = o.src ? o.src.tx : DB.tx, tx = inRange(from, to, SL), ex = tx.filter(t => t.type === 'expense'), inc = tx.filter(t => t.type === 'income');
    const B = o.src ? null : pl.insightData().budget, I = sumA(inc), E = sumA(ex), ge = grp(ex), gi = grp(inc), days = diffDays(from, to) + 1, y1 = from.slice(0, 4), y2 = to.slice(0, 4), m = from.slice(0, 7);
    const lb = type === 'month' ? { big: monthLabel(m), short: monthLabel(m), sub: 'মাসিক আর্থিক রিপোর্ট', metaLab: 'রিপোর্টের মাস: ', tot: 'মাসের মোট', cmp: 'গত মাস', per: 'এই মাসে' }
      : type === 'year' ? { big: toBn(y1) + ' সাল', short: toBn(y1), sub: 'বাৎসরিক আর্থিক রিপোর্ট', metaLab: 'রিপোর্টের বছর: ', tot: 'বছরের মোট', cmp: 'গত বছর', per: 'এই বছরে' }
      : { big: dlab(from) + (y1 !== y2 ? ' ' + toBn(y1) : '') + ' – ' + dlab(to) + ' ' + toBn(y2), sub: 'সাময়িক আর্থিক রিপোর্ট', metaLab: 'রিপোর্টের সময়কাল: ', tot: 'সময়কালের মোট', cmp: 'আগের সময়কাল', per: 'এই সময়কালে' };
    if (type === 'range') lb.short = lb.big;
    // আগের সমান সময়কাল (তুলনার জন্য)
    let pf, pt; if (type === 'month') { pf = shiftMonth(m, -1) + '-01'; pt = addDays(m + '-01', -1); } else if (type === 'year') { pf = (+y1 - 1) + from.slice(4); pt = (+y1 - 1) + to.slice(4); } else { pf = addDays(from, -days); pt = addDays(from, -1); }
    const ptx = inRange(pf, pt, SL), pE = sumA(ptx.filter(t => t.type === 'expense')), pCat = Object.fromEntries(grp(ptx.filter(t => t.type === 'expense')));
    let ins = null;
    if (type === 'month' && !o.src) { try { const r = buildInsights({ tx: DB.tx, month: m, today, debts: null, seen: {}, plan: pl.insightData() }); if (r.state === 'ok' && r.list[0] && r.list[0].id !== 'calm') ins = r.list[0]; } catch (e) {} }
    else if (ge[0] && E > 0) ins = { title: 'সবচেয়ে বড় ব্যয়ের খাত — ' + ge[0][0], big: tk(ge[0][1]), cs: lb.per + ' মোট ব্যয়ের ' + toBn(Math.round(ge[0][1] / E * 100)) + '% এই খাতে খরচ হয়েছে।' };
    const obs = []; if (ge[0]) obs.push(`${lb.per} সর্বোচ্চ ব্যয় “${ge[0][0]}” খাতে (${tk(ge[0][1])})।`);
    if (pE > 0 && E > 0) obs.push(E < pE ? `${lb.cmp}ের তুলনায় মোট ব্যয় ${tk(pE - E)} কমেছে।` : E > pE ? `${lb.cmp}ের তুলনায় মোট ব্যয় ${tk(E - pE)} বেড়েছে।` : `${lb.cmp}ের সমান ব্যয় হয়েছে।`);
    if (I > 0 || E > 0) obs.push(I >= E ? `${lb.per} ${tk(I - E)} উদ্বৃত্ত রয়েছে।` : `${lb.per} আয়ের চেয়ে ${tk(E - I)} বেশি ব্যয় হয়েছে।`);
    const up = ge.find(([k, v]) => pCat[k] > 0 && v >= pCat[k] * 1.5 && v - pCat[k] >= 500); if (up) obs.push(`“${up[0]}” খাতে ${lb.cmp}ের চেয়ে ${tk(up[1] - pCat[up[0]])} বেশি ব্যয় হয়েছে।`);
    // মাসওয়ারি (বাৎসরিকের জন্য ১২টি মাস)
    const months = []; if (type === 'year') for (let k = 1; k <= 12; k++) { const mm = y1 + '-' + pad2(k), mt = tx.filter(t => t.date.slice(0, 7) === mm), has = mm <= to.slice(0, 7), mi = sumA(mt.filter(t => t.type === 'income')), me = sumA(mt.filter(t => t.type === 'expense')); months.push({ k, mm, has, I: mi, E: me, n: mt.length, net: mi - me, rate: mi > 0 ? (mi - me) / mi * 100 : null }); }
    const mcount = type === 'year' ? Math.max(1, +to.slice(5, 7)) : 0;
    return { type, from, to, days, tx, I, E, ge, gi, B, ins, obs: obs.slice(0, 4), lb, months, mcount, detail: !!o.detail, who: S.me?.name || '', brand: o.src ? o.src.name : 'আমার হিসাব', fnp: o.src ? 'Fund-' + o.src.slug : 'Amar-Hisab', m, ok: Math.abs(I - gi.reduce((a, [, v]) => a + v, 0)) < .01 && Math.abs(E - ge.reduce((a, [, v]) => a + v, 0)) < .01 };
  };
  const dMonth = m => data({ type: 'month', from: m + '-01', to: m + '-' + pad2(new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate()) });
  const TL = { income: 'আয়', expense: 'ব্যয়', loan: 'ঋণ পরিশোধ', saving: 'সঞ্চয়' };
  // ---- Excel (PDF-এর মতোই: মাসিক / তারিখ-সীমা / বাৎসরিক, চার্টসহ) ----
  const PAL = ['2563eb', '14a37f', 'e0a100', '6d5bd0', 'db6b9a', '0ea5e9', 'f97316', '84cc16', 'a855f7', '94a3b8'];
  function xlsxReport(o) {
    try {
      const today = todayStr(); if (o.from > o.to) { toast('শুরুর তারিখ শেষ তারিখের পরে হতে পারে না'); return; }
      const d = o.from > today ? null : data(o); if (!d || !d.tx.length) { toast('এই সময়কালে কোনো লেনদেন নেই — Excel বানানো হয়নি'); return; }
      const lb = d.lb, net = d.I - d.E, rate = d.I > 0 ? net / d.I * 100 : null, isY = d.type === 'year', sn = n => "'" + n.replace(/'/g, "''") + "'!";
      const rf = (n, c, r0, r1) => sn(n) + '$' + colName(c) + '$' + r0 + (r1 ? ':$' + colName(c) + '$' + r1 : '');
      const act = d.months.filter(m => m.has && m.n > 0), mc2 = Math.max(1, +d.to.slice(5, 7) - (act.length ? act[0].k : 1) + 1);
      // সারাংশ
      const R = [[{ v: d.brand + ' — ' + lb.sub, s: 'title' }], [{ v: lb.big, s: 'sub' }]]; if (d.who) R.push([{ v: 'প্রস্তুত করেছেন: ' + d.who, s: 'muted' }]); R.push([]);
      const k0 = R.length + 1; R.push([{ v: 'বিষয়', s: 'hdr' }, { v: 'পরিমাণ', s: 'hdr' }]);
      R.push([{ v: 'মোট আয়', s: 'label' }, { v: d.I, s: 'moneyG' }], [{ v: 'মোট ব্যয়', s: 'label' }, { v: d.E, s: 'moneyR' }], [{ v: 'উদ্বৃত্ত (আয় − ব্যয়)', s: 'label' }, { v: net, s: 'moneyB' }]);
      if (rate != null) R.push([{ v: 'সঞ্চয়ের হার', s: 'label' }, { v: Math.round(rate * 10) / 10, s: 'pct' }]);
      R.push([{ v: 'মোট লেনদেন', s: 'label' }, d.tx.length], [{ v: 'গড় দৈনিক ব্যয়', s: 'label' }, { v: Math.round(d.E / d.days), s: 'money' }]);
      if (isY) R.push([{ v: 'গড় মাসিক আয়', s: 'label' }, { v: Math.round(d.I / mc2), s: 'money' }], [{ v: 'গড় মাসিক ব্যয়', s: 'label' }, { v: Math.round(d.E / mc2), s: 'money' }]);
      R.push([]); R.push([{ v: 'ব্যয়ের খাত', s: 'sec' }, { v: '', s: 'sec' }, { v: '', s: 'sec' }, { v: '', s: 'sec' }, { v: '', s: 'sec' }]);
      const showB = d.type === 'month' && d.B && d.B.cats; const hd = ['খাত', 'টাকা', 'শতাংশ'].concat(showB ? ['বাজেট', 'ব্যবহার %'] : isY ? ['গড় মাসিক'] : []);
      R.push(hd.map(v => ({ v, s: 'hdr' }))); const c0 = R.length + 1;
      d.ge.forEach(([k, v]) => { const row = [k, { v, s: 'money' }, { v: d.E ? Math.round(v / d.E * 1000) / 10 : 0, s: 'pct' }]; if (showB) { const l = d.B.cats[k]; row.push(l ? { v: l, s: 'money' } : '', l ? { v: Math.round(v / l * 1000) / 10, s: 'pct' } : ''); } else if (isY) row.push({ v: Math.round(v / mc2), s: 'money' }); R.push(row); });
      const c1 = R.length; R.push([{ v: 'মোট ব্যয়', s: 'totL' }, { v: d.E, s: 'tot' }, { v: d.E ? 100 : 0, s: 'totPct' }].concat(showB ? [{ v: '', s: 'totL' }, { v: '', s: 'totL' }] : isY ? [{ v: Math.round(d.E / mc2), s: 'tot' }] : []));
      if (d.gi.length) { R.push([]); R.push([{ v: 'আয়ের উৎস', s: 'sec' }, { v: '', s: 'sec' }, { v: '', s: 'sec' }]); R.push(['উৎস', 'টাকা', 'শতাংশ'].map(v => ({ v, s: 'hdr' })));
        d.gi.forEach(([k, v]) => R.push([k, { v, s: 'money' }, { v: d.I ? Math.round(v / d.I * 1000) / 10 : 0, s: 'pct' }])); R.push([{ v: 'মোট আয়', s: 'totL' }, { v: d.I, s: 'tot' }, { v: 100, s: 'totPct' }]); }
      R.push([]); R.push([{ v: 'জের = এই সময়কালের শুরু থেকে জমা-খরচের হিসাব (লেনদেন শিটে)।', s: 'muted' }]);
      const SN = 'সারাংশ', ch1 = [];
      if (d.ge.length) ch1.push({ type: 'doughnut', title: 'ব্যয়ের খাত', at: [6, 3, 14, 21], cat: { ref: rf(SN, 0, c0, c1), cache: d.ge.map(g => g[0]) }, series: [{ name: 'ব্যয়', ref: rf(SN, 1, c0, c1), cache: d.ge.map(g => g[1]), pts: d.ge.map((_, i) => PAL[i % PAL.length]) }] });
      ch1.push({ type: 'col', title: 'আয়, ব্যয় ও উদ্বৃত্ত', legend: false, at: [6, 22, 14, 38], cat: { ref: rf(SN, 0, k0 + 1, k0 + 3), cache: ['মোট আয়', 'মোট ব্যয়', 'উদ্বৃত্ত'] }, series: [{ name: 'টাকা', ref: rf(SN, 1, k0 + 1, k0 + 3), cache: [d.I, d.E, net], color: '2563eb', pts: ['16a34a', 'ef4444', '2563eb'] }] });
      const sheets = [{ name: SN, rows: R, widths: [30, 16, 12, 14, 14, 3], grid: false, rh: { 1: 30 }, charts: ch1 }];
      // ধারা / মাসওয়ারি
      if (isY) {
        const M = [['মাস', 'আয়', 'ব্যয়', 'উদ্বৃত্ত', 'সঞ্চয়ের হার'].map(v => ({ v, s: 'hdr' }))];
        d.months.forEach((m, i) => { const on = m.has && m.n > 0; M.push([{ v: MN[i], s: 'label' }, on ? { v: m.I, s: 'moneyG' } : '', on ? { v: m.E, s: 'moneyR' } : '', on ? { v: m.net, s: 'moneyB' } : '', on && m.rate != null ? { v: Math.round(m.rate * 10) / 10, s: 'pct' } : '']); });
        M.push([{ v: 'বছরের মোট', s: 'totL' }, { v: d.I, s: 'tot' }, { v: d.E, s: 'tot' }, { v: net, s: 'tot' }, { v: rate == null ? '' : Math.round(rate * 10) / 10, s: 'totPct' }]);
        const MS2 = 'মাসওয়ারি', cats = d.months.map((_, i) => MN[i]);
        sheets.push({ name: MS2, rows: M, widths: [16, 16, 16, 16, 16, 3], freeze: 1, rh: { 1: 24 }, charts: [
          { type: 'col', title: 'মাসওয়ারি আয় ও ব্যয়', at: [6, 0, 16, 18], cat: { ref: rf(MS2, 0, 2, 13), cache: cats }, series: [{ name: 'আয়', ref: rf(MS2, 1, 2, 13), cache: d.months.map(m => m.has ? m.I : 0), color: '16a34a' }, { name: 'ব্যয়', ref: rf(MS2, 2, 2, 13), cache: d.months.map(m => m.has ? m.E : 0), color: 'ef4444' }] },
          { type: 'area', title: 'মাসওয়ারি ব্যয়', legend: false, at: [6, 19, 16, 36], cat: { ref: rf(MS2, 0, 2, 13), cache: cats }, series: [{ name: 'ব্যয়', ref: rf(MS2, 2, 2, 13), cache: d.months.map(m => m.has ? m.E : 0), color: '2563eb' }] }] });
      } else {
        const unit = d.days <= 31 ? 'd' : d.days <= 92 ? 'w' : 'm', fy = +d.from.slice(0, 4), fm = +d.from.slice(5, 7) - 1, multiY = d.from.slice(0, 4) !== d.to.slice(0, 4);
        const bi = t => { const dd = diffDays(d.from, t.date); return unit === 'd' ? dd : unit === 'w' ? Math.floor(dd / 7) : (+t.date.slice(0, 4) - fy) * 12 + (+t.date.slice(5, 7) - 1 - fm); };
        const nb = unit === 'd' ? d.days : unit === 'w' ? Math.ceil(d.days / 7) : (+d.to.slice(0, 4) - fy) * 12 + (+d.to.slice(5, 7) - 1 - fm) + 1;
        const lab = i => unit === 'd' ? dlab(addDays(d.from, i)) : unit === 'w' ? 'সপ্তাহ ' + toBn(i + 1) + ' (' + dlab(addDays(d.from, i * 7)) + ')' : MN[(fm + i) % 12] + (multiY ? ' ' + toBn(fy + Math.floor((fm + i) / 12)) : '');
        const ev = Array(nb).fill(0), iv = Array(nb).fill(0); d.tx.forEach(t => { const k = bi(t); if (k < 0 || k >= nb) return; if (t.type === 'expense') ev[k] += +t.amt || 0; else if (t.type === 'income') iv[k] += +t.amt || 0; });
        const title = unit === 'd' ? 'দৈনিক ব্যয়' : unit === 'w' ? 'সাপ্তাহিক ব্যয়' : 'মাসওয়ারি ব্যয়', hdr = unit === 'd' ? 'তারিখ' : unit === 'w' ? 'সপ্তাহ' : 'মাস', labs = ev.map((_, i) => lab(i));
        const M = [[hdr, 'ব্যয়', 'আয়'].map(v => ({ v, s: 'hdr' }))]; labs.forEach((l, i) => M.push([{ v: l, s: 'label' }, { v: ev[i], s: 'moneyR' }, { v: iv[i], s: 'moneyG' }]));
        M.push([{ v: lb.tot, s: 'totL' }, { v: d.E, s: 'tot' }, { v: d.I, s: 'tot' }]);
        sheets.push({ name: title, rows: M, widths: [26, 14, 14, 3], freeze: 1, rh: { 1: 24 }, charts: [{ type: 'area', title, legend: false, at: [4, 0, 14, 18], cat: { ref: rf(title, 0, 2, nb + 1), cache: labs }, series: [{ name: 'ব্যয়', ref: rf(title, 1, 2, nb + 1), cache: ev, color: '2563eb' }] },
          { type: 'col', title: unit === 'd' ? 'দৈনিক আয় ও ব্যয়' : title.replace('ব্যয়', 'আয় ও ব্যয়'), at: [4, 19, 14, 37], cat: { ref: rf(title, 0, 2, nb + 1), cache: labs }, series: [{ name: 'আয়', ref: rf(title, 2, 2, nb + 1), cache: iv, color: '16a34a' }, { name: 'ব্যয়', ref: rf(title, 1, 2, nb + 1), cache: ev, color: 'ef4444' }] }] });
      }
      // লেনদেন
      let bal = 0; const L2 = [['তারিখ', 'ধরন', 'আইটেম', 'খাত', 'টাকা', 'অ্যাকাউন্ট', 'নোট', 'জের'].map(v => ({ v, s: 'hdr' }))];
      d.tx.forEach(t => { const inc = t.type === 'income', ex = t.type === 'expense'; if (inc) bal += +t.amt || 0; else if (ex) bal -= +t.amt || 0; L2.push([t.date, TL[t.type] || t.type, t.item || '', t.cat || '', { v: +t.amt || 0, s: inc ? 'moneyG' : ex ? 'moneyR' : 'money' }, accName(t.acc), t.note || '', { v: bal, s: 'money' }]); });
      L2.push([{ v: lb.tot, s: 'totL' }, { v: '', s: 'totL' }, { v: 'আয় ' + tk(d.I) + ' · ব্যয় ' + tk(d.E), s: 'totL' }, { v: '', s: 'totL' }, { v: net, s: 'tot' }, { v: '', s: 'totL' }, { v: '', s: 'totL' }, { v: '', s: 'totL' }]);
      sheets.push({ name: 'লেনদেন', rows: L2, widths: [13, 12, 28, 18, 13, 16, 26, 14], freeze: 1, rh: { 1: 24 } });
      const fn = d.type === 'month' ? `${d.fnp}-${EN[+d.from.slice(5, 7) - 1]}-${d.from.slice(0, 4)}.xlsx` : isY ? `${d.fnp}-Yearly-${d.from.slice(0, 4)}.xlsx` : `${d.fnp}-${d.from}_to_${d.to}.xlsx`;
      saveBin(fn, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xlsx(sheets)); toast((d.type === 'month' ? 'মাসিক' : isY ? 'বাৎসরিক' : 'সময়কালের') + ' Excel রিপোর্ট তৈরি হয়েছে');
    } catch (e) { console.error('XLSXERR', e && e.stack); toast('Excel তৈরি হয়নি: ' + (e.message || '')); }
  }
  const monthXlsx = () => xlsxReport({ type: 'month', from: S.month + '-01', to: S.month + '-' + pad2(new Date(+S.month.slice(0, 4), +S.month.slice(5, 7), 0).getDate()) });
  // ---- PDF (মাস্টার ডিজাইন নির্দেশনা অনুযায়ী) ----
  const W = 1240, H = 1754, MM = W / 210, PX = 1.5625, PT = 2.0833, L = 15 * MM, R = W - 15 * MM, CW = R - L, TOP = 13 * MM, BOT = H - 17 * MM, RH = 56;
  const F = 'AhSans, "Hind Siliguri", "Noto Sans Bengali", system-ui, sans-serif';
  const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WD = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি'];
  const CCOL = { 'পরিবারের জন্য': '#2563eb', 'মেয়ের জন্য': '#db6b9a', 'নিজের জন্য': '#14a37f', 'স্ত্রীর জন্য': '#e0a100', 'বিদ্যুৎ বিল': '#6d5bd0' }, XCOL = ['#0ea5e9', '#f97316', '#84cc16', '#a855f7'];
  const strip = s => String(s == null ? '' : s).replace(/[\p{Extended_Pictographic}️‍]/gu, '').replace(/\s{2,}/g, ' ').trim();
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const mc = document.createElement('canvas').getContext('2d');
  const rec = ops => new Proxy({}, {
    get: (_, k) => k === 'measureText' ? t => mc.measureText(t) : k === 'createLinearGradient' ? (...a) => { const tk = { g: 1, a, s: [] }; return { tk, addColorStop: (o, c) => tk.s.push([o, c]) }; } : (...a) => ops.push([1, k, a]),
    set: (_, k, v) => { if (v && v.tk) ops.push([0, k, v.tk]); else { try { mc[k] = v; } catch (e) {} ops.push([0, k, v]); } return true; }
  });
  function build(d) {
    const out = []; let x, y, total = 0;
    const font = (sz, wt) => `${wt || 400} ${sz * PT}px ${F}`;
    const meas = (s, sz, wt) => { mc.font = font(sz, wt); return mc.measureText(String(s)).width; };
    const T = (s, px, cy, sz, wt, col, al) => { x.font = font(sz, wt); x.fillStyle = col || '#0f172a'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(strip(s), px, cy); };
    const fit = (s, mw, sz, wt) => { s = strip(s); if (meas(s, sz, wt) <= mw) return s; while (s.length > 1 && meas(s + '…', sz, wt) > mw) s = s.slice(0, -1); return s + '…'; };
    const wrap = (s, mw, sz, wt) => { const ws = strip(s).split(' '), ls = []; let c = ''; ws.forEach(w => { const t = c ? c + ' ' + w : w; if (meas(t, sz, wt) > mw && c) { ls.push(c); c = w; } else c = t; }); if (c) ls.push(c); return ls; };
    const RR = (a, b, w, h, fill, r, stroke, sw) => { x.beginPath(); x.roundRect(a, b, w, h, r || 0); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = sw || 1.5; x.stroke(); } };
    const grad = (a, b, c, e, st) => { const g = x.createLinearGradient(a, b, c, e); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
    const HL = (a, b, c, col, w) => { x.strokeStyle = col; x.lineWidth = w || 1.5; x.beginPath(); x.moveTo(a, b); x.lineTo(c, b); x.stroke(); };
    const np = () => { const o = []; out.push(o); x = rec(o); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); y = TOP; };
    const pair = (px, cy, lab, val, al, sz) => { const w1 = meas(lab, sz), w2 = meas(val, sz, 600), st = al === 'right' ? px - w1 - w2 : al === 'center' ? px - (w1 + w2) / 2 : px; T(lab, st, cy, sz, 400, '#475569'); T(val, st + w1, cy, sz, 600, '#0f172a'); };
    const sec = (t, small) => { RR(L, y + 6, P4(4), P4(15), '#2563eb', P4(3)); T(t, L + P4(12), y + 15, 12.5, 700, '#1e3a8a'); if (small) T(small, R, y + 15, 8.5, 500, '#94a3b8', 'right'); y += 48; };
    function P4(n) { return n * PX; }
    const lb = d.lb, mon = lb.big, net = d.I - d.E, multiM = d.from.slice(0, 7) !== d.to.slice(0, 7), isY = d.type === 'year';
    const cats = d.ge.map(([k, v]) => ({ k, v })), pcOf = v => d.E ? v / d.E * 100 : 0;
    const main = cats.slice(0, 5).filter(c => pcOf(c.v) >= 2), rest = cats.filter(c => !main.includes(c));
    const colMap = {}; let xi = 0; main.forEach(c => { colMap[c.k] = CCOL[c.k] || XCOL[xi++ % XCOL.length]; });
    const catCol = (k, type) => type === 'income' ? '#15803d' : (colMap[k] || '#94a3b8');
    const header = () => {
      const lw = 12 * MM; RR(L, y, lw, lw, grad(L, y, L + lw, y + lw, [[0, '#2563eb'], [1, '#1e40af']]), 3.2 * MM); T('৳', L + lw / 2, y + lw / 2, 19, 700, '#fff', 'center');
      T(d.brand, L + lw + P4(11), y + 12, d.brand.length > 12 ? 15 : 23, 700, '#1e40af'); T(lb.sub, L + lw + P4(11), y + lw - 10, 10.5, 500, '#475569');
      T(mon, R, y + 14, d.type === 'range' ? 15 : 19, 700, '#0f172a', 'right'); if (d.who) { const lab = 'প্রস্তুত করেছেন:', w2 = meas(d.who, 9, 600); T(lab, R - w2 - 8, y + lw - 10, 9, 400, '#64748b', 'right'); T(d.who, R, y + lw - 10, 9, 600, '#334155', 'right'); }
      y += lw + P4(9); RR(L, y, CW, P4(2.2), grad(L, 0, R, 0, [[0, '#2563eb'], [1, '#60a5fa']]), 2); y += P4(2.2) + P4(10);
    };
    const small = right => {
      const lw = 6.5 * MM; RR(L, y, lw, lw, grad(L, y, L + lw, y + lw, [[0, '#2563eb'], [1, '#1e40af']]), 2 * MM); T('৳', L + lw / 2, y + lw / 2, 10.5, 700, '#fff', 'center'); T(d.brand, L + lw + P4(7), y + lw / 2, 12, 700, '#1e40af'); T(right, R, y + lw / 2, 9.5, 500, '#64748b', 'right');
      y += lw + P4(6); RR(L, y, CW, P4(1.2), grad(L, 0, R, 0, [[0, '#2563eb'], [1, '#60a5fa']]), 1); y += P4(1.2) + P4(12);
    };
    // ---------- পেজ ১ ----------
    np(); header();
    const now = new Date(), stamp = toBn(now.getDate()) + '/' + toBn(now.getMonth() + 1) + '/' + toBn(now.getFullYear()) + ' ' + toBn(String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'));
    RR(L, y, CW, 50, '#f1f5f9', P4(7)); pair(L + P4(12), y + 25, lb.metaLab, mon, 'left', d.type === 'range' ? 8.4 : 9.2); pair(W / 2, y + 25, 'মোট লেনদেন: ', toBn(d.tx.length) + 'টি', 'center', d.type === 'range' ? 8.4 : 9.2); pair(R - P4(12), y + 25, 'তৈরি: ', stamp, 'right', 9.2); y += 50 + P4(12);
    const ni = d.tx.filter(t => t.type === 'income').length, ne = d.tx.filter(t => t.type === 'expense').length, rate = d.I > 0 ? net / d.I * 100 : null;
    const kp = [['মোট আয়', '+' + tk(d.I), '#15803d', '#16a34a', toBn(ni) + 'টি আয়ের লেনদেন'], ['মোট ব্যয়', '−' + tk(d.E), '#dc2626', '#ef4444', toBn(ne) + 'টি ব্যয়ের লেনদেন'], ['উদ্বৃত্ত', (net < 0 ? '−' : '') + tk(Math.abs(net)), '#2563eb', '#2563eb', 'আয় − ব্যয়']];
    if (rate != null) kp.push(['সঞ্চয়ের হার', toBn((Math.round(rate * 10) / 10).toString()) + '%', '#0d9488', '#0d9488', 'আয়ের তুলনায় উদ্বৃত্ত']);
    const gap = P4(9), kw = (CW - gap * (kp.length - 1)) / kp.length, kh = 23 * MM;
    kp.forEach((k, i) => { const kx = L + i * (kw + gap); RR(kx, y, kw, kh, '#fff', P4(9), '#e2e8f0', 1.5); x.save(); x.beginPath(); x.roundRect(kx, y, kw, kh, P4(9)); x.clip(); x.fillStyle = k[3]; x.fillRect(kx, y, kw, P4(3.5)); x.restore();
      T(k[0], kx + P4(10), y + 34, 9, 500, '#64748b'); T(fit(k[1], kw - P4(20) - (i === 3 ? 70 : 0), 17.5, 700), kx + P4(10), y + 74, 17.5, 700, k[2]); T(fit(k[4], kw - P4(20), 8), kx + P4(10), y + kh - 22, 8, 400, '#94a3b8');
      if (i === 3) { const cx = kx + kw - 42, cy = y + 74, rr = 21; x.lineWidth = 7; x.strokeStyle = '#e2e8f0'; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2); x.stroke(); const fr = Math.max(0, Math.min(1, rate / 100)); if (fr > 0) { x.strokeStyle = '#16a34a'; x.beginPath(); x.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr); x.stroke(); } x.lineCap = 'butt'; } });
    y += kh + P4(13);
    // আয় ও ব্যয়ের চিত্র
    sec('আয় ও ব্যয়ের চিত্র'); { const ch = 3 * 44 + P4(22); RR(L, y, CW, ch, '#fff', P4(10), '#e2e8f0', 1.5); const bx = L + P4(14) + 70, bw = CW - P4(28) - 70 - 150, base = Math.max(d.I, d.E, 1);
      [['আয়', d.I, '#16a34a', '+' + tk(d.I), '#15803d'], ['ব্যয়', d.E, '#ef4444', '−' + tk(d.E), '#dc2626'], ['উদ্বৃত্ত', Math.max(net, 0), '#2563eb', (net < 0 ? '−' : '') + tk(Math.abs(net)), net < 0 ? '#dc2626' : '#2563eb']].forEach((r, i) => { const cy = y + P4(11) + 22 + i * 44; T(r[0], L + P4(14), cy, 10, 500); RR(bx, cy - P4(5.5), bw, P4(11), '#eef2f7', 99); if (r[1] > 0) RR(bx, cy - P4(5.5), Math.max(P4(11), bw * r[1] / base), P4(11), r[2], 99); T(r[3], R - P4(14), cy, 10.5, 700, r[4], 'right'); });
      y += ch + P4(13); }
    // ব্যয়ের খাত
    sec('ব্যয়ের খাত'); { const lg = main.map(c => ({ k: c.k, v: c.v, c: colMap[c.k] })); if (rest.length) lg.push({ k: 'অন্যান্য', v: rest.reduce((a, c) => a + c.v, 0), c: '#94a3b8' });
      const dh = Math.max(50 * MM, lg.length * 44 + (rest.length ? 60 : 0)) + P4(22); RR(L, y, CW, dh, '#fff', P4(10), '#e2e8f0', 1.5);
      const sc = 50 * MM / 160, cx = L + P4(14) + 25 * MM, cy = y + dh / 2, r = 62 * sc, sw = 22 * sc; x.lineWidth = sw; x.lineCap = 'butt';
      if (!lg.length || d.E <= 0) { x.strokeStyle = '#eef2f7'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke(); } else { let a0 = -Math.PI / 2; const gp = 2 * sc / r; lg.forEach(s => { const sp = s.v / d.E * Math.PI * 2; x.strokeStyle = s.c; x.beginPath(); x.arc(cx, cy, r, a0 + (lg.length > 1 ? gp / 2 : 0), a0 + sp - (lg.length > 1 ? gp / 2 : 0)); x.stroke(); a0 += sp; }); }
      T('মোট ব্যয়', cx, cy - 22, 8, 400, '#64748b', 'center'); T(fit(tk(d.E), 2 * (r - sw / 2) - 10, 18, 700), cx, cy + 12, 18, 700, '#0f172a', 'center');
      const lx = L + P4(14) + 50 * MM + P4(16), lw2 = R - P4(14) - lx; let ly = y + P4(11) + 10; if (lg.length < 6) ly += (6 - lg.length) * 0;
      lg.forEach(s => { RR(lx, ly + 11, P4(10), P4(10), s.c, P4(3)); T(fit(s.k, lw2 - P4(12) - 36 * PX - 62 * PX - 30, 10), lx + P4(19), ly + 17, 10, 400); T(toBn(Math.round(pcOf(s.v))) + '%', lx + lw2 - 62 * PX - 14, ly + 17, 9.5, 400, '#64748b', 'right'); T(tk(s.v), lx + lw2, ly + 17, 10, 700, '#0f172a', 'right'); HL(lx, ly + 40, lx + lw2, '#f1f5f9'); ly += 44;
        if (s.k === 'অন্যান্য' && rest.length) { const ln = wrap('ছোট খাত: ' + rest.map(c => c.k + ' ' + tk(c.v)).join(', '), lw2 - P4(19), 8.3); ln.slice(0, 3).forEach(t => { T(t, lx + P4(19), ly + 8, 8.3, 400, '#94a3b8'); ly += 22; }); } });
      y += dh + P4(13); }
    // স্মার্ট আর্থিক বিশ্লেষণ
    if (d.ins) { sec('স্মার্ট আর্থিক বিশ্লেষণ'); const i = d.ins, bh = 84; x.fillStyle = '#eff6ff'; x.beginPath(); x.roundRect(L, y, CW, bh, [0, P4(9), P4(9), 0]); x.fill(); x.fillStyle = '#2563eb'; x.fillRect(L, y, P4(4), bh);
      const bigW = i.big ? meas(strip(i.big), 20, 700) + P4(12) : 0; T(fit(i.title, CW - P4(40) - bigW, 11, 700), L + P4(18), y + 28, 11, 700, '#1e3a8a'); const dl = wrap(i.cs || i.sub || '', CW - P4(40) - bigW, 9); dl.slice(0, 2).forEach((t, k) => T(t, L + P4(18), y + 55 + k * 22, 9, 400, '#475569')); if (i.big) T(strip(i.big), R - P4(14), y + bh / 2, 20, 700, '#2563eb', 'right'); y += bh + P4(13); }
    // মাসিক পর্যবেক্ষণ
    if (d.obs.length) { sec(d.type === 'month' ? 'মাসিক পর্যবেক্ষণ' : 'পর্যবেক্ষণ'); const lines = d.obs.map(o => wrap(o, CW - P4(28) - P4(16), 10)), hh = lines.reduce((a, l) => a + l.length * 32 + 9, 0) + P4(20); RR(L, y, CW, hh, '#fff', P4(10), '#e2e8f0', 1.5); let oy = y + P4(10) + 14;
      lines.forEach(l => { x.fillStyle = '#2563eb'; x.beginPath(); x.arc(L + P4(14) + 5, oy + 1, P4(3.5), 0, Math.PI * 2); x.fill(); l.forEach((t, k) => { T(t, L + P4(14) + P4(16), oy + k * 32, 10); }); oy += l.length * 32 + 9; }); y += hh + P4(8); }
    // ---------- পেজ ২ ----------
    np(); small('বিশ্লেষণ · ' + lb.short);
    const areaChart = (title, vals, xl, o) => { const n = vals.length; sec(title, o.right);
    { const ch = 330 + 90, px0 = L + P4(14) + 58, px1 = R - P4(14) - 6, py0 = y + P4(16) + 16, py1 = py0 + 280; RR(L, y, CW, ch, '#fff', P4(10), '#e2e8f0', 1.5);
      const mxv = Math.max(...vals, 1), raw = mxv / 3, pw = Math.pow(10, Math.floor(Math.log10(raw))), nn = raw / pw, step = (nn <= 1 ? 1 : nn <= 2 ? 2 : nn <= 2.5 ? 2.5 : nn <= 5 ? 5 : 10) * pw, top = step * 3;
      for (let i = 0; i <= 3; i++) { const gy = py1 - (py1 - py0) * i / 3; HL(px0, gy, px1, '#e2e8f0', 1.5); T(toBn(Math.round(step * i)), px0 - 10, gy, 8, 400, '#94a3b8', 'right'); }
      const xs = i => n === 1 ? (px0 + px1) / 2 : px0 + (px1 - px0) * i / (n - 1), ys = v => py1 - (py1 - py0) * v / top;
      for (let i = 0; i < n; i++) T(xl[i], xs(i), py1 + 20, n > 28 ? 6.8 : n > 12 ? 7.6 : 8.2, 400, '#94a3b8', 'center');
      const pts = vals.map((v, i) => [xs(i), ys(v)]); const curve = () => { x.moveTo(pts[0][0], pts[0][1]); for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, c = v => Math.max(py0, Math.min(py1, v)); x.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, c(p1[1] + (p2[1] - p0[1]) / 6), p2[0] - (p3[0] - p1[0]) / 6, c(p2[1] - (p3[1] - p1[1]) / 6), p2[0], p2[1]); } };
      if (pts.length > 1) { x.beginPath(); curve(); x.lineTo(pts[pts.length - 1][0], py1); x.lineTo(pts[0][0], py1); x.closePath(); x.fillStyle = grad(0, py0, 0, py1, [[0, 'rgba(37,99,235,.28)'], [1, 'rgba(37,99,235,.02)']]); x.fill(); x.beginPath(); curve(); x.strokeStyle = '#2563eb'; x.lineWidth = P4(2.4); x.lineJoin = 'round'; x.stroke(); }
      const avg = vals.reduce((a, b) => a + b, 0) / n, ay = ys(avg); x.setLineDash([8, 6]); HL(px0, ay, px1, '#94a3b8', 1.8); x.setLineDash([]); T('গড় ' + tk(Math.round(avg)), px1, ay - 12, 8, 500, '#64748b', 'right');
      let pk = 0; vals.forEach((v, i) => { if (v > vals[pk]) pk = i; }); if (vals[pk] > 0) { const [qx, qy] = pts[pk]; x.beginPath(); x.arc(qx, qy, 9, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(qx, qy, 6, 0, Math.PI * 2); x.fillStyle = '#2563eb'; x.fill(); const lab = o.peak(pk) + ' · ' + tk(vals[pk]), lw3 = meas(lab, 8, 600) + 26, lx2 = Math.max(px0, Math.min(px1 - lw3, qx - lw3 / 2)); RR(lx2, qy - 52, lw3, 30, '#0f172a', 15); T(lab, lx2 + lw3 / 2, qy - 37, 8, 600, '#fff', 'center'); }
      const nt = o.note; wrap(nt, CW - P4(28), 8.3).slice(0, 2).forEach((t, k) => T(t, L + P4(14), py1 + 52 + k * 22, 8.3, 400, '#94a3b8')); y += ch + P4(14); } };
    const exs = d.tx.filter(t => t.type === 'expense'), unit = d.days <= 31 ? 'd' : d.days <= 92 ? 'w' : 'm';
    const bi = t => { const dd = diffDays(d.from, t.date); return unit === 'd' ? dd : unit === 'w' ? Math.floor(dd / 7) : (+t.date.slice(0, 4) - +d.from.slice(0, 4)) * 12 + (+t.date.slice(5, 7) - +d.from.slice(5, 7)); };
    const nb = unit === 'd' ? d.days : unit === 'w' ? Math.ceil(d.days / 7) : (+d.to.slice(0, 4) - +d.from.slice(0, 4)) * 12 + (+d.to.slice(5, 7) - +d.from.slice(5, 7)) + 1;
    const dv = Array(nb).fill(0), xl = Array.from({ length: nb }, (_, i) => unit === 'd' ? toBn(+addDays(d.from, i).slice(8)) : unit === 'w' ? 'সপ্তাহ ' + toBn(i + 1) : MS[(+d.from.slice(5, 7) - 1 + i) % 12]);
    exs.forEach(t => { const k = bi(t); if (k >= 0 && k < nb) dv[k] += +t.amt || 0; });
    let outl = null; if (exs.length >= 4) { const big = exs.slice().sort((a, b) => b.amt - a.amt)[0], k = bi(big), oth = dv.map((v, i) => i === k ? v - big.amt : v); if (big.amt >= 3 * Math.max(...oth, 1)) { outl = big; dv[k] -= big.amt; } }
    const avgDay = (d.E - (outl ? +outl.amt : 0)) / d.days, bname = i => unit === 'd' ? dlab(addDays(d.from, i)) : unit === 'w' ? 'সপ্তাহ ' + toBn(i + 1) : MN[(+d.from.slice(5, 7) - 1 + i) % 12];
    const unitNote = unit === 'w' ? 'প্রতিটি বিন্দু একটি সপ্তাহের মোট ব্যয়। সপ্তাহ ১: ' + dlab(d.from) + ' থেকে, সপ্তাহ ' + toBn(nb) + ': ' + dlab(addDays(d.from, (nb - 1) * 7)) + ' থেকে।' : unit === 'm' ? 'প্রতিটি বিন্দু একটি মাসের মোট ব্যয়।' : 'প্রতিটি বিন্দু ওই দিনের মোট ব্যয় দেখাচ্ছে।';
    const exNote = outl ? 'চার্ট থেকে বাদ: ' + dlab(outl.date) + ' তারিখের ' + strip(outl.item || outl.cat || '') + ' (' + tk(+outl.amt) + ') — অন্য সব সময়ের তুলনায় অস্বাভাবিক বড় একক ব্যয়।' : unitNote;
    const exRight = (outl ? strip(outl.item || outl.cat) + ' বাদে · ' : '') + 'গড় দৈনিক ' + tk(Math.round(avgDay)), unitTitle = unit === 'd' ? 'দৈনিক ব্যয়' : unit === 'w' ? 'সাপ্তাহিক ব্যয়' : 'মাসওয়ারি ব্যয়';
    const avg = avgDay, span = d.days;
    const ensure = h => { if (y + h > BOT) { np(); small(); } };
    const act = d.months.filter(m => m.has && m.n > 0), m0 = act.length ? act[0].k : 1, mc2 = Math.max(1, +d.to.slice(5, 7) - m0 + 1);
    const colChart = () => { sec('মাসওয়ারি আয় ও ব্যয়', 'প্রতি মাসে আয় ও ব্যয়ের তুলনা');
      const ch = 400, px0 = L + P4(14) + 58, px1 = R - P4(14) - 6, py0 = y + P4(16) + 40, py1 = py0 + 250; RR(L, y, CW, ch, '#fff', P4(10), '#e2e8f0', 1.5);
      const ms = d.months, mxv = Math.max(...ms.map(m => Math.max(m.I, m.E)), 1), raw = mxv / 3, pw = Math.pow(10, Math.floor(Math.log10(raw))), nn = raw / pw, step = (nn <= 1 ? 1 : nn <= 2 ? 2 : nn <= 2.5 ? 2.5 : nn <= 5 ? 5 : 10) * pw, top = step * 3;
      for (let i = 0; i <= 3; i++) { const gy = py1 - (py1 - py0) * i / 3; HL(px0, gy, px1, '#e2e8f0', 1.5); T(toBn(Math.round(step * i)), px0 - 10, gy, 8, 400, '#94a3b8', 'right'); }
      const slot = (px1 - px0) / 12, bw = Math.min(16 * PX, slot / 2 - 4), gp = 2 * PX, r4 = 4 * PX;
      ms.forEach((m, i) => { const cx = px0 + slot * (i + .5); T(MS[i], cx, py1 + 22, 8, 400, '#94a3b8', 'center'); if (!m.has) return;
        [[m.I, '#16a34a', cx - gp / 2 - bw], [m.E, '#ef4444', cx + gp / 2]].forEach(([v, c, bx]) => { const h = (py1 - py0) * v / top; if (h > 0.5) { const rr = Math.min(r4, h); x.fillStyle = c; x.beginPath(); x.roundRect(bx, py1 - h, bw, h, [rr, rr, 0, 0]); x.fill(); } }); });
      let lx = R - P4(14); [['ব্যয়', '#ef4444'], ['আয়', '#16a34a']].forEach(([t, c]) => { const w = meas(t, 9); T(t, lx, y + 38, 9, 500, '#475569', 'right'); RR(lx - w - P4(16), y + 38 - P4(5), P4(10), P4(10), c, 2); lx -= w + P4(30); });
      y += ch + P4(14); };
    if (isY) { ensure(48 + 400 + 16); colChart(); ensure(490); }
    areaChart(unitTitle, dv, xl, { right: exRight, note: exNote, peak: bname });
    // শীর্ষ ৫ ব্যয় | আয়ের উৎস
    ensure(60 + 5 * 86 + 10);
    { const colW = (CW - P4(14)) / 2, x0 = L, x1 = L + colW + P4(14), y0 = y; const sec2 = (t, a) => { RR(a, y0 + 6, P4(4), P4(15), '#2563eb', P4(3)); T(t, a + P4(12), y0 + 15, 12.5, 700, '#1e3a8a'); };
      sec2('শীর্ষ ৫ ব্যয়', x0); sec2('আয়ের উৎস', x1); let ty = y0 + 56; const top5 = exs.slice().sort((a, b) => b.amt - a.amt).slice(0, 5), mx = top5[0] ? +top5[0].amt : 1;
      top5.forEach((t, i) => { RR(x0, ty + 2, P4(22), P4(22), '#1e3a8a', 99); T(toBn(i + 1), x0 + P4(11), ty + 2 + P4(11), 9.5, 700, '#fff', 'center'); const mx0 = x0 + P4(31), mw = colW - P4(31); T(fit(t.item || t.cat || 'ব্যয়', mw - 120, 10), mx0, ty + 10, 10, 500); T(tk(+t.amt), x0 + colW, ty + 10, 10, 700, '#0f172a', 'right'); RR(mx0, ty + 36, mw, P4(6), '#eef2f7', 99); RR(mx0, ty + 36, Math.max(P4(6), mw * t.amt / mx), P4(6), catCol(t.cat, 'expense'), 99); T(fit(dlab(t.date) + ' · ' + (t.cat || ''), mw, 8.2), mx0, ty + 62, 8.2, 400, '#94a3b8'); ty += 86; });
      if (!top5.length) T(lb.per + ' কোনো ব্যয় নেই', x0, ty + 10, 9.5, 400, '#94a3b8');
      let iy = y0 + 56; if (d.gi.length) { const gc = ['#15803d', '#4ade80']; let sx = x1; d.gi.forEach(([k, v], i) => { const w = colW * v / d.I; RR(sx, iy, w, P4(16), gc[i % 2], 0); sx += w; }); x.save(); x.globalCompositeOperation = 'destination-over'; x.restore(); iy += P4(16) + P4(10); d.gi.forEach(([k, v], i) => { T(fit(k, colW - 190, 10), x1 + P4(14), iy + 18, 10); RR(x1, iy + 11, P4(8), P4(8), gc[i % 2], 2); T(tk(v), x1 + colW - 56, iy + 18, 10, 700, '#15803d', 'right'); T(toBn(Math.round(v / d.I * 100)) + '%', x1 + colW, iy + 18, 9.5, 400, '#94a3b8', 'right'); HL(x1, iy + 40, x1 + colW, '#f1f5f9'); iy += 44; }); } else T(lb.per + ' কোনো আয় নেই', x1, iy + 10, 9.5, 400, '#94a3b8');
      y = y0 + 56 + 5 * 86 + P4(6); }
    // গুরুত্বপূর্ণ পরিসংখ্যান
    ensure(48 + 2 * (104 + P4(8)) + 10);
    sec('গুরুত্বপূর্ণ পরিসংখ্যান'); { const exd = new Set(exs.map(t => t.date)).size, bigE = exs.slice().sort((a, b) => b.amt - a.amt)[0], bigI = d.tx.filter(t => t.type === 'income').sort((a, b) => b.amt - a.amt)[0];
      const bm = (f, pick) => { const a = act.slice(); if (!a.length) return null; return a.reduce((b, c) => pick(f(c), f(b)) ? c : b); }, mxE = bm(m => m.E, (a, b) => a > b), mxN = bm(m => m.net, (a, b) => a > b), yst = [['মোট লেনদেন', toBn(d.tx.length) + 'টি', 'আয় ' + toBn(ni) + ' · ব্যয় ' + toBn(ne)], ['গড় মাসিক আয়', tk(Math.round(d.I / mc2)), toBn(mc2) + ' মাসের হিসাবে'], ['গড় মাসিক ব্যয়', tk(Math.round(d.E / mc2)), toBn(mc2) + ' মাসের হিসাবে'], ['গড় মাসিক সঞ্চয়', (net < 0 ? '−' : '') + tk(Math.abs(Math.round(net / mc2))), toBn(mc2) + ' মাসের হিসাবে'], ['সবচেয়ে বেশি ব্যয়ের মাস', mxE ? MN[mxE.k - 1] : '—', mxE ? tk(mxE.E) : ''], ['সবচেয়ে বেশি সঞ্চয়ের মাস', mxN ? MN[mxN.k - 1] : '—', mxN ? (mxN.net < 0 ? '−' : '') + tk(Math.abs(mxN.net)) : '']];
      const st = isY ? yst : [['মোট লেনদেন', toBn(d.tx.length) + 'টি', 'আয় ' + toBn(ni) + ' · ব্যয় ' + toBn(ne)], ['গড় দৈনিক ব্যয়', tk(Math.round(avg)), toBn(span) + ' দিনের হিসাবে'], ['ব্যয়ের দিন', toBn(exd) + ' দিন', toBn(span) + ' দিনের মধ্যে']];
      if (bigE && !isY) st.push(['সবচেয়ে বড় একক ব্যয়', tk(+bigE.amt), dlab(bigE.date) + ' · ' + strip(bigE.item || bigE.cat || '')]); if (bigI && !isY) st.push(['সবচেয়ে বড় একক আয়', tk(+bigI.amt), dlab(bigI.date) + ' · ' + strip(bigI.item || bigI.cat || ''), 2]);
      const g8 = P4(8), cw = (CW - 2 * g8) / 3, ch = 104; let col = 0, ry = y; st.forEach(s => { const sp = s[3] || 1; if (col + sp > 3) { col = 0; ry += ch + g8; } const sx = L + col * (cw + g8), w = cw * sp + g8 * (sp - 1); RR(sx, ry, w, ch, '#f8fafc', P4(9), '#e2e8f0', 1.5); T(s[0], sx + P4(11), ry + 24, 8.8, 400, '#64748b'); T(fit(s[1], w - P4(22), 13, 700), sx + P4(11), ry + 55, 13, 700); T(fit(s[2], w - P4(22), 8.3), sx + P4(11), ry + 84, 8.3, 400, '#94a3b8'); col += sp; }); y = ry + ch + P4(14); }
    const totRow = () => { HL(L, y, R, '#1e3a8a', 3); x.fillStyle = '#eff6ff'; x.fillRect(L, y, CW, RH); T(lb.tot + ': আয় ' + tk(d.I) + ' · ব্যয় ' + tk(d.E), L + P4(8), y + RH / 2 + 2, 10.5, 700); const nv = (net < 0 ? '−' : '') + tk(Math.abs(net)); T(nv, R - P4(8), y + RH / 2 + 2, 10.5, 700, '#2563eb', 'right'); T('নিট', R - P4(8) - meas(nv, 10.5, 700) - 10, y + RH / 2 + 2, 10.5, 500, '#475569', 'right'); y += RH + P4(13); };
    const sumBox = () => { const sh = 118; RR(L, y, CW, sh, '#f8fafc', P4(11), '#1e3a8a', P4(1.6)); [['মোট আয়', '+' + tk(d.I), '#15803d'], ['মোট ব্যয়', '−' + tk(d.E), '#dc2626'], ['উদ্বৃত্ত', (net < 0 ? '−' : '') + tk(Math.abs(net)), '#2563eb']].forEach((s, k) => { const sx = L + P4(16) + k * ((CW - P4(32)) / 3); T(s[0], sx, y + 32, 9, 400, '#64748b'); T(s[1], sx, y + 76, 16, 700, s[2]); }); y += sh + P4(14); };
    const signoff = () => { const nh = 33 * MM, lw4 = (CW - P4(16)) * 1.5 / 2.5, rx = L + lw4 + P4(16); RR(L, y, lw4, nh, '#fff', P4(10), '#e2e8f0', 1.5); T('মন্তব্য', L + P4(12), y + 26, 9.5, 600, '#475569'); x.setLineDash([6, 5]); [1, 2, 3].forEach(k => HL(L + P4(12), y + 48 + k * 7 * MM - 12, L + lw4 - P4(12), '#cbd5e1', 1.5)); x.setLineDash([]); HL(rx + P4(25), y + nh - 44, R - P4(25), '#94a3b8', 1.8); T('প্রস্তুতকারকের স্বাক্ষর', rx + (R - rx) / 2, y + nh - 24, 9, 400, '#475569', 'center'); if (d.who) T(d.who, rx + (R - rx) / 2, y + nh - 4, 8.5, 600, '#334155', 'center'); y += nh; };
    const yearTables = () => {
      ensure(48 + 46 + 13 * RH + 24); sec('মাসওয়ারি সারাংশ');
      const cI = L + CW * .36, cE = L + CW * .53, cN = L + CW * .70, cb = L + CW * .74, cbw = CW * .12; RR(L, y, CW, 46, '#1e3a8a', P4(7)); const hy = y + 23;
      T('মাস', L + P4(8), hy, 9, 600, '#fff'); T('আয়', cI, hy, 9, 600, '#fff', 'right'); T('ব্যয়', cE, hy, 9, 600, '#fff', 'right'); T('উদ্বৃত্ত', cN, hy, 9, 600, '#fff', 'right'); T('সঞ্চয়ের হার', cb, hy, 9, 600, '#fff'); y += 46;
      const nvT = v => (v < 0 ? '−' : '') + tk(Math.abs(v)), rt = (cx, ry, rate) => { if (rate == null) { T('—', R - P4(8), ry + RH / 2, 10, 400, '#94a3b8', 'right'); return; } const ok = rate >= 0; RR(cb, ry + RH / 2 - P4(3), cbw, P4(6), '#eef2f7', 99); if (ok && rate > 0) RR(cb, ry + RH / 2 - P4(3), Math.max(P4(6), cbw * Math.min(1, rate / 100)), P4(6), '#0d9488', 99); T(toBn(Math.round(rate)) + '%', R - P4(8), ry + RH / 2, 10, 600, ok ? '#0d9488' : '#dc2626', 'right'); };
      d.months.forEach((m, i) => { const ry = y, on = m.has && m.n > 0; if (i % 2 === 1) { x.fillStyle = '#f8fafc'; x.fillRect(L, ry, CW, RH); } if (i > 0) HL(L, ry, R, '#eef2f7', 1.5);
        T(MN[i], L + P4(8), ry + RH / 2, 10, 600, on ? '#1e3a8a' : '#94a3b8');
        if (!on) { [cI, cE, cN].forEach(c => T('—', c, ry + RH / 2, 10, 400, '#94a3b8', 'right')); T('—', R - P4(8), ry + RH / 2, 10, 400, '#94a3b8', 'right'); }
        else { T(m.I ? '+' + tk(m.I) : tk(0), cI, ry + RH / 2, 10, 600, m.I ? '#15803d' : '#94a3b8', 'right'); T(m.E ? '−' + tk(m.E) : tk(0), cE, ry + RH / 2, 10, 600, m.E ? '#dc2626' : '#94a3b8', 'right'); T(nvT(m.net), cN, ry + RH / 2, 10, 700, m.net < 0 ? '#dc2626' : '#2563eb', 'right'); rt(cb, ry, m.rate); }
        y += RH; });
      x.fillStyle = '#eff6ff'; x.fillRect(L, y, CW, RH); HL(L, y, R, '#1e3a8a', P4(2)); T('বছরের মোট', L + P4(8), y + RH / 2 + 2, 10.5, 700, '#1e3a8a'); T('+' + tk(d.I), cI, y + RH / 2 + 2, 10.5, 700, '#15803d', 'right'); T('−' + tk(d.E), cE, y + RH / 2 + 2, 10.5, 700, '#dc2626', 'right'); T(nvT(net), cN, y + RH / 2 + 2, 10.5, 700, net < 0 ? '#dc2626' : '#2563eb', 'right'); rt(cb, y + 2, d.I > 0 ? net / d.I * 100 : null); y += RH + P4(16);
      if (d.ge.length) { let cont = false; const cV = L + CW * .56, cP = L + CW * .74;
        const hd = () => { sec(cont ? 'খাতওয়ারি ব্যয় — চলমান' : 'খাতওয়ারি ব্যয়'); RR(L, y, CW, 46, '#1e3a8a', P4(7)); const h2 = y + 23; T('খাত', L + P4(8), h2, 9, 600, '#fff'); T('বছরে মোট', cV, h2, 9, 600, '#fff', 'right'); T('শতাংশ', cP, h2, 9, 600, '#fff', 'right'); T('গড় মাসিক', R - P4(8), h2, 9, 600, '#fff', 'right'); y += 46; cont = true; };
        ensure(48 + 46 + 3 * RH + 10); hd();
        d.ge.forEach(([k, v], i) => { if (y + RH > BOT) { np(); small(); hd(); } const ry = y; if (i % 2 === 1) { x.fillStyle = '#f8fafc'; x.fillRect(L, ry, CW, RH); } if (i > 0) HL(L, ry, R, '#eef2f7', 1.5);
          const cc = catCol(k, 'expense'), cwid = Math.min(CW * .5, meas(k, 9, 600) + P4(18)); RR(L + P4(6), ry + RH / 2 - 17, cwid, 34, rgba(cc, .1), 99); T(fit(k, cwid - P4(14), 9, 600), L + P4(6) + cwid / 2, ry + RH / 2, 9, 600, cc, 'center');
          T(tk(v), cV, ry + RH / 2, 10, 700, '#dc2626', 'right'); T(toBn((Math.round(v / d.E * 1000) / 10).toString()) + '%', cP, ry + RH / 2, 10, 400, '#475569', 'right'); T(tk(Math.round(v / mc2)), R - P4(8), ry + RH / 2, 10, 500, '#475569', 'right'); y += RH; }); y += P4(10); }
    };
    if (isY) { yearTables(); if (!d.detail) { ensure(118 + P4(14) + 33 * MM + 10); sumBox(); signoff(); } }
    if (!isY || d.detail) {
    // ---------- লেনদেনের পেজ ----------
    let bal = 0; const rows = d.tx.map((t, i) => { if (t.type === 'income') bal += +t.amt || 0; else if (t.type === 'expense') bal -= +t.amt || 0; return { t, bal, i }; });
    const hdrH = 46, tailNeed = RH + 22 + 118 + 24 + 33 * MM, newPg = (cont, rt) => { np(); small(rt); sec(cont ? 'লেনদেনের বিস্তারিত — চলমান' : 'লেনদেনের বিস্তারিত'); return y; };
    const y0 = (() => { const sv = y; np(); small('লেনদেন · ' + lb.short); const a = y + 48 + hdrH; out.pop(); return a; })();
    const capN = Math.floor((BOT - y0) / RH), cap1 = Math.floor((BOT - y0 - 34) / RH);
    let pgs = [], q = 0; if (!rows.length) pgs = [[]]; else while (q < rows.length) { const c = pgs.length ? capN : cap1; pgs.push(rows.slice(q, q + c)); q += c; }
    const lastUsed = pgs[pgs.length - 1].length * RH + (pgs.length === 1 ? 34 : 0) || RH; if (!(BOT - y0 - lastUsed - RH >= tailNeed)) { let take = Math.min(3, pgs[pgs.length - 1].length), all = pgs[pgs.length - 1]; let moved = []; if (all.length > 3) { moved = all.slice(-3); pgs[pgs.length - 1] = all.slice(0, -3); } else if (pgs.length > 1) { const prev = pgs[pgs.length - 2]; const k = Math.min(Math.max(0, 3 - all.length), prev.length - 1); moved = prev.slice(prev.length - k).concat(all); pgs[pgs.length - 2] = prev.slice(0, prev.length - k); pgs.pop(); } else { moved = all; pgs[0] = []; } pgs.push(moved); }
    let seen = 0; pgs.forEach((pg, pi) => { newPg(pi > 0, 'লেনদেন · ' + lb.short); if (pg.length) T(toBn(pg[0].i + 1) + ' – ' + toBn(pg[pg.length - 1].i + 1) + ' নং লেনদেন', R, y - 33, 8.5, 500, '#94a3b8', 'right');
      const cx = [L, L + 21 * MM, L + 21 * MM + 74 * MM, L + 21 * MM + 74 * MM + 34 * MM, L + 21 * MM + 74 * MM + 34 * MM + 26 * MM + 25 * MM - 0]; RR(L, y, CW, hdrH, '#1e3a8a', P4(7)); const hy = y + hdrH / 2;
      T('তারিখ', L + P4(8), hy, 9, 600, '#fff'); T('লেনদেনের বিবরণ', L + 21 * MM + P4(8), hy, 9, 600, '#fff'); T('খাত', L + 95 * MM + P4(8), hy, 9, 600, '#fff'); T('পরিমাণ', R - 25 * MM - P4(8), hy, 9, 600, '#fff', 'right'); T('জের', R - P4(8), hy, 9, 600, '#fff', 'right'); y += hdrH;
      if (!pg.length) { T(lb.per + ' কোনো লেনদেন নেই', L + P4(8), y + RH / 2, 10, 400, '#94a3b8'); y += RH; }
      pg.forEach((r, ri) => { const t = r.t, ry = y, prev = r.i > 0 ? rows[r.i - 1].t.date : null, dateStart = t.date !== prev || ri === 0;
        if (r.i % 2 === 1) { x.fillStyle = '#f8fafc'; x.fillRect(L, ry, CW, RH); } if (t.date !== prev && r.i > 0) HL(L, ry, R, '#cbd5e1', P4(1.4)); else if (ri > 0) HL(L, ry, R, '#eef2f7', 1.5);
        if (dateStart) { const fl = dlab(t.date), dl2 = !multiM ? toBn(+t.date.slice(8)) : meas(fl, 10, 700) <= 21 * MM - P4(12) ? fl : toBn(+t.date.slice(8)) + ' ' + MS[+t.date.slice(5, 7) - 1]; T(dl2, L + P4(8), ry + 18, multiM ? 10 : 10.5, 700, '#1e3a8a'); T(WD[new Date(+t.date.slice(0, 4), +t.date.slice(5, 7) - 1, +t.date.slice(8)).getDay()], L + P4(8), ry + 40, 7.8, 400, '#94a3b8'); }
        const dx = L + 21 * MM + P4(8), dw = 74 * MM - P4(16), nm = t.item || t.cat || TL[t.type] || ''; T(fit(nm, dw, 9.8, 500), dx, t.note ? ry + 19 : ry + RH / 2, 9.8, 500); if (t.note) T(fit(t.note, dw, 7.8), dx, ry + 41, 7.8, 400, '#94a3b8');
        const cn = t.cat || TL[t.type] || '', cc = catCol(t.cat || '', t.type), cwid = Math.min(34 * MM - P4(10), meas(cn, 8.2, 600) + P4(16)), chx = L + 95 * MM + P4(2); RR(chx, ry + RH / 2 - 16, cwid, 32, rgba(cc, .1), 99); T(fit(cn, cwid - P4(14), 8.2, 600), chx + cwid / 2, ry + RH / 2, 8.2, 600, cc, 'center');
        const inc = t.type === 'income', ex = t.type === 'expense'; T((inc ? '+' : ex ? '−' : '') + tk(+t.amt || 0), R - 25 * MM - P4(8), ry + RH / 2, 9.8, 700, inc ? '#15803d' : ex ? '#dc2626' : '#334155', 'right'); T(tk(r.bal), R - P4(8), ry + RH / 2, 9.8, 500, '#475569', 'right'); y += RH; });
      if (pi === 0) { T('জের = ওই লেনদেন পর্যন্ত ' + lb.tot.split(' ')[0] + ' জমা-খরচের হিসাব।', L, y + 18, 8.3, 400, '#94a3b8'); y += 34; }
      if (pi === pgs.length - 1) { totRow(); sumBox(); signoff(); } });
    }
    total = out.length; out.forEach((o, i) => { x = rec(o); const fy = H - 8 * MM; HL(L, fy - 29, R, '#e2e8f0', 1.5); T(d.brand + ' • ' + lb.short + ' • ' + lb.sub, L, fy - 12, 8.2, 400, '#94a3b8'); T('পৃষ্ঠা ' + toBn(i + 1) + ' / ' + toBn(total), R, fy - 12, 8.2, 400, '#94a3b8', 'right'); });
    return out;
  }
  const b64u8 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  // প্রতিটি পেজ ৪x (≈৬০০ dpi) রেজোলিউশনে ছোট ছোট ফালিতে এঁকে ছবি করা হয় — ফোনের মেমরি ঠিক রেখে খুব স্পষ্ট লেখা
  const SC = 4, BH = 220;
  function bands(ops) {
    const res = [];
    for (let y0 = 0; y0 < H; y0 += BH) {
      const h = Math.min(BH, H - y0), cv = document.createElement('canvas'); cv.width = W * SC; cv.height = h * SC; const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.scale(SC, SC); g.translate(0, -y0);
      ops.forEach(([t, k, a]) => { if (t === 0) { if (a && a.g) { const gr = g.createLinearGradient(...a.a); a.s.forEach(([o, c]) => gr.addColorStop(o, c)); g[k] = gr; } else g[k] = a; } else if (k === 'roundRect' && !g.roundRect) g.rect(a[0], a[1], a[2], a[3]); else g[k](...a); });
      res.push({ y0, h, j: b64u8(cv.toDataURL('image/jpeg', .93).split(',')[1]) }); cv.width = cv.height = 1;
    }
    return res;
  }
  function pdfOf(pgs) {
    const enc = new TextEncoder(), parts = [], off = []; let len = 0, id = 3; const push = u => { if (typeof u === 'string') u = enc.encode(u); parts.push(u); len += u.length; };
    const obj = (n, body) => { off[n] = len; push(`${n} 0 obj\n`); body.forEach(push); push('\nendobj\n'); };
    push('%PDF-1.4\n'); const pageIds = []; const objs = [];
    pgs.forEach(bs => { const pid = id++, cid = id++, imgs = bs.map(() => id++); pageIds.push(pid);
      const cs = bs.map((b, i) => `q 595 0 0 ${(842 * b.h / H).toFixed(3)} 0 ${(842 - 842 * (b.y0 + b.h) / H).toFixed(3)} cm /B${i} Do Q`).join('\n');
      objs.push([pid, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << ${bs.map((_, i) => `/B${i} ${imgs[i]} 0 R`).join(' ')} >> >> /Contents ${cid} 0 R >>`]]);
      objs.push([cid, [`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`]]);
      bs.forEach((b, i) => objs.push([imgs[i], [`<< /Type /XObject /Subtype /Image /Width ${W * SC} /Height ${b.h * SC} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.j.length} >>\nstream\n`, b.j, '\nendstream']])); });
    obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']); obj(2, [`<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map(i => `${i} 0 R`).join(' ')}] >>`]);
    objs.forEach(([n, b]) => obj(n, b));
    const xr = len, tot = id; push(`xref\n0 ${tot}\n0000000000 65535 f \n`); for (let i = 1; i < tot; i++) push(String(off[i]).padStart(10, '0') + ' 00000 n \n');
    push(`trailer\n<< /Size ${tot} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
    const o = new Uint8Array(len); let p = 0; parts.forEach(u => { o.set(u, p); p += u.length; }); return o;
  }
  async function pdfReport(o) {
    try {
      const today = todayStr(); if (o.from > o.to) { toast('শুরুর তারিখ শেষ তারিখের পরে হতে পারে না'); return; } if (o.from > today) { toast('এই সময়কালে কোনো লেনদেন নেই — রিপোর্ট বানানো হয়নি'); return; }
      const d = data(o); if (!d.tx.length) { toast('এই সময়কালে কোনো লেনদেন নেই — রিপোর্ট বানানো হয়নি'); return; }
      if (document.fonts) { await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(`${w} 20px AhSans`, 'আমার'))).catch(() => {}); await document.fonts.ready; }
      if (!d.ok) throw new Error('হিসাব মেলেনি'); const pgs = build(d).map(q => bands(q));
      const fn = d.type === 'month' ? `${d.fnp}-${EN[+d.from.slice(5, 7) - 1]}-${d.from.slice(0, 4)}.pdf` : d.type === 'year' ? `${d.fnp}-Yearly-${d.from.slice(0, 4)}.pdf` : `${d.fnp}-${d.from}_to_${d.to}.pdf`;
      saveBin(fn, 'application/pdf', pdfOf(pgs)); toast((d.type === 'month' ? 'মাসিক' : d.type === 'year' ? 'বাৎসরিক' : 'সময়কালের') + ' PDF রিপোর্ট তৈরি হয়েছে');
    } catch (e) { console.error('PDFERR', e && e.stack); toast('PDF তৈরি হয়নি: ' + (e.message || '')); }
  }

  // ---- ব্যক্তির স্টেটমেন্ট ও পেমেন্ট রশিদ (PDF / ছবি) ----
  function replay(ops, g) { ops.forEach(([t, k, a]) => { if (t === 0) g[k] = a; else if (k === 'roundRect' && !g.roundRect) g.rect(a[0], a[1], a[2], a[3]); else g[k](...a); }); }
  const dsp = d => d ? toBn(d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4)) : '';
  function docOps(spec) {
    const pages = []; let x, y;
    const font = (sz, wt) => `${wt || 400} ${sz * PT}px ${F}`;
    const meas = (s, sz, wt) => { mc.font = font(sz, wt); return mc.measureText(String(s)).width; };
    const T = (s, px, cy, sz, wt, col, al) => { x.font = font(sz, wt); x.fillStyle = col || '#0f172a'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(strip(s), px, cy); };
    const fit = (s, mw, sz, wt) => { s = strip(s); if (meas(s, sz, wt) <= mw) return s; while (s.length > 1 && meas(s + '…', sz, wt) > mw) s = s.slice(0, -1); return s + '…'; };
    const RR = (a, b, w, h, fill, r, stroke) => { x.beginPath(); x.roundRect(a, b, w, h, r || 0); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1.5; x.stroke(); } };
    const np = () => { const o = []; pages.push(o); x = rec(o); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); y = TOP; };
    const head = (first) => { RR(L, y, CW, first ? 190 : 90, '#1e3a8a', 18); T(spec.brand || 'আমার হিসাব', L + 34, y + 38, 11, 600, '#bfdbfe'); T(spec.title, R - 34, y + 38, 11, 600, '#bfdbfe', 'right');
      if (first) { T(fit(spec.name, CW - 70, 22, 700), L + 34, y + 96, 22, 700, '#fff'); T(fit(spec.sub || '', CW - 70, 10.5, 400), L + 34, y + 146, 10.5, 400, '#cbd5e1'); } else T(fit(spec.name, CW - 70, 14, 700), L + 34, y + 62, 14, 700, '#fff'); y += (first ? 190 : 90) + 24; };
    np(); head(true);
    if (spec.summary) { const n = spec.summary.length, gw = (CW - (n - 1) * 14) / n; spec.summary.forEach(([l, v, col], i) => { const bx = L + i * (gw + 14); RR(bx, y, gw, 104, '#f1f5f9', 14); T(l, bx + gw / 2, y + 30, 9.5, 500, '#64748b', 'center'); T(fit(v, gw - 20, 16, 700), bx + gw / 2, y + 72, 16, 700, col || '#0f172a', 'center'); }); y += 104 + 30; }
    const cols = spec.cols, tw = cols.reduce((a, c) => a + c.w, 0); let cx = [], ax = L + 16; cols.forEach(c => { cx.push(ax); ax += c.w / tw * (CW - 32); });
    const th = () => { RR(L, y, CW, 60, '#e2e8f0', 10); cols.forEach((c, i) => { const w = c.w / tw * (CW - 32); T(c.h, c.al === 'right' ? cx[i] + w - 4 : cx[i], y + 30, 10, 700, '#334155', c.al); }); y += 60; };
    th(); let cnt = 0;
    spec.rows.forEach((r, ri) => { if (y + RH > BOT - 40) { np(); head(false); th(); }
      if (ri % 2) RR(L, y, CW, RH, '#f8fafc', 0); cols.forEach((c, i) => { const w = c.w / tw * (CW - 32); T(fit(r[i], w - 10, 10.5, c.b ? 700 : 400), c.al === 'right' ? cx[i] + w - 4 : cx[i], y + RH / 2, 10.5, c.b ? 700 : 400, c.col && c.col(r) || '#0f172a', c.al); });
      x.strokeStyle = '#e2e8f0'; x.lineWidth = 1; x.beginPath(); x.moveTo(L, y + RH); x.lineTo(R, y + RH); x.stroke(); y += RH; cnt++; });
    if (!spec.rows.length) { T('কোনো লেনদেন নেই', W / 2, y + 50, 11, 400, '#94a3b8', 'center'); y += 100; }
    if (spec.foot) { y += 20; if (y + 110 > BOT) { np(); head(false); } RR(L, y, CW, 90, '#eff6ff', 14); T(spec.foot[0], L + 30, y + 45, 12, 600, '#1e3a8a'); T(spec.foot[1], R - 30, y + 45, 16, 700, '#1e3a8a', 'right'); y += 110; }
    pages.forEach((o, i) => { const g = rec(o); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(8.5, 400); g.fillStyle = '#94a3b8'; g.fillText(`${spec.brand || 'আমার হিসাব'} · ${dsp(todayStr())} · পৃষ্ঠা ${toBn(i + 1)}/${toBn(pages.length)}`, W / 2, H - 36); });
    return pages;
  }
  async function docPdf(spec) {
    try { if (document.fonts) { await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(`${w} 20px AhSans`, 'আমার'))).catch(() => {}); await document.fonts.ready; }
      const pgs = docOps(spec).map(q => bands(q)); saveBin(spec.file + '.pdf', 'application/pdf', pdfOf(pgs), spec.share); toast('PDF তৈরি হয়েছে' + (spec.share ? '' : ' — ডাউনলোডে সংরক্ষিত')); return true;
    } catch (e) { console.error('DOCERR', e && e.stack); toast('PDF তৈরি হয়নি: ' + (e.message || '')); return false; }
  }
  // রশিদ: একটি কার্ড — ছবি (PNG) ও PDF দুটোই
  function receiptOps(r) {
    const o = []; const x = rec(o), font = (sz, wt) => `${wt || 400} ${sz * PT}px ${F}`; x.fillStyle = '#fff'; x.fillRect(0, 0, W, 1000);
    const T = (s, px, cy, sz, wt, col, al) => { x.font = font(sz, wt); x.fillStyle = col || '#0f172a'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(strip(s), px, cy); };
    const RR = (a, b, w, h, fill, rr, stroke) => { x.beginPath(); x.roundRect(a, b, w, h, rr || 0); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } };
    const cl = 60, cw = W - 120; RR(cl, 50, cw, 900, '#fff', 26, '#cbd5e1'); RR(cl, 50, cw, 190, '#1e3a8a', 26); RR(cl, 190, cw, 50, '#1e3a8a', 0);
    T(r.brand, W / 2, 112, 15, 700, '#fff', 'center'); T('পেমেন্ট রশিদ', W / 2, 176, 11, 500, '#bfdbfe', 'center');
    T('রশিদ নং: ' + r.no, cl + 50, 292, 10, 500, '#64748b'); T('তারিখ: ' + dsp(r.date), cl + cw - 50, 292, 10, 500, '#64748b', 'right');
    let yy = 360; r.lines.forEach(([l, v]) => { T(l, cl + 50, yy, 10.5, 400, '#64748b'); T(v, cl + cw - 50, yy, 12, 600, '#0f172a', 'right'); x.strokeStyle = '#e2e8f0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cl + 50, yy + 34); x.lineTo(cl + cw - 50, yy + 34); x.stroke(); yy += 74; });
    RR(cl + 50, yy + 10, cw - 100, 150, '#ecfdf5', 18); T('প্রাপ্ত টাকা', W / 2, yy + 56, 10.5, 500, '#047857', 'center'); T(r.amt, W / 2, yy + 112, 26, 700, '#047857', 'center');
    T(r.thanks || 'জাযাকাল্লাহু খাইরান — ধন্যবাদ', W / 2, yy + 230, 10.5, 500, '#475569', 'center'); T('এটি কম্পিউটার-তৈরি রশিদ', W / 2, 920, 8.5, 400, '#94a3b8', 'center');
    return o;
  }
  async function receiptOut(r, kind) {
    try { if (document.fonts) { await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(`${w} 20px AhSans`, 'আমার'))).catch(() => {}); await document.fonts.ready; }
      const ops = receiptOps(r);
      if (kind === 'pdf') { saveBin(r.file + '.pdf', 'application/pdf', pdfOf([bands(ops)]), 1); return toast('রশিদ PDF তৈরি হয়েছে'); }
      const cv = document.createElement('canvas'); cv.width = W; cv.height = 1000; const g = cv.getContext('2d'); replay(ops, g);
      const u8 = b64u8(cv.toDataURL('image/png').split(',')[1]); saveBin(r.file + '.png', 'image/png', u8, 1); toast('রশিদের ছবি তৈরি হয়েছে');
    } catch (e) { console.error('RCPTERR', e && e.stack); toast('রশিদ তৈরি হয়নি: ' + (e.message || '')); }
  }
  const monthPdf = () => pdfReport({ type: 'month', from: S.month + '-01', to: S.month + '-' + pad2(new Date(+S.month.slice(0, 4), +S.month.slice(5, 7), 0).getDate()) });
  return { monthXlsx, xlsxReport, monthPdf, pdfReport, data, docPdf, receiptOut };
}
