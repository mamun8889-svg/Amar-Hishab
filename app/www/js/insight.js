// হোম পেজের ডায়নামিক স্মার্ট ইনসাইট কার্ড — শুধু ব্যবহারকারীর নিজের লেনদেন থেকে হিসাব; অনুমান/মনগড়া তথ্য নেই
import { toBn, tk, shiftMonth, MONTHS, esc } from './util.js';
const dl = d => toBn(+d.slice(8, 10)) + ' ' + MONTHS[+d.slice(5, 7) - 1];
const ord = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
const sum = l => l.reduce((s, t) => s + (+t.amt || 0), 0);
const grp = (l, f) => { const m = new Map(); l.forEach(t => { const k = f(t); m.set(k, (m.get(k) || 0) + (+t.amt || 0)); }); return m; };
const pctS = p => toBn((Math.abs(p) * 100).toFixed(1).replace(/\.0$/, ''));
const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

// tx: ব্যক্তিগত লেনদেনের তালিকা; month: 'YYYY-MM'; today: 'YYYY-MM-DD'
export function buildInsights({ tx, month, today, debts, seen = {}, plan }) {
  const valid = tx.filter(t => t.date && !t.dateUnknown && (+t.amt) > 0);
  const exAll = valid.filter(t => t.type === 'expense'), ex = exAll.filter(t => !t.noIns), inc = valid.filter(t => t.type === 'income');
  const cur = month === today.slice(0, 7), cut = cur ? +today.slice(8, 10) : 31, prevM = shiftMonth(month, -1);
  const upto = (l, m) => l.filter(t => t.date.slice(0, 7) === m && +t.date.slice(8, 10) <= cut);
  const E = upto(ex, month), P = upto(ex, prevM), I = upto(inc, month);
  const sE = sum(E), sP = sum(P), sI = sum(I), sEA = sum(upto(exAll, month));
  if (E.length < 3 && !(plan && plan.budget) && !(debts && (debts.give >= 1000 || debts.get >= 1000))) return { state: 'few', list: [] };
  const vsS = cur ? 'গত মাসের একই সময়ের তুলনায়' : 'গত মাসের তুলনায়';
  const list = [], vs = cur ? 'গত মাসের একই সময়ের (১–' + toBn(cut) + ' তারিখ) তুলনায়' : 'গত মাসের তুলনায়';
  const dim = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
  const catE = grp(E, t => t.cat || 'অন্যান্য'), catP = grp(P, t => t.cat || 'অন্যান্য');
  const cmp = [...new Set([...catE.keys(), ...catP.keys()])].map(c => ({ c, e: catE.get(c) || 0, p: catP.get(c) || 0 })).sort((a, b) => Math.abs(b.e - b.p) - Math.abs(a.e - a.p));

  // ১) মাস বনাম গত মাস
  if (P.length >= 3 && sP > 0) {
    const diff = sE - sP, pc = diff / sP;
    if (Math.abs(pc) >= .10 && Math.abs(diff) >= 200) {
      const up = diff > 0;
      list.push({ big: `${tk(Math.abs(diff))} ${up ? 'বেশি' : 'কম'}`, cs: `${vsS} আপনার ব্যয় ${pctS(pc)}% ${up ? 'বেশি' : 'কম'}।`, id: 'mom', pri: !up ? 2 : pc >= .3 ? 5 : pc >= .15 ? 4 : 3, score: Math.abs(diff), ic: up ? '📈' : '📉', tone: 'cmp', title: up ? 'এই মাসে খরচ বেড়েছে' : 'এই মাসে খরচ কমেছে', sub: `${vs} ${tk(Math.abs(diff))} ${up ? 'বেশি' : 'কম'} (${up ? '+' : '−'}${pctS(pc)}%)`, lines: [`গত মাস: ${tk(sP)}`, `এই মাস: ${tk(sE)}`], d: { k: 'mom', sE, sP, diff, pc, vs, cmp } });
    }
  }
  // ২) অস্বাভাবিক খরচ — আগের ৬০ দিনের নিজের ধরনের সাথে তুলনা
  {
    const byDay = grp(ex, t => t.date); const all = [...byDay.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1); let hit = null;
    for (const [d, v] of all) {
      if (d.slice(0, 7) !== month || +d.slice(8, 10) > cut) continue;
      const base = all.filter(([x]) => { const k = ord(d) - ord(x); return k >= 1 && k <= 60; }).map(x => x[1]);
      if (base.length < 8) continue;
      const mean = base.reduce((a, b) => a + b, 0) / base.length, sd = Math.sqrt(base.reduce((a, b) => a + (b - mean) ** 2, 0) / base.length), med = median(base);
      if (v >= mean + 2.5 * sd && v >= 2.5 * med && v >= 500) hit = { d, v, med };
    }
    if (hit) list.push({ big: tk(hit.v), cs: `${dl(hit.d)} — স্বাভাবিকের তুলনায় উল্লেখযোগ্য বেশি`, id: 'unusual', pri: 5, score: hit.v, ic: '⚠️', tone: 'warn', title: hit.d === today ? 'আজ স্বাভাবিকের তুলনায় বেশি খরচ হয়েছে' : 'অস্বাভাবিক খরচ শনাক্ত হয়েছে', sub: `${dl(hit.d)} তারিখে মোট ${tk(hit.v)} — আগের ৬০ দিনের সাধারণ দৈনিক খরচের (মধ্যমা ${tk(hit.med)}) তুলনায় উল্লেখযোগ্য বেশি`, d: { k: 'day', date: hit.d } });
  }
  // ৩) খাত-ভিত্তিক পরিবর্তন
  if (P.length >= 3) {
    const c = cmp.find(x => x.p >= 300 && Math.abs(x.e - x.p) >= 300 && Math.abs(x.e - x.p) / x.p >= .25);
    if (c) { const up = c.e > c.p, ch = c.e - c.p;
      list.push({ big: `${tk(Math.abs(ch))} ${up ? 'বেশি' : 'কম'}`, cs: `${vsS} এই খাতে খরচ ${pctS(ch / c.p)}% ${up ? 'বেশি' : 'কম'}।`, id: 'catchg', pri: up ? 4 : 2, score: Math.abs(ch), ic: up ? '📈' : '📉', tone: 'cmp', title: `${c.c} খাতে খরচ ${up ? 'বেড়েছে' : 'কমেছে'}`, sub: `${vs} ${tk(Math.abs(ch))} ${up ? 'বেশি' : 'কম'} (${up ? '+' : '−'}${pctS(ch / c.p)}%)`, tip: up ? '💡 চাইলে পরের মাসে এই খাতের জন্য একটি সীমা ঠিক করে নিতে পারেন।' : '', d: { k: 'cat', cat: c.c, e: c.e, p: c.p, vs, cmp } }); }
  }
  // ৪) সবচেয়ে বেশি খরচের খাত
  if (catE.size >= 2) {
    const [tc, tv] = [...catE.entries()].sort((a, b) => b[1] - a[1])[0], share = tv / sE;
    if (share >= .3 && tv >= 300) list.push({ big: tk(tv), cs: `মোট খরচের ${pctS(share)}%`, id: 'topcat', pri: 3, score: tv, ic: '📌', tone: 'cat', title: `${tc} খাতে খরচ সবচেয়ে বেশি`, sub: `মোট: ${tk(tv)} (মোট খরচের ${pctS(share)}%)`, d: { k: 'cat', cat: tc, e: tv, p: catP.get(tc) || 0, vs, cmp } });
  }
  // ৫) সবচেয়ে বেশি খরচের দিন
  {
    const days = [...grp(E, t => t.date).entries()].sort((a, b) => b[1] - a[1]);
    if (days.length >= 4) { const [d, v] = days[0], others = (sE - v) / (days.length - 1);
      if (v >= .2 * sE && v >= 1.8 * others && v >= 300) list.push({ big: tk(v), cs: `${dl(d)} তারিখে — মাসের সবচেয়ে বেশি`, id: 'topday', pri: 3, score: v, ic: '🔥', tone: 'cat', title: `${dl(d)} খরচ সবচেয়ে বেশি হয়েছে`, sub: `মোট: ${tk(v)}`, d: { k: 'day', date: d } }); }
  }
  // ৬) আয় বনাম ব্যয়
  if (sI > 0) {
    const rem = sI - sEA;
    if (rem > 0 && rem >= .1 * sI) list.push({ big: tk(rem), cs: `আয় ${tk(sI)} · ব্যয় ${tk(sEA)}`, id: 'save', pri: 2, score: rem, ic: '💰', tone: 'good', title: `আয়ের চেয়ে ব্যয় ${tk(rem)} কম`, sub: `আয়: ${tk(sI)} · ব্যয়: ${tk(sEA)}`, d: { k: 'inc', sI, sE: sEA } });
    if (rem < 0) list.push({ big: tk(-rem), cs: `আয় ${tk(sI)} · ব্যয় ${tk(sEA)}`, id: 'over', pri: 4, score: -rem, ic: '⚠️', tone: 'warn', title: `আয়ের চেয়ে ব্যয় ${tk(-rem)} বেশি`, sub: `আয়: ${tk(sI)} · ব্যয়: ${tk(sEA)}`, d: { k: 'inc', sI, sE: sEA } });
  }
  // ৭) ছোট ছোট খরচের সম্মিলিত প্রভাব
  {
    const sm = E.filter(t => +t.amt <= 100), ss = sum(sm);
    if (sm.length >= 10 && ss >= .1 * sE && ss >= 300) list.push({ big: tk(ss), cs: `${toBn(sm.length)}টি ছোট খরচ মিলিয়ে মোট খরচের ${pctS(ss / sE)}%`, id: 'small', pri: 3, score: ss, ic: '🧾', tone: 'cat', title: 'ছোট ছোট খরচ জমে যাচ্ছে', sub: `${toBn(sm.length)}টি ছোট (≤ ${tk(100)}) খরচ মিলিয়ে ${tk(ss)} — মোট খরচের ${pctS(ss / sE)}%`, d: { k: 'note' } });
  }
  // ৮) একই ধরনের খরচ বারবার
  {
    const g = new Map(); E.filter(t => (t.item || '').trim()).forEach(t => { const k = t.item.trim() + '|' + t.amt; g.set(k, (g.get(k) || []).concat(t)); });
    const best = [...g.values()].sort((a, b) => b.length - a.length)[0];
    if (best && best.length >= 3 && sum(best) >= 300) list.push({ big: `${toBn(best.length)} বার`, cs: `“${best[0].item.trim()}” — প্রতিবার ${tk(+best[0].amt)}, মোট ${tk(sum(best))}`, id: 'repeat', pri: 1, score: sum(best), ic: '🔁', tone: 'cmp', title: 'একই ধরনের খরচ বারবার হচ্ছে', sub: `“${best[0].item.trim()}” ${toBn(best.length)} বার, প্রতিবার ${tk(+best[0].amt)} (মোট ${tk(sum(best))})`, d: { k: 'note' } });
  }
  // ৯) সপ্তাহের কোন দিনে বেশি খরচ (শেষ ৯০ দিন, পর্যাপ্ত ডেটা থাকলে)
  {
    const from = ord(today) - 90, rows = ex.filter(t => ord(t.date) >= from && ord(t.date) <= ord(today)), days = new Set(rows.map(t => t.date));
    if (days.size >= 20) {
      const WD = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'], tot = Array(7).fill(0), cnt = Array(7).fill(0);
      rows.forEach(t => { const w = new Date(t.date + 'T00:00:00').getDay(); tot[w] += +t.amt || 0; });
      for (let k = 0; k <= 90; k++) cnt[(new Date(today + 'T00:00:00').getDay() - k % 7 + 7) % 7]++;
      const avg = tot.map((v, i) => v / Math.max(1, cnt[i])), all = tot.reduce((a, b) => a + b, 0) / 91, mx = avg.indexOf(Math.max(...avg));
      if (avg[mx] >= 1.5 * all && avg[mx] >= 200) list.push({ big: WD[mx], cs: `শেষ ৯০ দিনে গড়ে দিনে ${tk(Math.round(avg[mx]))} (সব দিনের গড়ের ${toBn((avg[mx] / all).toFixed(1).replace(/\.0$/, ''))} গুণ)`, id: 'wday', pri: 1, score: avg[mx], ic: '📅', tone: 'info', title: 'এই দিনে খরচ বেশি হয়', sub: `শেষ ৯০ দিনের হিসাবে ${WD[mx]} গড়ে ${tk(Math.round(avg[mx]))} খরচ হয়েছে।`, d: { k: 'note' } });
    }
  }
  // ১০) গত ৩ মাসের ধারা (পূর্ণ মাস)
  {
    const ms = [shiftMonth(cur ? month : month, cur ? -3 : -2), shiftMonth(month, cur ? -2 : -1), shiftMonth(month, cur ? -1 : 0)].map(m => ex.filter(t => t.date.slice(0, 7) === m));
    if (ms.every(l => l.length >= 3)) { const v = ms.map(sum);
      if (v[0] * 1.05 < v[1] && v[1] * 1.05 < v[2]) list.push({ big: tk(v[2]), cs: `গত ৩ মাসে খরচ ক্রমাগত বেড়েছে: ${v.map(tk).join(' → ')}`, id: 'trend', pri: 3, score: v[2] - v[0], ic: '📈', tone: 'cmp', title: 'ধারাবাহিকভাবে খরচ বাড়ছে', sub: `তিন মাসের মোট ব্যয়: ${v.map(tk).join(' → ')}`, d: { k: 'note' } });
      else if (v[0] > v[1] * 1.05 && v[1] > v[2] * 1.05) list.push({ big: tk(v[2]), cs: `গত ৩ মাসে খরচ ক্রমাগত কমেছে: ${v.map(tk).join(' → ')}`, id: 'trend', pri: 2, score: v[0] - v[2], ic: '🌱', tone: 'good', title: 'ধারাবাহিকভাবে খরচ কমছে', sub: `তিন মাসের মোট ব্যয়: ${v.map(tk).join(' → ')}`, d: { k: 'note' } }); }
  }
  // ১১) আনুমানিক মাসশেষ ব্যয় (চলতি মাসে, আগের মাসের হিসাব থাকলে)
  if (cur && cut >= 10 && cut < dim && new Set(E.map(t => t.date)).size >= 5 && P.length >= 3) {
    const exc = sum(upto(exAll.filter(t => t.noIns), month)), fc = Math.round(sE / cut * dim + exc), prevFull = sum(ex.filter(t => t.date.slice(0, 7) === prevM));
    list.push({ big: '≈ ' + tk(fc), cs: `এখনকার গতিতে চললে মাসশেষে ব্যয় আনুমানিক ${tk(fc)} হতে পারে`, id: 'fc', pri: 1, score: fc, ic: '🔮', tone: 'info', title: 'সম্ভাব্য মাসশেষ ব্যয়', sub: `চলতি ${toBn(cut)} দিনের গড় দৈনিক খরচ ধরে আনুমানিক হিসাব — এটি নিশ্চিত নয়।`, lines: [`এ পর্যন্ত: ${tk(sEA)}`, `আনুমানিক মাসশেষ: ${tk(fc)}`, `গত মাসের (পূর্ণ) ব্যয়: ${tk(prevFull)}`], d: { k: 'note' } });
  }
  // ১২) পাওনা/দেনা (শুধু চলতি মাসের ভিউতে)
  if (debts && cur) {
    if (debts.give >= 1000) list.push({ big: tk(debts.give), cs: debts.topGive ? `সবচেয়ে বেশি: ${debts.topGive.n} — ${tk(debts.topGive.v)}` : 'মোট পরিশোধযোগ্য', id: 'debt', pri: 5, score: debts.give, ic: '💳', tone: 'warn', title: 'আপনার দেনা বাকি আছে', sub: `মোট পরিশোধযোগ্য ${tk(debts.give)}`, d: { k: 'loans' } });
    if (debts.get >= 1000) list.push({ big: tk(debts.get), cs: debts.topGet ? `সবচেয়ে বেশি: ${debts.topGet.n} — ${tk(debts.topGet.v)}` : 'মোট পাওনা', id: 'recv', pri: 4, score: debts.get, ic: '🤝', tone: 'info', title: 'আপনার পাওনা আছে', sub: `মোট পাওনা ${tk(debts.get)}`, d: { k: 'loans' } });
  }
  // ১৩) বাজেট ও সঞ্চয়ের লক্ষ্য
  if (plan && plan.budget) {
    const B = plan.budget, mAll = exAll.filter(t => t.date.slice(0, 7) === month), tot = sum(mAll), dim = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
    const chk = (name, spent, lim, k) => {
      if (!(lim > 0)) return; const p = spent / lim;
      if (p >= 1) list.push({ big: tk(spent - lim), cs: `${name} বাজেট ${tk(lim)} — ${toBn(Math.round(p * 100))}% খরচ হয়েছে`, id: 'bo' + k, pri: 5, score: spent, ic: '🚨', tone: 'warn', title: `${name} বাজেট ছাড়িয়েছে`, sub: `বাজেট ${tk(lim)} · খরচ ${tk(spent)}`, d: { k: 'none' } });
      else if (p >= .8) list.push({ big: tk(lim - spent), cs: `${name} বাজেটের ${toBn(Math.round(p * 100))}% খরচ হয়ে গেছে`, id: 'bw' + k, pri: 4, score: spent, ic: '🎯', tone: 'warn', title: `${name} বাজেটের সীমার কাছে`, sub: `বাজেট ${tk(lim)} · খরচ ${tk(spent)} · বাকি ${tk(lim - spent)}`, d: { k: 'none' } });
      else if (cur && +today.slice(8) >= 7 && spent > 0) { const fc = spent / +today.slice(8) * dim; if (fc > lim * 1.05) list.push({ big: '≈ ' + tk(fc), cs: `এখনকার গতিতে ${name} খরচ মাসশেষে আনুমানিক ${tk(fc)} হতে পারে (বাজেট ${tk(lim)})`, id: 'bf' + k, pri: 3, score: fc - lim, ic: '🎯', tone: 'info', title: `${name} বাজেট ছাড়াতে পারে`, sub: `আনুমানিক হিসাব — এখনকার গতি ধরে`, d: { k: 'none' } }); }
    };
    chk('মোট', tot, B.total, 'T');
    Object.entries(B.cats || {}).forEach(([c, l]) => chk(c, sum(mAll.filter(t => (t.cat || 'অন্যান্য') === c)), l, 'c' + c));
  }
  if (plan && cur) (plan.goals || []).forEach((g, i) => { if (g.target > 0 && g.saved > 0 && g.saved < g.target) { const p = g.saved / g.target; list.push({ big: toBn(Math.round(p * 100)) + '%', cs: `${g.name}: ${tk(g.saved)} / ${tk(g.target)}`, id: 'goal' + i, pri: 1, score: g.saved, ic: '🏁', tone: 'good', title: `${g.name} — লক্ষ্যের পথে`, sub: `আর ${tk(g.target - g.saved)} বাকি`, d: { k: 'none' } }); } });
  // একই অপরিবর্তিত তথ্য আগের দিনেই শীর্ষে দেখানো হয়ে থাকলে অগ্রাধিকার কমে
  list.forEach(x => { x.key = x.id + '|' + (x.big || '') + '|' + month; if (seen[x.key] && seen[x.key] < today) { x.pri = Math.max(1, x.pri - 3); x.stale = true; } });
  list.sort((a, b) => b.pri - a.pri || b.score - a.score);
  if (!list.length) list.push({ id: 'calm', pri: 0, score: 0, ic: '🧠', tone: 'info', title: 'এই মুহূর্তে উল্লেখযোগ্য কোনো আর্থিক পরিবর্তন নেই।', sub: 'আরও কিছু হিসাব যোগ হলে বিস্তারিত স্মার্ট ইনসাইট দেখা যাবে।', d: { k: 'none' } });
  return { state: 'ok', list: list.slice(0, 10) };
}

