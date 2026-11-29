// স্মার্ট সহায়ক: ৩০ দিনের পূর্বাভাস, অস্বাভাবিক খরচ, লক্ষ্য-পরিকল্পনা, লেখা/ভয়েস থেকে এন্ট্রি।
// সবই ফোনের ভেতরে নিয়ম ও হিসাব দিয়ে চলে — কোনো তথ্য বাইরে যায় না, এটি সত্যিকারের AI মডেল নয়।
export function install(c) {
  const { DB, esc, tk, toBn, todayStr, shiftMonth, monthLabel, sums, monthTx, monthNet, totalBal, pl, catList, txForm, toast, debts, funds, memo, memoDrop, paint, dayInfo, debtRows, fundTx, menuSheet, fundForm, ftForm, loanQuick } = c;
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  const hist = () => { const cur = todayStr().slice(0, 7), r = []; for (let i = 1; i <= 3; i++) { const m = shiftMonth(cur, -i); if (monthTx(m).some(t => t.type === 'income' || t.type === 'expense')) r.push(m); } return r; };
  const dIn = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  // ---------- ৩০ দিনের পূর্বাভাস ----------
  function forecast() {
    const H = hist(); if (!H.length) return null; const n = H.length, cur = todayStr().slice(0, 7), td = todayStr(), HZ = 90;
    const inc = Array(32).fill(0), out = Array(32).fill(0); let aI = 0, aE = 0, txc = 0; const incM = [];
    H.forEach(m => { const s = sums(m); aI += s.income / n; aE += s.expense / n; incM.push(s.income); txc += monthTx(m).length; monthTx(m).forEach(t => { const d = +t.date.slice(8); if (t.type === 'income') inc[d] += (+t.amt || 0) / n; else if (t.type === 'loan' || t.type === 'saving') out[d] += (+t.amt || 0) / n; }); });
    const iv = incM.filter(v => v > 0), mu = mean(iv), cv = iv.length >= 2 && mu ? Math.sqrt(mean(iv.map(v => (v - mu) ** 2))) / mu : null, aOut = out.reduce((x, y) => x + y, 0);
    const tpl = new Map(); DB.tx.forEach(x => { if (x.type === 'expense' && x.recur === 'month' && x.date && !x.dateUnknown) { const k = (x.item || x.cat || '') + '|' + (+x.amt), p = tpl.get(k); if (!p || x.date > p.date) tpl.set(k, x); } });
    const rec = Array(32).fill(0); let fx = 0; tpl.forEach(x => { rec[Math.min(31, +x.date.slice(8))] += +x.amt || 0; fx += +x.amt || 0; });
    const varD = Math.max(0, aE - fx) / 30, got = monthTx(cur).filter(t => t.type === 'income').reduce((a, t) => a + (+t.amt || 0), 0), f0 = aI > 0 ? Math.min(1, Math.max(0, (aI - got) / aI)) : 1;
    const run = (im, em) => { let b = totalBal(); const pts = [b], di = [0], de = [0]; for (let i = 1; i <= HZ; i++) { const d = dIn(td, i), dom = +d.slice(8), f = d.slice(0, 7) === cur ? f0 : 1, ii = inc[dom] * im * f, ee = out[dom] + rec[dom] + varD * em; b += ii - ee; pts.push(b); di.push(ii); de.push(ee); } return { pts, di, de }; };
    const M = run(1, 1), mid = M.pts, low = run(.85, 1.2).pts, high = run(1.05, .9).pts, m30 = mid.slice(0, 31), l30 = low.slice(0, 31);
    let minI = 0; m30.forEach((v, i) => { if (v < m30[minI]) minI = i; }); const negI = l30.findIndex(v => v < 0);
    return { H, mid: m30, low: l30, high: high.slice(0, 31), now: mid[0], end: mid[30], minI, min: m30[minI], negI, aI, aE, td, full: { mid, low, high, di: M.di, de: M.de }, fx, nrec: tpl.size, aOut, cv, txc, got, f0 };
  }
  function chart(F) {
    const W = 340, Hh = 130, P = 6, all = [...F.low, ...F.high, 0], mx = Math.max(...all), mn = Math.min(...all), sp = mx - mn || 1, X = i => P + i * (W - 2 * P) / 30, Y = v => P + (mx - v) * (Hh - 2 * P) / sp;
    const line = a => a.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' '), band = F.high.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ') + F.low.map((v, i) => 'L' + X(30 - i).toFixed(1) + ' ' + Y(F.low[30 - i]).toFixed(1)).join(' ') + 'Z';
    return `<svg viewBox="0 0 ${W} ${Hh}" class="smch" role="img" aria-label="৩০ দিনের ব্যালেন্স পূর্বাভাস"><path d="${band}" fill="var(--tc,var(--acc))" opacity=".16"/><line x1="${P}" x2="${W - P}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--exp)" stroke-dasharray="4 3" opacity=".7"/><path d="${line(F.mid)}" fill="none" stroke="var(--tc,var(--acc))" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  }
  // ---------- অস্বাভাবিক খরচ ----------
  function anomalies() {
    const H = hist(), td = todayStr(), cur = td.slice(0, 7), res = [], dim = new Date(+cur.slice(0, 4), +cur.slice(5, 7), 0).getDate(), frac = Math.max(+td.slice(8) / dim, .15);
    if (H.length >= 2) {
      const cats = {}; H.forEach(m => monthTx(m).forEach(t => { if (t.type === 'expense') (cats[t.cat || 'অন্যান্য'] ||= {})[m] = ((cats[t.cat || 'অন্যান্য'] || {})[m] || 0) + (+t.amt || 0); }));
      const now = {}; monthTx(cur).forEach(t => { if (t.type === 'expense') now[t.cat || 'অন্যান্য'] = (now[t.cat || 'অন্যান্য'] || 0) + (+t.amt || 0); });
      Object.entries(now).forEach(([cat, v]) => { const a = mean(H.map(m => (cats[cat] || {})[m] || 0)); if (a > 0 && v > a * 1.5 && v - a >= 500) res.push({ sev: v > a * 2 ? 2 : 1, ic: '📈', t: `${cat}: এ মাসে ইতিমধ্যে ${tk(v)}`, s: `আগের ${toBn(H.length)} মাসের গড় ${tk(Math.round(a))} — প্রায় ${toBn((v / a).toFixed(1))} গুণ`, why: `আগের ${toBn(H.length)} মাসে এই খাতে মাসে গড়ে ${tk(Math.round(a))} খরচ হয়েছে। এ মাসে (${toBn(+td.slice(8))} তারিখ পর্যন্ত) ইতিমধ্যে ${tk(v)} — গড়ের প্রায় ${toBn((v / a).toFixed(1))} গুণ।`, todo: `আগামী কয়েকদিন "${cat}" খাতের ব্যয় পর্যবেক্ষণ করুন। কোনো বড় এন্ট্রি থাকলে একবার যাচাই করে নিতে পারেন।` }); });
      const tot = mean(H.map(m => sums(m).expense)), sofar = sums(cur).expense; if (tot > 0 && sofar / frac > tot * 1.3 && sofar > tot * .5) res.push({ sev: 1, ic: '⚡', t: 'মাসের গতি বেশি', s: `এ গতিতে মাস শেষে প্রায় ${tk(Math.round(sofar / frac))} খরচ হবে (গড় ${tk(Math.round(tot))})`, why: `মাসের ${toBn(+td.slice(8))} তারিখ পর্যন্ত ${tk(sofar)} খরচ হয়েছে। এই গতি ধরলে মাস শেষে প্রায় ${tk(Math.round(sofar / frac))}; আগের মাসগুলোর গড় মাসিক খরচ ${tk(Math.round(tot))}।`, todo: 'বাকি দিনগুলোতে অপ্রয়োজনীয় খরচ কিছুটা কমাতে পারলে মাস শেষের উদ্বৃত্ত ভালো থাকতে পারে।' });
    }
    const since = dIn(td, -30), byCat = {}; DB.tx.forEach(t => { if (t.type === 'expense' && t.date && t.date < since) (byCat[t.cat || 'অন্যান্য'] ||= []).push(+t.amt || 0); });
    DB.tx.filter(t => t.type === 'expense' && t.date >= since && !t.dateUnknown).forEach(t => { const a = byCat[t.cat || 'অন্যান্য'] || []; if (a.length >= 4) { const m = med(a), sa = [...a].sort((x, y) => x - y), q1 = sa[Math.floor(sa.length * .25)], q3 = sa[Math.min(sa.length - 1, Math.floor(sa.length * .75))]; if (m > 0 && +t.amt >= m * 4 && +t.amt >= 1000) res.push({ sev: +t.amt >= m * 6 ? 2 : 1, ic: '🔎', t: `অস্বাভাবিক বড় এন্ট্রি: ${tk(t.amt)}`, s: `${t.item || t.cat || 'ব্যয়'} · ${toBn(t.date.slice(8) + '/' + t.date.slice(5, 7))} — এই খাতের সাধারণ খরচ ${tk(Math.round(m))}`, why: `সাধারণত এই খাতে আপনার এন্ট্রি ${tk(Math.round(q1))}–${tk(Math.round(q3))}-এর মধ্যে থাকে (মধ্যম ${tk(Math.round(m))}, আগের ${toBn(a.length)}টি এন্ট্রি থেকে)। এই এন্ট্রি তার প্রায় ${toBn((+t.amt / m).toFixed(1))} গুণ।`, todo: 'এন্ট্রিটি সঠিক কিনা যাচাই করুন। এটি নিয়মিত খরচ হলে "প্রতি মাসে" চিহ্নিত করে রাখতে পারেন।' }); } });
    return res.sort((a, b) => b.sev - a.sev).slice(0, 6);
  }
  // ---------- লক্ষ্য-পরিকল্পনা ----------
  function goalPlan() {
    const H = hist(), gs = (pl.goals ? pl.goals() : []).filter(g => +g.target > (+g.saved || 0)); if (!gs.length) return { none: 1 };
    const n = H.length, net = n ? mean(H.map(m => { const s = sums(m); return s.income - s.expense - s.loan; })) : 0;
    const cats = {}; H.forEach(m => monthTx(m).forEach(t => { if (t.type === 'expense') cats[t.cat || 'অন্যান্য'] = (cats[t.cat || 'অন্যান্য'] || 0) + (+t.amt || 0) / n; }));
    const top = Object.entries(cats).sort((a, b) => b[1] - a[1])[0], cut = top ? Math.round(top[1] * .1) : 0;
    return { net: Math.round(net), top, cut, n, list: gs.map(g => { const rem = g.target - (g.saved || 0), mo = net > 0 ? Math.ceil(rem / net) : 0, mo2 = net + cut > 0 && cut > 0 ? Math.ceil(rem / (net + cut)) : 0; return { g, rem, mo, mo2 }; }) };
  }
  // ---------- লেখা/ভয়েস থেকে এন্ট্রি ----------
  const nd = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/(\d),(\d)/g, '$1$2');
  function parseEntry(raw) {
    let s = nd(raw.trim()); if (!s) return null; let amt = 0; const full = s, mk = s.search(/(এর|যার|তার)\s*মধ্যে/); if (mk >= 0) s = s.slice(0, mk);
    const mul = { 'হাজার': 1e3, 'লাখ': 1e5, 'শ': 100, 'শত': 100 };
    if (/দেড়\s*হাজার/.test(s)) amt = 1500; else if (/আড়াই\s*হাজার/.test(s)) amt = 2500; else {
      const re = /(\d+(?:\.\d+)?)\s*(হাজার|লাখ|শত|শ(?![\u0980-\u09FF]))?/g; let m, best = null;
      while ((m = re.exec(s))) { if (/^\s*(তারিখ|জন|টা\b|টি\b|দিন|কেজি|পিস|লিটার|ঘণ্টা|মিনিট)/.test(s.slice(m.index + m[0].length, m.index + m[0].length + 8))) continue; const nx = s.slice(m.index + m[0].length, m.index + m[0].length + 8); const v = parseFloat(m[1]) * (mul[m[2]] || 1); const near = /^\s*(টাকা|৳|tk)/i.test(nx) || /(৳|tk)\s*$/i.test(s.slice(Math.max(0, m.index - 3), m.index)); if (!best || (near && !best.near)) best = { v, near }; if (near) break; }
      amt = best ? best.v : 0; }
    if (!(amt > 0)) return null;
    let type = 'expense'; if (/পেলাম|পেয়েছি|পাইলাম|পেয়েছেন|আয়|ইনকাম|বেতন|জমা হয়েছে|এসেছে|পাওনা আদায়|ভাড়া পেলাম/.test(s) && !/খরচ|কিনলাম|দিলাম/.test(s)) type = 'income'; else if (/সঞ্চয়|জমিয়েছি|সেভ/.test(s)) type = 'saving'; else if (/কিস্তি|ঋণ পরিশোধ|লোন পরিশোধ|ধার শোধ/.test(s)) type = 'loan';
    let date = todayStr(); if (/পরশু/.test(s)) date = dIn(date, -2); else if (/গতকাল|গত কাল|কাল(?!কে আসবে)/.test(s) && !/আগামীকাল|আগামি/.test(s)) date = dIn(date, -1); else { const dm = s.match(/(\d{1,2})\s*তারিখ/); if (dm) { const d = Math.min(+dm[1], 31), m = todayStr().slice(0, 7), dd = String(d).padStart(2, '0'); date = m + '-' + dd; if (date > todayStr()) date = shiftMonth(m, -1) + '-' + dd; } }
    let cat = '', item = ''; if (type === 'expense' || type === 'income') {
      const L = catList().filter(x => x.type === type), hit = L.find(x => s.includes(x.name)); if (hit) { cat = hit.name; item = hit.name; } else {
        const syn = type === 'expense' ? [[/বাজার|সবজি|মাছ|মাংস|চাল|ডাল|তেল|মুদি|দোকান|বিস্কুট|ফল/, ['বাজার', 'খাবার', 'মুদি']], [/বিদ্যুৎ|কারেন্ট|গ্যাস|পানি|বিল/, ['বিদ্যুৎ', 'বিল', 'ইউটিলিটি']], [/রিকশা|বাস|ভাড়া|গাড়ি|পেট্রোল|অকটেন|সিএনজি|যাতায়াত|টিকিট/, ['যাতায়াত', 'পরিবহন']], [/ঔষধ|ডাক্তার|হাসপাতাল|চিকিৎসা|টেস্ট/, ['চিকিৎসা', 'স্বাস্থ্য', 'ঔষধ']], [/মোবাইল|রিচার্জ|ইন্টারনেট|ডাটা|ওয়াইফাই/, ['মোবাইল', 'ইন্টারনেট', 'যোগাযোগ']], [/স্কুল|মাদ্রাসা|বেতন দিলাম|ফি|বই|খাতা|কলম|শিক্ষা/, ['শিক্ষা', 'পড়াশোনা']], [/দান|সদকা|যাকাত|মসজিদ|চাঁদা/, ['দান', 'সদকা', 'যাকাত']], [/জামা|কাপড়|পোশাক|জুতা/, ['পোশাক', 'কাপড়']], [/খাবার|নাস্তা|হোটেল|রেস্টুরেন্ট|দাওয়াত/, ['খাবার', 'বাজার']]] : [[/বেতন|সম্মানি/, ['বেতন']], [/ব্যবসা|বিক্রি|লাভ/, ['ব্যবসা']], [/ভাড়া/, ['ভাড়া']], [/উপহার|হাদিয়া/, ['উপহার', 'হাদিয়া']]];
        for (const [re, names] of syn) if (re.test(s)) { const f = L.find(x => names.some(n => x.name.includes(n))); if (f) { cat = f.name; break; } } }
      if (!item) { const w = s.match(/(বাজার|বিদ্যুৎ বিল|গ্যাস বিল|রিকশা ভাড়া|বাস ভাড়া|ঔষধ|ডাক্তার|রিচার্জ|বেতন|চাঁদা|দান)/); item = w ? w[1] : ''; } }
    let subs = null, subsBad = false;
    if (mk >= 0) { const parts = full.slice(mk).replace(/^(এর|যার|তার)\s*মধ্যে/, '').split(/\s*(?:,|আর|এবং|ও)\s*/).map(x => x.trim()).filter(Boolean), L = [];
      parts.forEach(x => { let m = x.match(/^(\d+(?:\.\d+)?)\s*(?:টাকা|৳)?\s*([^\d]+?)\s*(?:খরচ|হয়েছে|করেছি|।)*$/) || x.match(/^([^\d]+?)\s*(\d+(?:\.\d+)?)\s*(?:টাকা|৳)?\s*(?:খরচ|হয়েছে|করেছি|।)*$/); if (m) { const a1 = /^\d/.test(m[1]); L.push({ amt: parseFloat(a1 ? m[1] : m[2]), name: (a1 ? m[2] : m[1]).replace(/\s*টাকা\s*$/, '').trim() }); } });
      if (L.length >= 2 && L.every(x => x.amt > 0 && x.name) && Math.abs(L.reduce((a, x) => a + x.amt, 0) - amt) < .5) subs = L; else subsBad = true; }
    return { type, amt, date, cat, item, note: raw.trim(), subs, subsBad, fund: detectFund(full) };
  }
  function detectFund(s) { const hasW = /ফান্ড|ফাণ্ড|তহবিল/.test(s); let best = null; funds().forEach(f => { const nm = f.name || '', base = nm.replace(/ফান্ড|ফাণ্ড|তহবিল/g, '').trim(); if ((nm && s.includes(nm)) || (hasW && base.length >= 2 && s.includes(base))) if (!best || nm.length > best.name.length) best = f; }); return best; }
  // ---------- প্রশ্ন-উত্তর (নিয়মভিত্তিক; সীমিত ধরনের প্রশ্ন) ----------
  const BNW = { এক: 1, দুই: 2, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, সাত: 7, আট: 8, নয়: 9, দশ: 10, এগারো: 11, বারো: 12 };
  const normQ = t => nd(String(t || '').trim()).replace(/(এক|দুই|তিন|চার|পাঁচ|ছয়|সাত|আট|নয়|দশ|এগারো|বারো)(?=\s*(?:মাস|বছর|দিন|সপ্তাহ))/g, w => BNW[w]);
  const isQ = t => { const q = nd(t); return /[?？]/.test(q) || /(^|\s)(কত|কী|কি|কেমন|কোন|কখন|কিভাবে|কীভাবে|কতটা|কতদিন)(\s|$|[?？])/.test(q) || /(সম্ভব হবে|চলবে|পারব)\s*$/.test(q); };
  function qPeriod(s) {
    const td = todayStr(), cur = td.slice(0, 7); let m; const mon = (arr, label) => ({ label, months: arr, test: d => arr.includes(d.slice(0, 7)), n: arr.length });
    if (/গতকাল|গত কাল/.test(s)) { const d = dIn(td, -1); return { label: `গতকাল (${dText(d)})`, test: x => x === d, months: [d.slice(0, 7)], n: 1 }; }
    if (/(^|\s)আজ(কে)?(\s|$)/.test(s)) return { label: `আজ (${dText(td)})`, test: x => x === td, months: [cur], n: 1 };
    if ((m = s.match(/গত\s*(\d+)\s*দিন/))) { const n = +m[1], from = dIn(td, -n); return { label: `গত ${toBn(n)} দিন`, test: x => x > from && x <= td, months: [], n: Math.max(1, n / 30) }; }
    if ((m = s.match(/গত\s*(\d+)\s*মাস/)) && +m[1] > 1) { const n = Math.min(24, +m[1]), arr = []; for (let i = n - 1; i >= 0; i--) arr.push(shiftMonth(cur, -i)); return mon(arr, `গত ${toBn(n)} মাস (চলতি মাস সহ, ${monthLabel(arr[0])} থেকে আজ পর্যন্ত)`); }
    if (/গত\s*(১|1)?\s*মাস|আগের\s*মাস|গত\s*মাস/.test(s)) { const p = shiftMonth(cur, -1); return mon([p], `গত মাস (${monthLabel(p)})`); }
    if ((m = s.match(/(\d+)\s*বছর/)) && /গত|শেষ|সর্বশেষ|বছরে/.test(s)) { const n = Math.min(3, +m[1]), arr = []; for (let i = 12 * n - 1; i >= 0; i--) arr.push(shiftMonth(cur, -i)); return mon(arr, `গত ${toBn(n)} বছর (চলতি মাস সহ)`); }
    if (/গত\s*বছর/.test(s)) { const y = +cur.slice(0, 4) - 1, arr = Array.from({ length: 12 }, (_, i) => y + '-' + String(i + 1).padStart(2, '0')); return mon(arr, `গত বছর (${toBn(y)})`); }
    if (/এই\s*বছর|চলতি\s*বছর/.test(s)) { const y = cur.slice(0, 4), arr = Array.from({ length: +cur.slice(5) }, (_, i) => y + '-' + String(i + 1).padStart(2, '0')); return mon(arr, `এই বছর (${toBn(y)}, আজ পর্যন্ত)`); }
    return mon([cur], `এই মাস (${monthLabel(cur)}, আজ পর্যন্ত)`);
  }
  function ask(raw) {
    const s = normQ(raw), td = todayStr(), cur = td.slice(0, 7), A = (t, why) => ({ t, why }); let m;
    const fundHit = detectFund(s) || (/ফান্ড|তহবিল/.test(s) ? null : (funds().find(f => { const b = (f.name || '').replace(/ফান্ড|তহবিল/g, '').trim(); return b.length >= 2 && s.includes(b) && /কত|আছে|ব্যালেন্স/.test(s) && !/খরচ|আয়|দিয়েছি/.test(s); }) || null));
    if (fundHit || /ফান্ড|তহবিল/.test(s)) { const L = fundHit ? [fundHit] : funds(); if (!L.length) return A('আপনার কোনো ফান্ড নেই।', ''); return A(L.map(f => `${esc(f.icon || '🗂')} <b>${esc(f.name)}</b>: ${money(f.bal)}`).join('<br>') + '<br><small>ফান্ডের টাকা আলাদা হিসাব, ব্যক্তিগত ব্যালেন্সে ধরা হয় না।</small>', 'ভিত্তি: ফান্ডের এখনকার ব্যালেন্স'); }
    if (/(চল(া|বে|তে|ব)|যথেষ্ট|টিকবে|সম্ভব)/.test(s) && /(দিন|মাস|সপ্তাহ|ব্যালেন্স)/.test(s) && !/সঞ্চয়/.test(s)) {
      const F = forecast(); if (!F) return A('পূর্বাভাসের জন্য অন্তত একটি পূর্ণ মাসের আয়-ব্যয়ের তথ্য দরকার। আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।', '');
      let h = 30; if ((m = s.match(/(\d+)\s*(দিন|মাস|সপ্তাহ)/))) h = +m[1] * ({ 'দিন': 1, 'মাস': 30, 'সপ্তাহ': 7 }[m[2]]); let note = ''; if (h > 90) { h = 90; note = ' (পূর্বাভাস সর্বোচ্চ ৯০ দিন পর্যন্ত)'; } h = Math.max(1, h);
      const mid = F.full.mid.slice(0, h + 1), low = F.full.low.slice(0, h + 1), mn = Math.min(...mid), mi = mid.indexOf(mn), ng = low.findIndex(v => v < 0), cf = fconf(F, h > 60 ? 90 : 30);
      const v = mn >= 0 && ng < 0 ? '✅ হ্যাঁ, বর্তমান ধারায় সম্ভবত চলবে।' : mn >= 0 ? `🟡 স্বাভাবিক অবস্থায় চলবে, তবে খরচ বেশি বা আয় কম হলে প্রায় ${toBn(ng)} দিনের দিকে ঘাটতি হতে পারে।` : `🔴 এই ধারায় চললে প্রায় ${toBn(mi)} দিন পরে ব্যালেন্স ঋণাত্মক হতে পারে।`;
      return A(`${v}<br>${toBn(h)} দিন পর আনুমানিক ব্যালেন্স <b>${money(mid[h])}</b>; সম্ভাব্য সর্বনিম্ন ${money(mn)}${note}।<br>${cf.tag} <small>${cf.why}</small>`, `ভিত্তি: ৩০/৯০ দিনের পূর্বাভাস (গত ${toBn(F.H.length)} মাসের গড় আয়-ব্যয়, নিয়মিত খরচ)। এটি অনুমান।`);
    }
    if (/সঞ্চয়/.test(s) && /(বছর|মাস)/.test(s) && /(কত হবে|হবে|করলে|করি|জমাই)/.test(s) && /\d/.test(s)) {
      const nums = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(টাকা|৳|বছর|মাস)?/g)].map(x => ({ v: +x[1], u: x[2] || '' })), amt = (nums.find(x => /টাকা|৳/.test(x.u)) || nums.find(x => !/বছর|মাস/.test(x.u)) || {}).v, y = nums.find(x => x.u === 'বছর'), mo2 = nums.find(x => x.u === 'মাস' && !/প্রতি\s*মাস/.test(s.slice(0, 0)));
      let months = y ? y.v * 12 : null; if (months === null) { const tm = [...s.matchAll(/(\d+)\s*মাসে/g)].pop(); months = tm ? +tm[1] : 12; }
      if (!amt) return null; return A(`প্রতি মাসে ${tk(amt)} করে জমালে ${toBn(months)} মাসে মোট <b>${tk(Math.round(amt * months))}</b> হবে।<br><small>এখানে শুধু জমার যোগফল ধরা হয়েছে, কোনো লাভ/সুদ ধরা হয়নি।</small>`, 'ভিত্তি: আপনার দেওয়া অঙ্ক × মাস');
    }
    if (/তুলনায়|আগের মাস|গত মাসের/.test(s) && /(বেশি|কম)/.test(s) && /(খরচ|ব্যয়)/.test(s)) {
      const dd = +td.slice(8), pm = shiftMonth(cur, -1), cats = catList().filter(x => x.type === 'expense').map(x => x.name).sort((a, b) => b.length - a.length), cat = cats.find(n => s.includes(n)) || '';
      const ex = (mm, lim) => monthTx(mm).filter(t => t.type === 'expense' && (!lim || +t.date.slice(8) <= lim) && (!cat || (t.cat || 'অন্যান্য') === cat)).reduce((a, t) => a + (+t.amt || 0), 0), so = ex(cur), pv = ex(pm, dd);
      if (!(pv > 0)) return A('গত মাসের একই সময়ের তথ্য নেই, তাই তুলনা করা গেল না। আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।', '');
      const df = (so - pv) / pv, w = Math.abs(df) < .05 ? 'প্রায় একই আছে' : df > 0 ? `হ্যাঁ, প্রায় ${pct(df)}% বেশি` : `না, প্রায় ${pct(-df)}% কম`;
      return A(`${cat ? `"${esc(cat)}" খাতে ` : ''}${w}।<br>এ মাসে ১–${toBn(dd)} তারিখ ${tk(Math.round(so))}; গত মাসের একই সময়ে ${tk(Math.round(pv))}।`, `ভিত্তি: ${monthLabel(cur)} ও ${monthLabel(pm)}-এর ১–${toBn(dd)} তারিখের খরচের এন্ট্রি`);
    }
    if (/(পাওনা|দেনা|(^|\s)ধার(\s|$|ে))/.test(s) && !/(খরচ|আয়)/.test(s)) { const D = debtData(); return A(`🤝 আমার পাওনা <b>${tk(Math.round(D.get))}</b>${D.g.length ? ` (${D.g.slice(0, 3).map(r => esc(r.name) + ' ' + tk(Math.round(r.amt))).join(', ')})` : ''}<br>💳 আমার দেনা <b>${tk(Math.round(D.give))}</b>${D.v.length ? ` (${D.v.slice(0, 3).map(r => esc(r.name) + ' ' + tk(Math.round(r.amt))).join(', ')})` : ''}`, 'ভিত্তি: ঋণ/ধারের এন্ট্রি'); }
    if (/(ব্যালেন্স|হাতে কত|কত টাকা আছে|কতটাকা আছে)/.test(s) && !/(খরচ|আয়|সঞ্চয়)/.test(s)) return A(`আপনার বর্তমান ব্যালেন্স <b>${money(totalBal())}</b>।`, 'ভিত্তি: সব অ্যাকাউন্টের এখনকার ব্যালেন্স (ফান্ড বাদে)');
    if (/(খরচ|ব্যয়|আয়|ইনকাম|রোজগার|সঞ্চয়)/.test(s) && /(কত|কী|কি)/.test(s)) {
      const ty = /সঞ্চয়/.test(s) ? 'saving' : /(খরচ|ব্যয়)/.test(s) ? 'expense' : 'income', P = qPeriod(s), cats = ty === 'saving' ? [] : catList().filter(x => x.type === ty).map(x => x.name).sort((a, b) => b.length - a.length), cat = cats.find(n => s.includes(n)) || '';
      const L = DB.tx.filter(t => t.type === ty && t.date && !t.dateUnknown && P.test(t.date) && (!cat || (t.cat || 'অন্যান্য') === cat)), tot = L.reduce((a, t) => a + (+t.amt || 0), 0), nm = { expense: 'খরচ', income: 'আয়', saving: 'সঞ্চয়' }[ty];
      if (!L.length) return A(`${P.label}-এ ${cat ? `"${esc(cat)}" খাতে ` : ''}কোনো ${nm}র এন্ট্রি পাওয়া যায়নি।`, `সময়: ${P.label}`);
      const avg = P.n > 1 ? `<br><small>গড়ে মাসে প্রায় ${tk(Math.round(tot / P.n))}</small>` : '';
      return A(`${P.label}-এ ${cat ? `<b>${esc(cat)}</b> খাতে ` : ''}মোট ${nm} <b>${tk(Math.round(tot))}</b> (${toBn(L.length)}টি এন্ট্রি)।${avg}`, `ভিত্তি: ${P.label}-এর ${toBn(L.length)}টি ${nm}ের এন্ট্রি${cat ? `, খাত "${cat}"` : ''}`);
    }
    return null;
  }
  const HELP = ['এই মাসে কত খরচ হয়েছে?', 'গত ৩ মাসে বাজার খরচ কত?', 'আমার বর্তমান ব্যালেন্স কত?', 'আগামী ৩০ দিন চলা সম্ভব হবে?', 'গত মাসের তুলনায় বেশি খরচ করছি কি?', 'মাদ্রাসা ফান্ডে এখন কত টাকা আছে?', 'প্রতি মাসে ৫০০০ টাকা সঞ্চয় করলে এক বছরে কত হবে?'];
  function showAns(q, r) { const o = document.getElementById('sm_ans'); if (!o) return; o.innerHTML = r ? `<div class="smans"><p class="smaq">❓ ${esc(q)}</p><p>${r.t}</p>${r.why ? `<small class="shint">ⓘ ${esc(r.why)}</small>` : ''}</div>` : `<div class="smans"><p class="smaq">❓ ${esc(q)}</p><p>এই প্রশ্নটা আমি বুঝতে পারিনি। আমি শুধু নির্দিষ্ট ধরনের প্রশ্ন বুঝতে পারি, ভুল উত্তর দেব না। যেমন:</p>${HELP.slice(0, 5).map(h => `<button class="smch2" data-act="sm-ex" data-q="${esc(h)}">${esc(h)}</button>`).join('')}</div>`; }
  // ---------- এন্ট্রি (জটিল বাক্য, ভাগ, ফান্ড) ----------
  function fundChoice(p, f) {
    const pre = { amt: p.amt, date: p.date, note: p.note }, fm_ = String(f.id).startsWith('fm_'), shared = !fm_, hint = shared ? () => toast(`${tk(p.amt)} লিখুন`) : () => {};
    const items = [{ l: `📥 ${f.name}-এ জমা (ফান্ডের আয়)`, f: () => { fundForm(f.id, 'in', pre); hint(); } }, { l: `📤 ${f.name} থেকে খরচ (ফান্ডের ব্যয়)`, f: () => { fundForm(f.id, 'out', pre); hint(); } }];
    if (fm_) items.push({ l: '🔁 আমার ব্যক্তিগত অ্যাকাউন্ট থেকে এই ফান্ডে ট্রান্সফার', f: () => ftForm(pre, f.id) });
    items.push({ l: '👤 ফান্ডের নয় — আমার সাধারণ ব্যক্তিগত হিসাব', f: () => txForm(null, p.type, p) });
    menuSheet(`${f.icon || '🗂'} ${f.name} · ${tk(p.amt)} · ${dText(p.date)} — এটি কোন ধরনের লেনদেন?`, items);
  }
  function splitChoice(p) {
    const txt = p.subs.map(x => `${x.name} ${tk(x.amt)}`).join(', '), seq = i => txForm(null, p.type, { ...p, amt: p.subs[i].amt, item: p.subs[i].name, subs: null, fund: null, after: i + 1 < p.subs.length ? () => { toast(`এন্ট্রি ${toBn(i + 2)}/${toBn(p.subs.length)}`); seq(i + 1); } : null });
    menuSheet(`${p.cat || p.item || 'খরচ'} · মোট ${tk(p.amt)} — ভাগ শনাক্ত হয়েছে`, [{ l: `📝 একটি এন্ট্রি ${tk(p.amt)} (ভাগ: ${txt}, নোটে থাকবে)`, f: () => txForm(null, p.type, { ...p, note: `${p.note} [ভাগ: ${txt}]`, subs: null, fund: null }) }, { l: `✂️ আলাদা ${toBn(p.subs.length)}টি এন্ট্রি (${p.subs.map(x => x.name).join(' + ')})`, f: () => seq(0) }]);
  }
  const makeEntry = text => {
    const t = (text || '').trim(); if (!t) return toast('কিছু লিখুন, যেমন: "আজ বাজারে ৮৫০ টাকা খরচ করেছি"');
    if (isQ(t)) return showAns(t, ask(t));
    const p = parseEntry(t); if (!p) { const r = ask(t); if (r) return showAns(t, r); return toast('টাকার অঙ্ক বা প্রশ্ন বুঝতে পারিনি — যেমন: "আজ বাজারে ৮৫০ টাকা খরচ করেছি"'); }
    const o = document.getElementById('sm_ans'); if (o) o.innerHTML = '';
    if (p.fund) return fundChoice(p, p.fund);
    if (p.subsBad) toast('ভাগের যোগফল মোট টাকার সাথে মেলেনি — ভাগ ছাড়াই এন্ট্রি খুলছি');
    if (p.subs) return splitChoice(p);
    if ((p.type === 'expense' || p.type === 'income') && !p.cat) toast('খাত নিশ্চিত বুঝতে পারিনি — ফর্মে নিজে বেছে নিন');
    txForm(null, p.type, p);
  };
  const quickAct = k => { if (k === 'income' || k === 'expense') return txForm(null, k); if (k === 'lend' || k === 'borrow') return loanQuick(k); if (k === 'fund') { const L = funds(); if (!L.length) return toast('কোনো ফান্ড নেই'); return menuSheet('কোন ফান্ডে লেনদেন?', L.map(f => ({ l: `${f.icon || '🗂'} ${f.name}`, f: () => menuSheet(f.name, [{ l: '📥 জমা / আয়', f: () => fundForm(f.id, 'in', null) }, { l: '📤 খরচ / ব্যয়', f: () => fundForm(f.id, 'out', null) }]) }))); } };
  // ---------- পাতার অবস্থা (খোলা/বন্ধ সেকশন, সময়সীমা) ----------
  const UIK = 'ah_sm_ui'; let UI = { per: 'm', open: {}, fh: '30' }; try { const j = JSON.parse(localStorage.getItem(UIK) || '{}'); if (j && typeof j === 'object') UI = { per: j.per || 'm', open: j.open || {}, fh: ['7', '30', '90'].includes(j.fh) ? j.fh : '30' }; } catch (e) {}
  const saveUI = () => { try { localStorage.setItem(UIK, JSON.stringify(UI)); } catch (e) {} };
  const DEF_OPEN = { health: 1, brief: 1, snap: 1, fc: 1, spend: 0, warn: 1, goal: 0, debt: 0, fund: 0, ins: 0, wif: 0, recs: 0 }, isOpen = k => UI.open[k] === undefined ? !!DEF_OPEN[k] : !!UI.open[k];
  const sec = (k, t, body, sub) => `<section class="card smsec${isOpen(k) ? ' open' : ''}" data-sec="${k}"><button class="smhd" data-act="sm-tg" data-s="${k}" aria-expanded="${isOpen(k)}"><span>${t}${sub ? `<small>${sub}</small>` : ''}</span><i aria-hidden="true">▼</i></button><div class="smbd">${body}</div></section>`;
  const PER = [['m', 'এই মাস'], ['pm', 'গত মাস'], ['3', '৩ মাস'], ['6', '৬ মাস'], ['12', '১ বছর']];
  const perMonths = () => { const cur = todayStr().slice(0, 7); if (UI.per === 'm') return [cur]; if (UI.per === 'pm') return [shiftMonth(cur, -1)]; const n = +UI.per || 3, r = []; for (let i = n - 1; i >= 0; i--) r.push(shiftMonth(cur, -i)); return r; };
  const perText = () => ({ m: 'এই মাস', pm: 'গত মাস', '3': 'গত ৩ মাস (চলতি মাস সহ)', '6': 'গত ৬ মাস (চলতি মাস সহ)', '12': 'গত ১ বছর (চলতি মাস সহ)' }[UI.per] || 'এই মাস');
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), pct = v => toBn(Math.round(v * 100));
  const toneOf = sc => sc >= 70 ? 'pos' : sc >= 45 ? 'warn' : 'risk';
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const stamp = t => { const d = new Date(t), h = d.getHours(), m = d.getMinutes(), tm = `${toBn(h % 12 || 12)}:${toBn(String(m).padStart(2, '0'))} ${h < 12 ? 'AM' : 'PM'}`; return ymd(d) === todayStr() ? `আজ, ${tm}` : `${toBn(d.getDate())}/${toBn(d.getMonth() + 1)}, ${tm}`; };
  // ---------- আর্থিক স্বাস্থ্য স্কোর (শুধু ব্যক্তিগত হিসাব; ফান্ড মেশানো হয় না) ----------
  function health() {
    const H = hist(), n = H.length, rows = H.map(m => { const s = sums(m); return { i: s.income, e: s.expense, l: s.loan }; }), txc = H.reduce((a, m) => a + monthTx(m).length, 0);
    if (n < 2 || txc < 12) return { ok: false, n, txc };
    const C = [], sI = rows.reduce((a, r) => a + r.i, 0), sE = rows.reduce((a, r) => a + r.e, 0), sL = rows.reduce((a, r) => a + r.l, 0), F = forecast(), D = debts();
    const incs = rows.map(r => r.i).filter(v => v > 0);
    if (incs.length >= 2) { const mu = mean(incs), cv = mu ? Math.sqrt(mean(incs.map(v => (v - mu) ** 2))) / mu : 1, sc = clamp((100 - cv * 200) * (incs.length / n)); C.push({ k: 'inc', ic: '💰', name: 'আয়', w: 20, sc, txt: `আয় ${incs.length === n ? 'প্রতি মাসেই এসেছে' : 'কিছু মাসে আসেনি'}, মাসে মাসে ওঠানামা প্রায় ${pct(cv)}%` }); }
    if (sI > 0) { const r = sE / sI; C.push({ k: 'exp', ic: '📉', name: 'ব্যয় নিয়ন্ত্রণ', w: 25, sc: clamp((1.1 - r) / .5 * 100), txt: `গত ${toBn(n)} মাসে আয়ের ${pct(r)}% ব্যয় হয়েছে` }); }
    const aE = sE / n, bal = totalBal();
    if (aE > 0) { const run = bal / aE; let sc = bal <= 0 ? 0 : clamp(run / 3 * 100), note = ''; if (F && F.min < 0) { sc = Math.min(sc, 25); note = '; পূর্বাভাসে ঘাটতির ঝুঁকি আছে'; } else if (F && F.negI >= 0) { sc = Math.min(sc, 60); note = '; খারাপ পরিস্থিতিতে ঘাটতির আশঙ্কা'; } C.push({ k: 'cash', ic: '💵', name: 'ক্যাশ ফ্লো', w: 20, sc, txt: bal <= 0 ? 'হাতে টাকা নেই বা ঋণাত্মক' : `হাতের টাকায় প্রায় ${toBn(run.toFixed(1))} মাসের খরচ চলবে${note}` }); }
    if (sI > 0) { const r = (sI - sE - sL) / sI, sc = r >= .2 ? 100 : r >= 0 ? 30 + r / .2 * 70 : clamp(30 + r * 150); C.push({ k: 'sav', ic: '🏦', name: 'সঞ্চয়', w: 15, sc, txt: r >= 0 ? `গত ${toBn(n)} মাসে আয়ের ${pct(r)}% উদ্বৃত্ত থেকেছে` : 'আয়ের চেয়ে ব্যয় (ও ঋণ পরিশোধ) বেশি হয়েছে' }); }
    const gs = (pl.goals ? pl.goals() : []).filter(g => +g.target > 0);
    if (gs.length) { const net = sI > 0 ? (sI - sE - sL) / n : 0, pr = mean(gs.map(g => clamp((+g.saved || 0) / +g.target * 100, 0, 100) / 100)); C.push({ k: 'goal', ic: '🎯', name: 'লক্ষ্য', w: 10, sc: net > 0 ? 60 + Math.min(40, pr * 40) : 25 + Math.min(20, pr * 20), txt: `${toBn(gs.length)}টি লক্ষ্য, গড়ে ${pct(pr)}% অগ্রগতি${net > 0 ? '' : '; মাসিক উদ্বৃত্ত নেই'}` }); }
    if (D.get > 0 || D.give > 0) { const aI = sI / n; C.push({ k: 'debt', ic: '💳', name: 'দেনা-পাওনা', w: 10, sc: D.give <= 0 ? 100 : aI > 0 ? clamp(100 - D.give / aI * 60) : 50, txt: D.give > 0 ? `দেনা ${tk(Math.round(D.give))}${D.get > 0 ? `, পাওনা ${tk(Math.round(D.get))}` : ''}` : `কোনো দেনা নেই, পাওনা ${tk(Math.round(D.get))}` }); }
    if (C.length < 3) return { ok: false, n, txc };
    const tw = C.reduce((a, c) => a + c.w, 0), raw = C.reduce((a, c) => a + c.w * c.sc, 0) / tw, score = clamp(Math.round(raw / 5) * 5);
    const label = score >= 80 ? 'খুব ভালো অবস্থায়' : score >= 65 ? 'ভালো অবস্থায়' : score >= 50 ? 'মোটামুটি অবস্থায়' : score >= 35 ? 'নজর দেওয়া দরকার' : 'ঝুঁকির মধ্যে';
    const hi = n >= 3 && txc >= 30, st = [...C].sort((a, b) => b.sc - a.sc)[0], wk = [...C].sort((a, b) => a.sc - b.sc)[0];
    const why = `${st.sc >= 60 ? `আপনার <b>${st.name}</b> তুলনামূলক ভালো (${esc(st.txt)})।` : ''} ${wk.sc < 60 ? `সবচেয়ে বেশি নজর দেওয়া দরকার <b>${wk.name}</b> — ${esc(wk.txt)}।` : 'কোনো খাত বিশেষ দুর্বল নয়।'}`;
    return { ok: true, score, label, tone: toneOf(score), C, n, txc, conf: hi ? 'high' : 'mid', why };
  }
  const confTag = c => c === 'high' ? '<span class="smcf tc-pos">🟢 বেশি নির্ভরযোগ্য</span>' : c === 'mid' ? '<span class="smcf tc-warn">🟡 মাঝারি নির্ভরযোগ্য</span>' : '<span class="smcf tc-risk">🔴 সীমিত নির্ভরযোগ্য</span>';
  // ---------- আজকের ব্রিফিং ----------
  function briefing(F, A) {
    const items = [], td = todayStr(), cur = td.slice(0, 7), dd = +td.slice(8), pm = shiftMonth(cur, -1);
    if (F) { if (F.min < 0) items.push({ sev: 4, tone: 'risk', dot: '🔴', t: `এই হারে চললে ব্যালেন্স প্রায় ${toBn(F.minI)} দিন পরে ঋণাত্মক হতে পারে।` }); else if (F.negI >= 0) items.push({ sev: 2, tone: 'warn', dot: '🟡', t: 'স্বাভাবিক অবস্থায় ব্যালেন্স ঠিক আছে; তবে আয় কমলে বা খরচ বাড়লে ঘাটতির ঝুঁকি আছে।' }); else items.push({ sev: 0, tone: 'pos', dot: '🟢', t: 'আপনার বর্তমান ব্যালেন্স স্বাভাবিক সীমায় আছে।' }); }
    const ex = (m, lim) => monthTx(m).filter(t => t.type === 'expense' && (!lim || +t.date.slice(8) <= lim)).reduce((a, t) => a + (+t.amt || 0), 0), so = ex(cur), pv = ex(pm, dd);
    if (pv >= 500 && so > 0) { const df = (so - pv) / pv; if (df >= .1) items.push({ sev: 2, tone: 'warn', dot: '🟡', t: `এই মাসে এখন পর্যন্ত ব্যয় গত মাসের একই সময়ের চেয়ে ${pct(df)}% বেশি।` }); else if (df <= -.1) items.push({ sev: 0, tone: 'pos', dot: '🟢', t: `এই মাসে এখন পর্যন্ত ব্যয় গত মাসের একই সময়ের চেয়ে ${pct(-df)}% কম।` }); }
    A.slice(0, 2).forEach(a => items.push({ sev: a.sev === 2 ? 3 : 2, tone: a.sev === 2 ? 'risk' : 'warn', dot: a.sev === 2 ? '🔴' : '🟡', t: `${a.t} — ${a.s}` }));
    funds().filter(f => f.bal < 0).slice(0, 2).forEach(f => items.push({ sev: 3, tone: 'risk', dot: '🔴', t: `${f.name} ফান্ডে ঘাটতি আছে (${tk(Math.round(Math.abs(f.bal)))}) — এটি ফান্ডের নিজস্ব হিসাব, আপনার ব্যক্তিগত ব্যালেন্স থেকে আলাদা।` }));
    items.sort((a, b) => b.sev - a.sev); const top = items.slice(0, 5);
    let tip; if (!top.length) tip = 'আরও কিছু transaction data জমলে এই ব্রিফিং আরও নির্ভুল হবে।'; else if (F && F.min < 0) tip = 'ব্যয়ের এই গতি অব্যাহত থাকলে মাসের মাঝামাঝি ব্যালেন্স কমে যেতে পারে। আগামী কয়েকদিন অপ্রয়োজনীয় খরচ কিছুটা কমাতে পারলে ব্যালেন্স স্থিতিশীল রাখা সহজ হতে পারে।'; else if (A.length) tip = 'অস্বাভাবিক হিসেবে চিহ্নিত খরচটি একবার দেখে নিতে পারেন; এটি নিয়মিত খরচ হলে "প্রতি মাসে" চিহ্নিত করে রাখলে পূর্বাভাস আরও নির্ভুল হয়।'; else if (top.some(x => x.sev === 2)) tip = 'এই মাসের ব্যয়ের গতি একটু বেশি। আগামী কয়েকদিন বড় খরচগুলোর দিকে নজর রাখলে মাস শেষের উদ্বৃত্ত ভালো থাকতে পারে।'; else tip = 'এখন বিশেষ চিন্তার কিছু নেই। নিয়মিত হিসাব যোগ করতে থাকলে বিশ্লেষণ আরও নির্ভুল হবে।';
    return { items: top, tip };
  }
  // ---------- স্ন্যাপশট ----------
  function snapshot() {
    const ms = perMonths(); let inc = 0, exp = 0, net = 0; ms.forEach(m => { const s = sums(m); inc += s.income; exp += s.expense; net += monthNet(m); });
    const D = debts(), FS = funds(), sv = sums(todayStr().slice(0, 7)).saving, bal = totalBal(), nf = (v) => (v < 0 ? '−' : '') + tk(Math.abs(Math.round(v)));
    return `<div class="smbig"><small>💰 বর্তমান ব্যালেন্স</small><b class="${bal < 0 ? 'neg' : ''}">${nf(bal)}</b></div>
    <p class="shint" style="margin:10px 0 6px">${perText()} — আয়, ব্যয় ও ক্যাশ ফ্লো</p>
    <div class="smtri"><div><small>↗ আয়</small><b class="inc">${tk(Math.round(inc))}</b></div><div><small>↘ ব্যয়</small><b class="exp">${tk(Math.round(exp))}</b></div><div><small>নেট ক্যাশ ফ্লো</small><b class="${net < 0 ? 'exp' : 'inc'}">${nf(net)}</b></div></div>
    <div class="smmini"><span>🤝 পাওনা <b>${tk(Math.round(D.get))}</b></span><span>💳 দেনা <b>${tk(Math.round(D.give))}</b></span><span>🐷 চলতি মাসের সঞ্চয় <b>${tk(Math.round(sv))}</b></span>${FS.length ? `<span>🗂 ফান্ড মোট <b>${nf(FS.reduce((a, f) => a + f.bal, 0))}</b></span>` : ''}</div>
    ${FS.length ? '<p class="shint">ফান্ডের টাকা আলাদা হিসাব; ওপরের ব্যক্তিগত ব্যালেন্সে ধরা হয়নি।</p>' : ''}`;
  }
  // ---------- ৭/৩০/৯০ দিনের পূর্বাভাস ----------
  let CH = null; const money = v => (v < 0 ? '−' : '') + tk(Math.abs(Math.round(v))), dstr = d => `${toBn(+d.slice(8))}/${toBn(+d.slice(5, 7))}`;
  function actual(k) { const td = todayStr(), arr = []; let b = totalBal(); for (let j = 0; j <= k; j++) { const d = dIn(td, -j), di = dayInfo(d); arr.unshift({ date: d, bal: b, inc: di.inc, exp: di.exp }); b -= di.net; } return arr; }
  function fconf(F, h) {
    const n = F.H.length; let lv = n >= 3 && F.txc >= 30 && (F.cv === null || F.cv < .3) ? 2 : n >= 2 && F.txc >= 12 ? 1 : 0; if (h === 90) lv = Math.max(0, lv - 1);
    let why = lv === 2 ? `গত ${toBn(n)} মাসের পর্যাপ্ত transaction data থাকায় এই পূর্বাভাসের নির্ভরযোগ্যতা বেশি।` : lv === 1 ? 'তথ্য আছে, তবে আয়-ব্যয়ের ওঠানামা বা তথ্যের পরিমাণ সীমিত হওয়ায় নির্ভরযোগ্যতা মাঝারি।' : 'সাম্প্রতিক data কম হওয়ায় এই পূর্বাভাসের নির্ভরযোগ্যতা সীমিত।'; if (h === 90) why += ' ৯০ দিনের মতো লম্বা সময়ের পূর্বাভাস স্বভাবতই কম নিশ্চিত।';
    return { lv, why, tag: confTag(['low', 'mid', 'high'][lv]) };
  }
  function chart2(F, h) {
    const A = h === 7 ? 14 : 30, act = actual(A), W = 340, Hh = 170, P = 8, tot = A + h, fm = F.full, pts = [];
    act.forEach((x, k) => pts.push({ i: k - A, date: x.date, bal: x.bal, inc: x.inc, exp: x.exp, st: 'a' }));
    for (let i = 1; i <= h; i++) pts.push({ i, date: dIn(F.td, i), bal: fm.mid[i], inc: fm.di[i], exp: fm.de[i], lo: fm.low[i], hi: fm.high[i], st: 'f' });
    const all = [...act.map(x => x.bal), ...fm.low.slice(0, h + 1), ...fm.high.slice(0, h + 1), 0], mx = Math.max(...all), mn = Math.min(...all), sp = mx - mn || 1;
    const X = i => P + (i + A) * (W - 2 * P) / tot, Y = v => P + (mx - v) * (Hh - 2 * P) / sp, f1 = v => v.toFixed(1);
    const ap = act.map((x, k) => (k ? 'L' : 'M') + f1(X(k - A)) + ' ' + f1(Y(x.bal))).join(' '); let fp = 'M' + f1(X(0)) + ' ' + f1(Y(fm.mid[0])); for (let i = 1; i <= h; i++) fp += ' L' + f1(X(i)) + ' ' + f1(Y(fm.mid[i]));
    let band = ''; for (let i = 0; i <= h; i++) band += (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(fm.high[i])) + ' '; for (let i = h; i >= 0; i--) band += 'L' + f1(X(i)) + ' ' + f1(Y(fm.low[i])) + ' '; band += 'Z';
    CH = { pts, A, h, W, P, tot, X, Y };
    return `<svg viewBox="0 0 ${W} ${Hh}" class="smch" data-act="sm-pt" role="img" aria-label="ব্যালেন্স: বাস্তব ও পূর্বাভাস। যেকোনো দিনে ট্যাপ করুন"><g class="tc-ai"><path d="${band}" fill="var(--tc)" opacity=".15"/></g><line x1="${P}" x2="${W - P}" y1="${f1(Y(0))}" y2="${f1(Y(0))}" stroke="var(--exp)" stroke-dasharray="4 3" opacity=".6"/><line x1="${f1(X(0))}" x2="${f1(X(0))}" y1="${P}" y2="${Hh - P}" stroke="var(--mut)" stroke-dasharray="1 4" opacity=".7"/><g class="tc-info"><path d="${ap}" fill="none" stroke="var(--tc)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g><g class="tc-ai"><path d="${fp}" fill="none" stroke="var(--tc)" stroke-width="2.4" stroke-dasharray="6 5" stroke-linecap="round"/></g><line id="sm_mk" x1="0" x2="0" y1="${P}" y2="${Hh - P}" stroke="var(--txt,#888)" opacity="0" stroke-width="1"/><circle id="sm_mc" r="4.5" cx="0" cy="0" fill="var(--card,#fff)" stroke="var(--txt,#888)" stroke-width="2" opacity="0"/></svg>`;
  }
  function fcHtml(F) {
    const h = +UI.fh, fm = F.full, cf = fconf(F, h), td = F.td, dim = new Date(+td.slice(0, 4), +td.slice(5, 7), 0).getDate(), dd = +td.slice(8), rem = dim - dd;
    const lo = Math.min(fm.low[h], fm.high[h]), hi = Math.max(fm.low[h], fm.high[h]);
    const sc = (cls, ic, nm, v) => `<div class="smsc tc-${cls}"><span>${ic} ${nm}</span><b>${money(v)}</b></div>`;
    let eom = ''; if (rem > 0) { const so = monthTx(td.slice(0, 7)).filter(t => t.type === 'expense').reduce((a, t) => a + (+t.amt || 0), 0); eom = `<div class="smeom tc-ai"><b>📅 মাস শেষের সম্ভাব্য অবস্থা</b><p>${toBn(rem)} দিন বাকি। বর্তমান ধারা চললে মাস শেষে আনুমানিক <b>${money(fm.mid[rem])}</b> থাকতে পারে (সম্ভাব্য ${money(Math.min(fm.low[rem], fm.high[rem]))} থেকে ${money(Math.max(fm.low[rem], fm.high[rem]))})। এ মাসে এখন পর্যন্ত গড়ে দিনে ${tk(Math.round(so / dd))} ব্যয় হয়েছে।</p></div>`; }
    const why = `<div class="smwhy" id="sm_fwhy"><p><b>কোন তথ্য থেকে এই পূর্বাভাস:</b></p><ul class="smul"><li>বর্তমান ব্যালেন্স ${money(F.now)}</li><li>গত ${toBn(F.H.length)} মাসের গড় আয় ${tk(Math.round(F.aI))}, গড় ব্যয় ${tk(Math.round(F.aE))} (${toBn(F.txc)}টি লেনদেন)</li><li>আয় মাসের যে তারিখগুলোতে আসে, সেই তারিখ ধরে বসানো হয়েছে${F.f0 < 1 ? `; এ মাসের আয়ের প্রায় ${pct(1 - F.f0)}% আগেই এসেছে, তাই বাকিটা ধরা হয়েছে` : ''}</li><li>"প্রতি মাসে" চিহ্নিত নিয়মিত খরচ ${toBn(F.nrec)}টি, মোট ${tk(Math.round(F.fx))}</li><li>ঋণ পরিশোধ ও সঞ্চয়ে গড়ে মাসে ${tk(Math.round(F.aOut))} বাইরে যায়</li><li>বাকি খরচ গড় থেকে সমানভাবে প্রতিদিনে ভাগ করা</li></ul><p><b>দৃশ্যগুলো:</b> স্বাভাবিক = গড়ের মতো চললে; বেশি খরচ হলে = আয় ১৫% কম, খরচ ২০% বেশি; কম খরচ হলে = আয় ৫% বেশি, খরচ ১০% কম।</p><p class="shint">যা ধরা হয়নি: ভবিষ্যতে পাওনা ফেরত/দেনা পরিশোধ, অনিয়মিত বড় আয় বা বড় খরচ। তাই এটি অনুমান, নিশ্চিত হিসাব নয়।</p></div>`;
    return `<div class="smper smfh" role="group" aria-label="পূর্বাভাসের সময়">${[['7', '৭ দিন'], ['30', '৩০ দিন'], ['90', '৯০ দিন']].map(([v, l]) => `<button class="${UI.fh === v ? 'on' : ''}" data-act="sm-fh" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="smk ${fm.mid[h] < 0 ? 'bad' : ''}"><div><small>এখন হাতে</small><b>${money(F.now)}</b></div><div><small>${toBn(h)} দিন পর (আনুমানিক)</small><b>${money(fm.mid[h])}</b></div></div>
    <div class="smscs">${sc('pos', '🟢', 'স্বাভাবিক খরচ', fm.mid[h])}${sc('info', '🔵', 'কম খরচ হলে', fm.high[h])}${sc('risk', '🔴', 'বেশি খরচ হলে', fm.low[h])}</div>
    <p class="shint" style="margin:8px 2px 2px">সম্ভাব্য পরিসর: <b>${money(lo)} – ${money(hi)}</b></p>
    <div class="smcfrow">${cf.tag}<button class="slink2" data-act="sm-why" data-t="sm_fwhy">ⓘ কেন এই পূর্বাভাস?</button></div><p class="shint" style="margin:2px 2px 8px">${cf.why}</p>${why}
    ${chart2(F, h)}<div class="smtip2" id="sm_tip">চার্টে যেকোনো দিনে ট্যাপ করলে তারিখ, ব্যালেন্স, আয় ও ব্যয় দেখা যাবে।</div>
    <div class="smleg"><span><i class="l3"></i>বাস্তব</span><span><i class="l4"></i>পূর্বাভাস (আনুমানিক)</span><span><i class="l2"></i>সম্ভাব্য পরিসর</span></div>${eom}`;
  }
  // ---------- ব্যয়ের বুদ্ধিমান বিশ্লেষণ ----------
  let SPINS = [];
  function spend() {
    const H = hist(), td = todayStr(), cur = td.slice(0, 7), dd = +td.slice(8), pm = shiftMonth(cur, -1), cat = t => t.cat || 'অন্যান্য';
    const ex = (m, lim) => monthTx(m).filter(t => t.type === 'expense' && (!lim || +t.date.slice(8) <= lim));
    const allE = DB.tx.filter(t => t.type === 'expense').length; if (!H.length || allE < 8) { SPINS = []; return '<div class="smem">আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।</div>'; }
    const tot = {}; perMonths().forEach(m => ex(m).forEach(t => { tot[cat(t)] = (tot[cat(t)] || 0) + (+t.amt || 0); })); const all = Object.values(tot).reduce((a, b) => a + b, 0), top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const A = {}, B = {}; ex(cur, dd).forEach(t => { A[cat(t)] = (A[cat(t)] || 0) + (+t.amt || 0); }); ex(pm, dd).forEach(t => { B[cat(t)] = (B[cat(t)] || 0) + (+t.amt || 0); });
    const cmp = [...new Set([...Object.keys(A), ...Object.keys(B)])].map(c => ({ c, a: A[c] || 0, b: B[c] || 0 })).sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b)).slice(0, 6);
    const ins = [];
    cmp.forEach(r => { if (r.b > 0) { const ch = (r.a - r.b) / r.b; if (ch >= .25 && r.a - r.b >= 300) ins.push({ tone: 'warn', t: `📈 "${r.c}" খাতে ব্যয় গত মাসের একই সময়ের চেয়ে ${pct(ch)}% বেড়েছে (${tk(Math.round(r.b))} → ${tk(Math.round(r.a))})।` }); else if (ch <= -.25 && r.a > 0 && r.b - r.a >= 300) ins.push({ tone: 'pos', t: `📉 "${r.c}" খাতে ব্যয় গত মাসের একই সময়ের চেয়ে ${pct(-ch)}% কমেছে (${tk(Math.round(r.b))} → ${tk(Math.round(r.a))})।` }); } });
    const d14 = dIn(td, -14), d28 = dIn(td, -28), fr = {}, fp = {}; DB.tx.forEach(t => { if (t.type !== 'expense' || !t.date) return; if (t.date > d14 && t.date <= td) fr[cat(t)] = (fr[cat(t)] || 0) + 1; else if (t.date > d28 && t.date <= d14) fp[cat(t)] = (fp[cat(t)] || 0) + 1; });
    Object.keys(fr).forEach(c => { if (fr[c] >= 4 && (fp[c] || 0) >= 2 && fr[c] >= fp[c] * 1.5) ins.push({ tone: 'info', t: `🔁 "${c}" খাতে গত ১৪ দিনে ${toBn(fr[c])}বার খরচ হয়েছে (আগের ১৪ দিনে ${toBn(fp[c])}বার) — খরচের বারংবারতা বেড়েছে।` }); });
    if (H.length >= 2) { let e1 = 0, d1 = 0, e2 = 0, d2 = 0; H.forEach(m => { const ld = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); d1 += 20; d2 += ld - 20; monthTx(m).forEach(t => { if (t.type !== 'expense' || t.recur === 'month') return; if (+t.date.slice(8) > 20) e2 += +t.amt || 0; else e1 += +t.amt || 0; }); }); const a1 = e1 / d1, a2 = e2 / d2; if (a1 > 0 && a2 > a1 * 1.25) ins.push({ tone: 'info', t: `🗓️ গত ${toBn(H.length)} মাসে মাসের শেষ ১০ দিনে গড় দৈনিক ব্যয় (${tk(Math.round(a2))}) প্রথম ২০ দিনের (${tk(Math.round(a1))}) চেয়ে বেশি ছিল।` }); }
    if (H.length >= 3) { const e = H.slice(0, 3).map(m => sums(m).expense).reverse(); if (e[0] > 0 && e[1] > e[0] * 1.05 && e[2] > e[1] * 1.05) ins.push({ tone: 'warn', t: `📈 গত ৩ মাসে মাসিক ব্যয় ধারাবাহিকভাবে বেড়েছে (${e.map(v => tk(Math.round(v))).join(' → ')})।` }); else if (e[0] > 0 && e[1] < e[0] * .95 && e[2] < e[1] * .95) ins.push({ tone: 'pos', t: `📉 গত ৩ মাসে মাসিক ব্যয় ধারাবাহিকভাবে কমেছে (${e.map(v => tk(Math.round(v))).join(' → ')})।` }); }
    SPINS = ins;
    const bars = top.map(([c, v]) => `<div class="smbar"><div><span>${esc(c)}</span><b>${tk(Math.round(v))} <small>${pct(v / all)}%</small></b></div><i><u style="width:${Math.round(v / all * 100)}%"></u></i></div>`).join('');
    const cm = cmp.map(r => { const ch = r.b > 0 ? (r.a - r.b) / r.b : null; return `<div class="smcr"><span>${esc(r.c)}</span><em>${tk(Math.round(r.b))} → ${tk(Math.round(r.a))}</em><b class="${ch === null ? '' : ch > 0 ? 'exp' : ch < 0 ? 'inc' : ''}">${ch === null ? (r.a > 0 ? 'নতুন' : '—') : (ch > 0 ? '↑ ' : ch < 0 ? '↓ ' : '') + pct(Math.abs(ch)) + '%'}</b></div>`; }).join('');
    return `<p class="shint" style="margin-top:0">${perText()} — খাতভিত্তিক ব্যয় (মোট ${tk(Math.round(all))})</p>${bars}
    <h4 class="msh">📊 এই মাস বনাম গত মাস</h4><p class="shint" style="margin-top:0">গত মাসের একই সময়ের (১–${toBn(dd)} তারিখ) সঙ্গে তুলনা</p>${cm || '<div class="smem">তুলনার মতো তথ্য নেই।</div>'}
    <h4 class="msh">📈 যা লক্ষ্য করা গেছে</h4>${ins.length ? ins.slice(0, 5).map(x => `<div class="smbr tc-${x.tone}"><p>${esc(x.t)}</p></div>`).join('') : '<div class="smem">এখন বিশেষ কোনো পরিবর্তন চোখে পড়েনি। আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।</div>'}`;
  }
  function goodChanges() {
    const H = hist(), td = todayStr(), cur = td.slice(0, 7), dd = +td.slice(8), res = []; if (H.length < 2 || dd < 10) return res;
    const dim = new Date(+cur.slice(0, 4), +cur.slice(5, 7), 0).getDate(), frac = dd / dim, cats = {}, now = {};
    H.forEach(m => monthTx(m).forEach(t => { if (t.type === 'expense') cats[t.cat || 'অন্যান্য'] = (cats[t.cat || 'অন্যান্য'] || 0) + (+t.amt || 0) / H.length; })); monthTx(cur).forEach(t => { if (t.type === 'expense') now[t.cat || 'অন্যান্য'] = (now[t.cat || 'অন্যান্য'] || 0) + (+t.amt || 0); });
    Object.entries(cats).forEach(([c, a]) => { const v = now[c] || 0; if (a >= 1000 && v / frac < a * .7 && a - v / frac >= 500) res.push({ ic: '🟢', t: `${c}: এ মাসে খরচ গড়ের চেয়ে কম`, s: `এখন পর্যন্ত ${tk(Math.round(v))}; আগের মাসগুলোর গড় ${tk(Math.round(a))}`, why: `মাসের ${toBn(dd)} তারিখ পর্যন্ত এই খাতে ${tk(Math.round(v))} খরচ হয়েছে; এই গতিতে মাস শেষে প্রায় ${tk(Math.round(v / frac))}, যা আগের মাসগুলোর গড় ${tk(Math.round(a))}-এর চেয়ে কম।`, todo: 'এভাবে চালিয়ে যেতে পারলে মাস শেষের উদ্বৃত্ত ভালো থাকতে পারে।' }); });
    return res.slice(0, 3);
  }
  function warnHtml(A) {
    const G = goodChanges(), hi = A.filter(x => x.sev === 2), md = A.filter(x => x.sev === 1); let k = 0;
    const item = (x, tone) => { const id = 'wh' + (k++); return `<div class="sma tc-${tone}"><span>${x.ic}</span><div><b>${esc(x.t)}</b><small>${esc(x.s)}</small>${x.why ? `<button class="slink2" data-act="sm-why" data-t="${id}">ⓘ কেন? · 💡 কী করতে পারেন?</button><div class="smwhy" id="${id}"><p>${esc(x.why)}</p><p class="smtodo">💡 ${esc(x.todo || '')}</p></div>` : ''}</div></div>`; };
    const grp = (h, tone, L) => L.length ? `<h4 class="msh tc-${tone}">${h}</h4>${L.map(x => item(x, tone)).join('')}` : '';
    const out = grp('🔴 উচ্চ সতর্কতা', 'risk', hi) + grp('🟡 নজরে রাখুন', 'warn', md) + grp('🟢 ভালো পরিবর্তন', 'pos', G);
    return out || `<div class="smem">${hist().length < 2 ? 'তুলনার জন্য অন্তত ২ মাসের তথ্য দরকার। আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।' : '✅ এখন পর্যন্ত অস্বাভাবিক কিছু পাওয়া যায়নি।'}</div>`;
  }
  // ---------- লক্ষ্য ও সঞ্চয় ----------
  const addDays = (d, n) => dIn(d, Math.round(n)), dText = d => `${toBn(+d.slice(8))} ${monthLabel(d.slice(0, 7))}`;
  const mdText = m => `${toBn(Math.floor(m))} মাস ${toBn(Math.round((m % 1) * 30))} দিন`;
  function goalsData() {
    const gs = pl.goals ? pl.goals() : [], H = hist(), n = H.length, td = todayStr();
    const net = n ? mean(H.map(m => { const s = sums(m); return s.income - s.expense - s.loan; })) : null;
    return { net, n, list: gs.map(g => {
      const t = +g.target || 0, sv = +g.saved || 0, rem = Math.max(0, t - sv), dep = (g.hist || []).filter(h => h.a > 0); let dr = null;
      if (dep.length >= 2) { const f = dep[0].d.slice(0, 7), nw = td.slice(0, 7), mo = Math.max(1, (+nw.slice(0, 4) - +f.slice(0, 4)) * 12 + (+nw.slice(5) - +f.slice(5)) + 1); dr = dep.reduce((a, h) => a + h.a, 0) / mo; }
      const rate = dr && dr > 0 ? dr : net && net > 0 ? net : null, src = dr && dr > 0 ? 'dep' : 'net', mo = rate && rem > 0 ? rem / rate : null, endD = mo ? addDays(td, mo * 30.4) : null;
      let req = null, late = false, left = null; if (g.due && rem > 0) { left = (new Date(g.due + 'T12:00:00') - new Date(td + 'T12:00:00')) / 864e5 / 30.4; if (left > 0) { req = rem / left; if (mo && mo > left + .3) late = true; } else late = true; }
      const extra = n && net && net > 0 ? Math.max(500, Math.round(net * .25 / 500) * 500) : (rate ? Math.max(500, Math.round(rate * .25 / 500) * 500) : 0), mo2 = rate && rem > 0 && extra ? rem / (rate + extra) : null;
      return { g, t, sv, rem, pctv: t ? sv / t : 0, done: rem <= 0 && t > 0, due: g.due || '', rate, src, mo, endD, req, late, left, extra, gain: mo && mo2 ? mo - mo2 : null };
    }) };
  }
  function goalsHtml() {
    const D = goalsData(); if (!D.list.length) return '<div class="smem">কোনো সঞ্চয়ের লক্ষ্য নেই। একটি লক্ষ্য ঠিক করলে সম্ভাব্য শেষ তারিখ ও প্রয়োজনীয় মাসিক সঞ্চয় দেখানো যাবে।</div><button class="btn pri wide" data-act="pl-gnew" style="margin-top:10px">🎯 লক্ষ্য তৈরি করুন</button>';
    const cards = D.list.map(x => { const g = x.g, pc = Math.min(100, Math.round(x.pctv * 100));
      const lines = []; if (x.done) lines.push('🏆 লক্ষ্য পূরণ হয়েছে।');
      else if (x.rate) { lines.push(`${x.src === 'dep' ? 'এই লক্ষ্যে জমার গড় গতি' : 'মাসিক গড় উদ্বৃত্ত'} ${tk(Math.round(x.rate))}/মাস ধরলে লক্ষ্য পূরণ হতে আনুমানিক <b>${mdText(x.mo)}</b> লাগতে পারে (${dText(x.endD)})।`); if (x.gain && x.gain >= .5) lines.push(`মাসে অতিরিক্ত ${tk(x.extra)} সঞ্চয় করতে পারলে লক্ষ্যটি আনুমানিক ${toBn(Math.round(x.gain * 10) / 10)} মাস আগে পূরণ হতে পারে।`); }
      else lines.push(D.n < 1 ? 'আরও কিছু transaction data জমলে সম্ভাব্য শেষ তারিখ দেখানো যাবে।' : 'এখন মাসিক উদ্বৃত্ত নেই (আয় ≤ খরচ), তাই সময়ের হিসাব করা যাচ্ছে না। কিছুটা খরচ কমাতে পারলে হিসাব দেখানো যাবে।');
      if (!x.done && x.due) lines.push(x.left > 0 ? `লক্ষ্যের তারিখ ${dText(x.due)} — সময়মতো পূরণ করতে মাসে প্রায় <b>${tk(Math.round(x.req))}</b> সঞ্চয় দরকার।${x.late ? ' বর্তমান গতিতে তারিখের পরে পূরণ হতে পারে।' : ' বর্তমান গতি ঠিক থাকলে সময়মতো পূরণ সম্ভব।'}` : `লক্ষ্যের তারিখ (${dText(x.due)}) পেরিয়ে গেছে।`);
      return `<div class="smgc"><div class="smgh"><b>${x.done ? '🏆' : '🎯'} ${esc(g.name)}</b><span>${toBn(pc)}%</span></div><div class="smpb tc-${x.done ? 'pos' : x.late ? 'warn' : 'info'}"><i style="width:${pc}%"></i></div><div class="smgv"><span>জমা <b>${tk(Math.round(x.sv))}</b></span><span>লক্ষ্য <b>${tk(Math.round(x.t))}</b></span><span>বাকি <b>${tk(Math.round(x.rem))}</b></span></div>${lines.map(l => `<p class="smgp">${l}</p>`).join('')}${x.done ? '' : `<button class="btn ghost wide" data-act="pl-dep" data-id="${esc(g.id)}">➕ জমা করুন</button>`}</div>`; }).join('');
    return cards + `<button class="btn pri wide" data-act="pl-gnew" style="margin-top:6px">🎯 নতুন লক্ষ্য তৈরি করুন</button><p class="shint">লক্ষ্যের জমা আলাদা হিসাব, এটি আপনার অ্যাকাউন্ট ব্যালেন্সে ধরা হয় না। সময়ের হিসাব গড় অনুযায়ী অনুমান।</p>`;
  }
  // ---------- দেনা-পাওনা ----------
  function debtData() {
    const rows = debtRows(), td = todayStr(), age = r => r.since ? Math.round((new Date(td + 'T12:00:00') - new Date(r.since + 'T12:00:00')) / 864e5) : null;
    const g = rows.filter(r => r.side === 'get').map(r => ({ ...r, days: age(r) })).sort((a, b) => b.amt - a.amt), v = rows.filter(r => r.side === 'give').map(r => ({ ...r, days: age(r) })).sort((a, b) => b.amt - a.amt);
    return { g, v, get: g.reduce((a, r) => a + r.amt, 0), give: v.reduce((a, r) => a + r.amt, 0), oldG: g.filter(r => r.days >= 30), oldV: v.filter(r => r.days >= 30) };
  }
  function debtHtml(F) {
    const D = debtData(); if (!D.g.length && !D.v.length) return '<div class="smem">কোনো পাওনা বা দেনার হিসাব নেই। "ঋণ/ধার" থেকে যোগ করলে এখানে বিশ্লেষণ আসবে।</div>';
    const row = r => `<div class="smcr"><span>${esc(r.name)}</span><em>${r.days === null ? '' : toBn(r.days) + ' দিন আগে থেকে'}</em><b>${tk(Math.round(r.amt))}</b></div>`;
    const msgs = []; if (D.oldG.length) msgs.push(`আপনার ${toBn(D.oldG.length)}টি পাওনা ৩০ দিনের বেশি পুরোনো (মোট ${tk(Math.round(D.oldG.reduce((a, r) => a + r.amt, 0)))})। একবার তাগাদা বা যোগাযোগ করে দেখতে পারেন।`);
    if (D.oldV.length) msgs.push(`${toBn(D.oldV.length)}টি দেনা ৩০ দিনের বেশি পুরোনো (মোট ${tk(Math.round(D.oldV.reduce((a, r) => a + r.amt, 0)))})। সুবিধামতো পরিশোধের পরিকল্পনা করা ভালো হতে পারে।`);
    if (F && D.get > 0) msgs.push(`বর্তমান পূর্বাভাসে পাওনা টাকা ধরা হয়নি। সবটা ফেরত পেলে ৩০ দিন পর সম্ভাব্য ব্যালেন্স ${money(F.end + D.get)} হতে পারে; না পেলে আনুমানিক ${money(F.end)}।`);
    if (F && D.give > 0) msgs.push(`পূর্বাভাসে দেনা পরিশোধও ধরা হয়নি। পুরোটা পরিশোধ করলে ৩০ দিন পর সম্ভাব্য ব্যালেন্স ${money(F.end - D.give)} হতে পারে।`);
    return `<div class="smtri"><div><small>🤝 আমার পাওনা</small><b class="inc">${tk(Math.round(D.get))}</b></div><div><small>💳 আমার দেনা</small><b class="${D.give > 0 ? 'exp' : ''}">${tk(Math.round(D.give))}</b></div><div><small>নেট</small><b class="${D.get - D.give < 0 ? 'exp' : 'inc'}">${money(D.get - D.give)}</b></div></div>
    ${D.g.length ? `<h4 class="msh">পাওনা</h4>${D.g.slice(0, 6).map(row).join('')}` : ''}${D.v.length ? `<h4 class="msh">দেনা</h4>${D.v.slice(0, 6).map(row).join('')}` : ''}
    ${msgs.map(m => `<div class="smbr tc-info"><p>${esc(m)}</p></div>`).join('')}<p class="shint">দিন গণনা হয় সবচেয়ে পুরোনো অনাদায়ী ধার/দেনার তারিখ থেকে। ঋণে পরিশোধের নির্দিষ্ট তারিখ রাখা হয় না, তাই "মেয়াদ পেরিয়েছে" বলা যায় না।</p>`;
  }
  // ---------- ফান্ড (ব্যক্তিগত হিসাব থেকে সম্পূর্ণ আলাদা) ----------
  function fundData() {
    const td = todayStr(), cur = td.slice(0, 7), pm = shiftMonth(cur, -1);
    return funds().map(f => {
      const tx = fundTx(f.id).filter(t => (+t.amt || 0) > 0 && t.date), by = m => { let i = 0, o = 0, k = 0; tx.forEach(t => { if (t.date.slice(0, 7) === m) { k++; if (t.type === 'in') i += +t.amt || 0; else o += +t.amt || 0; } }); return { i, o, n: i - o, k }; };
      const a = by(cur), b = by(pm), past = [1, 2, 3].map(j => by(shiftMonth(cur, -j))).filter(x => x.k > 0), avg = past.length >= 2 ? mean(past.map(x => x.n)) : null, last = tx.reduce((m, t) => t.date > m ? t.date : m, ''), ago = last ? Math.round((new Date(td + 'T12:00:00') - new Date(last + 'T12:00:00')) / 864e5) : null;
      const prior = f.bal - a.n; return { f, a, b, avg, proj: avg === null ? null : f.bal + avg, last, ago, chg: prior > 0 && a.k ? a.n / prior : null };
    });
  }
  function fundHtml() {
    const L = fundData(); if (!L.length) return '<div class="smem">কোনো ফান্ড নেই।</div>';
    return L.map(x => { const f = x.f, tone = f.bal < 0 ? 'risk' : x.proj !== null && x.proj < 0 ? 'warn' : x.a.k && x.a.n < 0 ? 'info' : 'pos';
      const badge = f.bal < 0 ? '⚠️ মনোযোগ দরকার — ঘাটতি আছে' : x.proj !== null && x.proj < 0 ? '🟡 এই ধারায় চললে ঘাটতি হতে পারে' : x.a.k && x.a.n < 0 ? '🔵 এ মাসে ব্যালেন্স কমেছে' : x.a.k && x.a.n > 0 ? '🟢 এ মাসে ব্যালেন্স বেড়েছে' : '';
      return `<div class="smfd tc-${tone}"><div class="smgh"><b>${esc(f.icon || '')} ${esc(f.name)}</b><strong class="${f.bal < 0 ? 'exp' : ''}">${money(f.bal)}</strong></div>${badge ? `<small class="smbd2">${badge}</small>` : ''}
      <div class="smgv"><span>এ মাসে আয় <b>${tk(Math.round(x.a.i))}</b></span><span>ব্যয় <b>${tk(Math.round(x.a.o))}</b></span><span>নেট <b>${money(x.a.n)}</b></span></div>
      <p class="smgp">${x.b.k ? `গত মাসে নেট ${money(x.b.n)} ছিল${x.chg !== null ? `; এ মাসে ব্যালেন্স প্রায় ${x.chg >= 0 ? '+' : '−'}${pct(Math.abs(x.chg))}% বদলেছে` : ''}।` : 'গত মাসের তুলনার মতো তথ্য নেই।'} ${x.last ? `সর্বশেষ লেনদেন ${x.ago === 0 ? 'আজ' : toBn(x.ago) + ' দিন আগে'}।` : 'এখনো কোনো লেনদেন নেই।'} ${x.proj !== null ? `গত মাসগুলোর গড় নেট (${money(x.avg)}/মাস) ধরলে ৩০ দিন পর আনুমানিক ${money(x.proj)}।` : 'পূর্বাভাসের জন্য অন্তত ২ মাসের লেনদেন দরকার।'}</p><a class="slink2" href="${esc(f.href || '#')}">ফান্ডটি খুলুন →</a></div>`; }).join('') + '<p class="shint">প্রতিটি ফান্ড আলাদা হিসাব। ফান্ডের টাকা আপনার ব্যক্তিগত ব্যালেন্স বা স্বাস্থ্য স্কোরে ধরা হয় না। আয়/ব্যয় শুধু ফান্ডের লেনদেন থেকে; অ্যাকাউন্ট-ট্রান্সফার ধরা নেই।</p>';
  }
  // ---------- যদি এমন করি? (সিমুলেটর) ----------
  let WI = { mode: 'cut', amt: 0 };
  const n2 = v => +String(v || '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^\d.]/g, '') || 0;
  const WM = [['cut', '➖ মাসে কম খরচ'], ['more', '➕ মাসে বেশি খরচ'], ['once', '💸 একবারে খরচ'], ['inc', '💰 একবারে আয়']];
  function simOut(F) {
    if (!F) return '<div class="smem">সিমুলেশনের জন্য আগে পূর্বাভাসের মতো তথ্য দরকার। আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।</div>';
    const x = WI.amt; if (!(x > 0)) return '<div class="smem">একটি পরিমাণ লিখুন, তারপর দেখুন পূর্বাভাসে কী বদলায়।</div>';
    const m = F.full.mid.slice(0, 91), dl = i => WI.mode === 'cut' ? x * i / 30 : WI.mode === 'more' ? -x * i / 30 : WI.mode === 'once' ? (i >= 1 ? -x : 0) : (i >= 1 ? x : 0), sc = m.map((v, i) => v + dl(i));
    const W = 340, Hh = 130, P = 8, all = [...m, ...sc, 0], mx = Math.max(...all), mn = Math.min(...all), sp = mx - mn || 1, X = i => P + i * (W - 2 * P) / 90, Y = v => P + (mx - v) * (Hh - 2 * P) / sp, ln = a => a.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
    const better = sc[90] >= m[90], tone = better ? 'pos' : 'risk', minI = sc.reduce((b, v, i) => v < sc[b] ? i : b, 0);
    const row = (h) => `<div class="smcr"><span>${toBn(h)} দিন পর</span><em>${money(m[h])} →</em><b class="${sc[h] >= m[h] ? 'inc' : 'exp'}">${money(sc[h])}</b></div>`;
    let note = ''; if (WI.mode === 'cut') note = `মাসে ${tk(x)} কম খরচ করতে পারলে ৬ মাসে আনুমানিক ${tk(x * 6)} অতিরিক্ত ধরে রাখা সম্ভব হতে পারে।`; else if (WI.mode === 'more') note = `মাসে ${tk(x)} বেশি খরচ হলে ৬ মাসে আনুমানিক ${tk(x * 6)} কম থাকতে পারে।`; else if (WI.mode === 'once') note = sc[minI] < 0 ? `এই খরচ করলে প্রায় ${toBn(minI)} দিন পরে ব্যালেন্স ঋণাত্মক (${money(sc[minI])}) হতে পারে — আগে একবার ভেবে দেখা ভালো।` : `এই খরচের পরেও পূর্বাভাসে ব্যালেন্স ঋণাত্মক হচ্ছে না (সর্বনিম্ন প্রায় ${money(sc[minI])})।`; else note = `এই আয় যোগ হলে ৯০ দিন পর আনুমানিক ${tk(x)} বেশি থাকতে পারে।`;
    return `<svg viewBox="0 0 ${W} ${Hh}" class="smch" role="img" aria-label="সিমুলেশন চার্ট"><line x1="${P}" x2="${W - P}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--exp)" stroke-dasharray="4 3" opacity=".6"/><path d="${ln(m)}" fill="none" stroke="var(--mut)" stroke-width="2" stroke-dasharray="5 5" opacity=".8"/><g class="tc-${tone}"><path d="${ln(sc)}" fill="none" stroke="var(--tc)" stroke-width="2.6" stroke-linecap="round"/></g></svg>
    <div class="smleg"><span><i class="l5"></i>এখনকার পূর্বাভাস</span><span><i class="l6 ${tone}"></i>যদি এমন করি</span></div>${row(7)}${row(30)}${row(90)}<div class="smbr tc-${tone}"><p>${esc(note)}</p></div><p class="shint">এটি বর্তমান পূর্বাভাসের ওপর শুধু অনুমানভিত্তিক হিসাব। কিছুই সংরক্ষণ হয় না।</p>`;
  }
  function simHtml(F) {
    return `<p class="shint" style="margin-top:0">সিদ্ধান্ত নেওয়ার আগে দেখে নিন পূর্বাভাসে কী বদলাতে পারে।</p><div class="smper smwm">${WM.map(([v, l]) => `<button class="${WI.mode === v ? 'on' : ''}" data-act="sm-wi" data-v="${v}">${l}</button>`).join('')}</div>
    <input id="smw_amt" type="text" inputmode="numeric" placeholder="পরিমাণ (টাকা)" value="${WI.amt ? esc(String(WI.amt)) : ''}" autocomplete="off" style="width:100%;margin:6px 0 10px"><div id="sm_simout">${simOut(F)}</div>`;
  }
  // ---------- AI Insights ----------
  function insightsHtml(F, Hh, A) {
    const H = hist(), L = [], n = H.length; if (n < 2) return '<div class="smem">আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।</div>';
    if (F && F.cv !== null) { if (F.cv < .15) L.push({ tone: 'pos', t: `💰 আপনার আয় গত ${toBn(n)} মাস ধরে তুলনামূলক স্থিতিশীল।` }); else if (F.cv > .4) L.push({ tone: 'warn', t: `💰 আপনার আয় মাসে মাসে অনেক ওঠানামা করছে (প্রায় ${pct(F.cv)}%), তাই পূর্বাভাস কিছুটা কম নিশ্চিত।` }); }
    const es = H.map(m => sums(m).expense).filter(v => v > 0); if (es.length >= 3) { const mu = mean(es), cv = mu ? Math.sqrt(mean(es.map(v => (v - mu) ** 2))) / mu : 0; if (cv > .35) L.push({ tone: 'warn', t: `💸 মাসিক খরচের ওঠানামা সাম্প্রতিক সময়ে বেড়েছে (মাসে ${es.map(v => tk(Math.round(v))).join(', ')})।` }); else if (cv < .12) L.push({ tone: 'pos', t: '📊 মাসিক খরচ বেশ স্থির আছে, যা পরিকল্পনা করা সহজ করে।' }); }
    SPINS.forEach(x => L.push({ tone: x.tone, t: x.t }));
    if (Hh && Hh.ok) { const sv = Hh.C.find(c => c.k === 'sav'); if (sv && sv.sc >= 70) L.push({ tone: 'pos', t: `🏦 ${sv.txt}।` }); else if (sv && sv.sc < 40) L.push({ tone: 'warn', t: `🏦 ${sv.txt}।` }); }
    goalsData().list.filter(x => !x.done && x.late && x.left > 0).slice(0, 1).forEach(x => L.push({ tone: 'warn', t: `🎯 "${x.g.name}" লক্ষ্য পূরণ হতে প্রত্যাশার চেয়ে বেশি সময় লাগতে পারে — তারিখের জন্য মাসে প্রায় ${tk(Math.round(x.req))} দরকার।` }));
    return L.length ? L.slice(0, 7).map(x => `<div class="smbr tc-${x.tone}"><p>${esc(x.t)}</p></div>`).join('') + '<p class="shint">এগুলো আপনার আসল লেনদেন থেকে প্রতিবার নতুন করে হিসাব করা হয়, নির্দিষ্ট লেখা নয়।</p>' : '<div class="smem">এখন বিশেষ কোনো ধরন চোখে পড়েনি।</div>';
  }
  // ---------- পরামর্শ কেন্দ্র ----------
  function recsHtml(F, A, Hh) {
    const R = [], D = debtData(), FD = fundData(), G = goalsData(), gc = goodChanges();
    if (F && F.min < 0) R.push({ p: 0, t: `বর্তমান ধারায় ব্যালেন্স প্রায় ${toBn(F.minI)} দিন পরে ঋণাত্মক হতে পারে। আগামী কয়েকদিন অপ্রয়োজনীয় খরচ কিছুটা কমাতে পারলে ব্যালেন্স স্থিতিশীল রাখা সহজ হতে পারে।` });
    FD.filter(x => x.f.bal < 0).forEach(x => R.push({ p: 0, t: `${x.f.name} ফান্ডে ঘাটতি আছে (${tk(Math.round(Math.abs(x.f.bal)))})। ফান্ডের আয়/ব্যয় একবার দেখে নিতে পারেন।` }));
    A.filter(a => a.sev === 2).slice(0, 2).forEach(a => R.push({ p: 1, t: `${a.t}। ${a.todo || ''}` }));
    if (F && F.min >= 0 && F.negI >= 0) R.push({ p: 1, t: 'স্বাভাবিক অবস্থায় ব্যালেন্স ঠিক আছে, তবে খরচ বাড়লে বা আয় কমলে ঘাটতির ঝুঁকি আছে। হাতে কিছু বাড়তি টাকা রাখা নিরাপদ হতে পারে।' });
    if (D.oldG.length) R.push({ p: 1, t: `${toBn(D.oldG.length)}টি পাওনা ৩০ দিনের বেশি পুরোনো। আদায়ের চেষ্টা করলে নগদ প্রবাহ ভালো থাকতে পারে।` });
    G.list.filter(x => !x.done && x.late && x.left > 0).slice(0, 1).forEach(x => R.push({ p: 1, t: `"${x.g.name}" লক্ষ্য তারিখে পূরণ করতে মাসে প্রায় ${tk(Math.round(x.req))} সঞ্চয় দরকার; এখনকার গতি কিছুটা কম।` }));
    A.filter(a => a.sev === 1).slice(0, 2).forEach(a => R.push({ p: 2, t: `${a.t}। ${a.todo || ''}` }));
    if (!G.list.length) R.push({ p: 2, t: 'কোনো সঞ্চয়ের লক্ষ্য নেই। একটি লক্ষ্য ঠিক করলে সময়ের পরিকল্পনা দেখানো সম্ভব হবে।' });
    gc.slice(0, 2).forEach(x => R.push({ p: 3, t: `${x.t}। ${x.todo}` }));
    if (F && F.min >= 0 && F.negI < 0) R.push({ p: 3, t: 'পূর্বাভাসে ব্যালেন্স ঘাটতির ঝুঁকি দেখা যাচ্ছে না। এভাবে নিয়মিত হিসাব রাখলে পরিকল্পনা সহজ হবে।' });
    if (!R.length) return '<div class="smem">আরও কিছু transaction data জমলে আপনার জন্য নির্দিষ্ট পরামর্শ দেওয়া যাবে।</div>';
    const lab = [['🔴', 'জরুরি', 'risk'], ['🟡', 'গুরুত্বপূর্ণ', 'warn'], ['🔵', 'সাধারণ', 'info'], ['🟢', 'ইতিবাচক', 'pos']];
    return R.sort((a, b) => a.p - b.p).slice(0, 8).map(r => `<div class="smbr tc-${lab[r.p][2]}"><span>${lab[r.p][0]}</span><p><b>${lab[r.p][1]}</b> — ${esc(r.t)}</p></div>`).join('') + '<p class="shint">এগুলো আপনার আসল হিসাব থেকে তৈরি পরামর্শ। সিদ্ধান্ত সবসময় আপনার।</p>';
  }
  // ---------- পাতা ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function analysis() { return memo('sm|' + UI.per, () => { const F = forecast(), A = anomalies(); return { t: Date.now(), F, A, G: goalPlan(), Hh: health(), B: briefing(F, A) }; }); }
  function view() {
    const M = analysis(), { F, A, G, Hh, B } = M;
    const fc = !F ? `<div class="smem">পূর্বাভাসের জন্য অন্তত একটি পূর্ণ মাসের আয়-ব্যয়ের তথ্য দরকার। আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।</div>` : fcHtml(F), an = warnHtml(A);
    const sp = spend(); let gl; if (G.none) gl = `<div class="smem">কোনো সঞ্চয়ের লক্ষ্য নেই। "বাজেট ও লক্ষ্য" থেকে একটি লক্ষ্য ঠিক করুন।</div>`;
    else gl = `<p class="shint">গত ${toBn(G.n)} মাসে গড়ে মাসে ${G.net > 0 ? tk(G.net) + ' উদ্বৃত্ত থেকেছে' : 'উদ্বৃত্ত থাকেনি (আয় ≤ খরচ)'}।</p>` + G.list.map(({ g, rem, mo, mo2 }) => `<div class="smg"><b>${esc(g.name)}</b><small>বাকি ${tk(rem)}</small><p>${mo ? `এই হারে চললে প্রায় <b>${toBn(mo)} মাস</b> লাগবে।` : 'এই হারে লক্ষ্যে পৌঁছানো সম্ভব নয়, খরচ কমাতে হবে।'}${G.top && G.cut > 0 ? ` "${esc(G.top[0])}" খাতে ১০% কমালে (মাসে ${tk(G.cut)})${mo2 ? ` ${toBn(mo2)} মাসে` : ' সম্ভব'}।` : ''}</p></div>`).join('');
    const hl = !Hh.ok ? `<div class="smem">📊 <b>পর্যাপ্ত তথ্য নেই</b> — স্কোরের জন্য অন্তত ২টি পূর্ণ মাসের আয়-ব্যয় ও কয়েকটি লেনদেন দরকার (এখন আছে ${toBn(Hh.n)} মাস, ${toBn(Hh.txc)}টি লেনদেন)। আরও কিছু transaction data জমলে এই বিশ্লেষণ আরও নির্ভুল হবে।</div>`
      : `<div class="smhs tc-${Hh.tone}"><div class="smhn"><b>${toBn(Hh.score)}</b><small>/ ${toBn(100)}</small></div><div class="smhl"><strong>${Hh.label}</strong>${confTag(Hh.conf)}</div></div>
      <div class="smhi">${['inc', 'exp', 'cash', 'sav', 'goal', 'debt'].map(k => { const c = Hh.C.find(x => x.k === k), nm = { inc: ['💰', 'আয়'], exp: ['📉', 'ব্যয় নিয়ন্ত্রণ'], cash: ['💵', 'ক্যাশ ফ্লো'], sav: ['🏦', 'সঞ্চয়'], goal: ['🎯', 'লক্ষ্য'], debt: ['💳', 'দেনা-পাওনা'] }[k]; return c ? `<div class="smhc tc-${toneOf(c.sc)}"><span>${c.ic} ${c.name}</span><i><u style="width:${Math.round(c.sc)}%"></u></i></div>` : `<div class="smhc off"><span>${nm[0]} ${nm[1]}</span><em>তথ্য নেই</em></div>`; }).join('')}</div>
      <button class="btn ghost wide smwb" data-act="sm-why">ⓘ কেন এই স্কোর?</button>
      <div class="smwhy" id="sm_why"><p>${Hh.why}</p>${Hh.C.map(c => `<div class="smwr tc-${toneOf(c.sc)}"><b>${c.ic} ${c.name}</b><small>${esc(c.txt)}</small></div>`).join('')}<p class="shint">স্কোর গত ${toBn(Hh.n)} মাসের (${toBn(Hh.txc)}টি লেনদেন) আয়-ব্যয় থেকে হিসাব করা, ৫-এর ধাপে গোল করা। ${Hh.conf === 'high' ? 'যথেষ্ট তথ্য থাকায় নির্ভরযোগ্যতা বেশি।' : 'তথ্য এখনো কম, তাই নির্ভরযোগ্যতা মাঝারি।'} শুধু ব্যক্তিগত হিসাব ধরা হয়েছে, ফান্ড নয়।</p></div>`;
    const br = B.items.length ? B.items.map(x => `<div class="smbr tc-${x.tone}"><span>${x.dot}</span><p>${esc(x.t)}</p></div>`).join('') + `<div class="smtip"><b>💡 পরামর্শ</b><p>${esc(B.tip)}</p></div>` : `<div class="smem">${esc(B.tip)}</div>`;
    return `<h1 class="pg" style="margin-bottom:2px">✨ স্মার্ট সহায়ক</h1><p class="shint" style="margin:0 2px 10px">আপনার ব্যক্তিগত AI Financial Intelligence Center</p>
    <div class="smper" role="group" aria-label="সময়সীমা">${PER.map(([v, l]) => `<button class="${UI.per === v ? 'on' : ''}" data-act="sm-per" data-v="${v}">${l}</button>`).join('')}</div>
<section class="card smi"><h2>🤖 আমার হিসাবকে জিজ্ঞেস করুন</h2><p class="shint">এন্ট্রি দিতে বা প্রশ্ন করতে লিখুন বা বলুন। যেমন: "আজ বাজারে ৮৫০ টাকা খরচ করেছি" · "কাল মাদ্রাসা ফান্ডে ৫০০ টাকা দিয়েছি" · "এই মাসে কত খরচ হয়েছে?"</p><div class="smrow"><input id="sm_txt" type="text" placeholder="এখানে লিখুন বা কীবোর্ডের 🎙 চাপুন" autocomplete="off">${SR ? '<button class="mini" data-act="sm-mic" aria-label="ভয়েস">🎙</button>' : ''}</div><button class="btn pri wide" data-act="sm-go">পাঠান</button><div id="sm_ans"></div><div class="smchips">${HELP.slice(0, 4).map(h => `<button class="smch2" data-act="sm-ex" data-q="${esc(h)}">${esc(h)}</button>`).join('')}</div><p class="shint">এন্ট্রি হলে ফর্মে তথ্য আগে থেকে বসে যাবে — দেখে নিয়ে সংরক্ষণ করবেন। খাত বা ফান্ড নিশ্চিত না হলে আমি নিজে ঠিক করি না, জিজ্ঞেস করি। শুধু নির্দিষ্ট ধরনের প্রশ্ন বুঝতে পারি। ${SR ? '' : 'ভয়েসের জন্য কীবোর্ডের মাইক্রোফোন বোতাম ব্যবহার করুন।'}</p></section>
    ${sec('health', '❤️ আর্থিক স্বাস্থ্য', hl)}
    ${sec('brief', '☀️ আজকের আর্থিক ব্রিফিং', br)}
    ${sec('snap', '💰 আর্থিক স্ন্যাপশট', snapshot(), perText())}
    <div class="smqa" role="group" aria-label="দ্রুত অ্যাকশন"><button data-act="sm-q" data-k="income">＋ আয়</button><button data-act="sm-q" data-k="expense">− ব্যয়</button><button data-act="nt-new" data-t="note">📝 নোট</button><button data-act="pl-gnew">🎯 লক্ষ্য</button><button data-act="sm-q" data-k="lend">💳 পাওনা</button><button data-act="sm-q" data-k="borrow">💰 দেনা</button><button data-act="sm-q" data-k="fund">🕌 ফান্ড</button></div>
    ${sec('fc', '🔮 পূর্বাভাস', fc, '৭ / ৩০ / ৯০ দিন · আনুমানিক')}
    ${sec('spend', '🧠 ব্যয়ের বুদ্ধিমান বিশ্লেষণ', sp, perText())}
    ${sec('warn', '🚨 আর্থিক সতর্কতা', an)}
    ${sec('goal', '🎯 লক্ষ্য ও সঞ্চয়', goalsHtml())}
    ${sec('debt', '💳 দেনা-পাওনা', debtHtml(F))}
    ${sec('fund', '🕌 ফান্ড বিশ্লেষণ', fundHtml(), 'ব্যক্তিগত হিসাব থেকে আলাদা')}
    ${sec('ins', '🧠 AI Insights', insightsHtml(F, Hh, A), 'এই মাসে যা লক্ষ্য করা গেছে')}
    ${sec('wif', '🧪 যদি এমন করি?', simHtml(F))}
    ${sec('recs', '💡 আপনার জন্য পরামর্শ', recsHtml(F, A, Hh))}
    <div class="smft"><span>শেষ বিশ্লেষণ: ${stamp(M.t)}</span><button class="btn ghost" data-act="sm-ref">↻ হালনাগাদ</button></div>
    <p class="shint" style="text-align:center">সব হিসাব আপনার ফোনের ভেতরেই হয়; কিছু বাইরে যায় না। এটি নিয়ম ও গণিত-ভিত্তিক সহায়ক, সত্যিকারের এআই মডেল নয়; পূর্বাভাস শুধু অনুমান।</p>`;
  }
  function onInput(id, v) { if (id !== 'smw_amt') return false; WI.amt = n2(v); const o = document.getElementById('sm_simout'); if (o) o.innerHTML = simOut(analysis().F); return true; }
  function onAct(a, d, el, e) {
    if (a === 'sm-tg') { const k = d.s; UI.open[k] = !isOpen(k); saveUI(); const sc = el.closest('.smsec'); if (sc) sc.classList.toggle('open', isOpen(k)); el.setAttribute('aria-expanded', String(isOpen(k))); return; }
    if (a === 'sm-per') { UI.per = d.v; saveUI(); return paint(); }
    if (a === 'sm-ref') { memoDrop('sm|'); paint(); return toast('বিশ্লেষণ হালনাগাদ হয়েছে'); }
    if (a === 'sm-why') { const w = document.getElementById(d.t || 'sm_why'); if (w) w.classList.toggle('open'); return; }
    if (a === 'sm-wi') { WI.mode = d.v; el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); const o = document.getElementById('sm_simout'); if (o) o.innerHTML = simOut(analysis().F); return; }
    if (a === 'sm-fh') { UI.fh = d.v; saveUI(); return paint(); }
    if (a === 'sm-pt') { if (!CH) return; const r = el.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width * CH.W; let i = Math.round((fx - CH.P) / (CH.W - 2 * CH.P) * CH.tot) - CH.A; i = Math.max(-CH.A, Math.min(CH.h, i)); const p = CH.pts.find(x => x.i === i); if (!p) return;
      const mk = document.getElementById('sm_mk'), mc = document.getElementById('sm_mc'), tp = document.getElementById('sm_tip'); if (mk) { mk.setAttribute('x1', CH.X(i)); mk.setAttribute('x2', CH.X(i)); mk.setAttribute('opacity', '.5'); } if (mc) { mc.setAttribute('cx', CH.X(i)); mc.setAttribute('cy', CH.Y(p.bal)); mc.setAttribute('opacity', '1'); }
      if (tp) tp.innerHTML = `<b>${dstr(p.date)}</b> · ${p.st === 'a' ? 'বাস্তব হিসাব' : '<span class="tc-ai" style="color:var(--tc)">পূর্বাভাস (আনুমানিক)</span>'}<br>ব্যালেন্স <b>${money(p.bal)}</b>${p.st === 'f' ? ` <small>(সম্ভাব্য ${money(Math.min(p.lo, p.hi))} – ${money(Math.max(p.lo, p.hi))})</small>` : ''}<br>আয় ${tk(Math.round(p.inc))} · ব্যয় ${tk(Math.round(p.exp))}${p.st === 'f' ? ' <small>(আনুমানিক)</small>' : ''}`; return; }
    if (a === 'sm-go') { const i = document.getElementById('sm_txt'); return makeEntry(i ? i.value : ''); }
    if (a === 'sm-ex') { const i = document.getElementById('sm_txt'); if (i) i.value = d.q || ''; return makeEntry(d.q || ''); }
    if (a === 'sm-q') return quickAct(d.k);
    if (a === 'sm-mic') { if (!SR) return toast('এই ফোনে ভয়েস চালু নেই — কীবোর্ডের 🎙 ব্যবহার করুন'); try { const r = new SR(); r.lang = 'bn-BD'; r.interimResults = false; r.onresult = e => { const i = document.getElementById('sm_txt'); if (i) i.value = e.results[0][0].transcript; }; r.onerror = () => toast('ভয়েস শোনা যায়নি'); r.start(); toast('বলুন…'); } catch (e) { toast('ভয়েস চালু করা যায়নি'); } return; }
  }
  // ---------- হোমের স্মার্ট কার্ডের জন্য ----------
  function homeItems() {
    const F = forecast(), A = anomalies(), G = goalPlan(), warn = [], mid = [], tail = [], d = { k: 'smart' };
    if (F) {
      if (F.min < 0) warn.push({ ic: '🔮', tone: 'warn', title: 'ব্যালেন্স ঘাটতির ঝুঁকি', big: '−' + tk(Math.abs(Math.round(F.min))), cs: `এ হারে চললে প্রায় ${toBn(F.minI)} দিন পরে ব্যালেন্স ঋণাত্মক হতে পারে`, d });
      else if (F.negI >= 0) warn.push({ ic: '🔮', tone: 'warn', title: 'খারাপ পরিস্থিতিতে ঘাটতি হতে পারে', big: tk(Math.round(F.end)), cs: `আয় কমলে/খরচ বাড়লে প্রায় ${toBn(F.negI)} দিনে ব্যালেন্স শূন্যের নিচে নামতে পারে`, d });
      else mid.push({ ic: '🔮', tone: 'info', title: '৩০ দিন পরের আনুমানিক ব্যালেন্স', big: tk(Math.round(F.end)), cs: `এখন হাতে ${tk(Math.round(F.now))} · সর্বনিম্ন প্রায় ${tk(Math.round(F.min))}`, d });
    }
    A.slice(0, 2).forEach(a => warn.push({ ic: a.ic, tone: 'warn', title: a.t, big: '', cs: a.s, d }));
    if (!G.none && G.list && G.list[0] && G.list[0].mo) tail.push({ ic: '🎯', tone: 'good', title: `"${G.list[0].g.name}" লক্ষ্য`, big: `~${toBn(G.list[0].mo)} মাস`, cs: `বাকি ${tk(Math.round(G.list[0].rem))} · মাসে গড় উদ্বৃত্ত ${tk(G.net)}`, d });
    return { warn, mid, tail };
  }
  return { view, onAct, onInput, ask, isQ, parseEntry, forecast, anomalies, goalPlan, homeItems };
}