const rowCmp = (c) => { const d = c.e - c.p; return `<div class="icr"><span>${esc(c.c)}</span><b>${tk(c.e)}</b><i>${tk(c.p)}</i><em class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d === 0 ? '—' : (d > 0 ? '+' : '−') + tk(Math.abs(d))}</em></div>`; };
export function detailHtml(ins) {
  const d = ins.d;
  if (d.k === 'mom' || d.k === 'cat') {
    const sE = d.sE ?? d.cmp.reduce((s, x) => s + x.e, 0), sP = d.sP ?? d.cmp.reduce((s, x) => s + x.p, 0);
    return `<h3>${esc(ins.ic + ' ' + ins.title)}</h3><p class="msg">${esc(d.vs)}</p><div class="ictb"><div class="ich"><span>খাত</span><b>এই মাস</b><i>গত মাস</i><em>পার্থক্য</em></div>${d.cmp.map(rowCmp).join('')}<div class="icr tot"><span>মোট</span><b>${tk(sE)}</b><i>${tk(sP)}</i><em>${sE - sP === 0 ? '—' : (sE > sP ? '+' : '−') + tk(Math.abs(sE - sP))}</em></div></div>${d.cat ? `<button class="btn pri" data-ins="cat" data-c="${esc(d.cat)}">${esc(d.cat)} খাতের লেনদেন দেখুন</button>` : ''}<p class="hint">শুধু আপনার নিজের লেনদেনের যোগফল থেকে হিসাব করা হয়েছে।</p>`;
  }
  if (d.k === 'inc') return `<h3>${esc(ins.ic + ' ' + ins.title)}</h3><div class="ictb"><div class="icr"><span>এই মাসের আয়</span><b>${tk(d.sI)}</b></div><div class="icr"><span>এই মাসের ব্যয়</span><b>${tk(d.sE)}</b></div><div class="icr tot"><span>পার্থক্য</span><b>${tk(d.sI - d.sE)}</b></div></div><p class="hint">ঋণ/ধার, সঞ্চয় ও ট্রান্সফার এই হিসাবে ধরা হয়নি — শুধু আয় ও ব্যয়।</p>`;
  if (d.k === 'note') return `<h3>${esc(ins.ic + ' ' + ins.title)}</h3><p class="msg">${esc(ins.sub)}</p>${ins.lines ? `<div class="ictb">${ins.lines.map(l => `<div class="icr"><span>${esc(l)}</span></div>`).join('')}</div>` : ''}<p class="hint">শুধু আপনার নিজের লেনদেনের হিসাব থেকে তৈরি; কোনো তথ্য অনুমানে বানানো হয়নি।</p>`;
  return '';
}
