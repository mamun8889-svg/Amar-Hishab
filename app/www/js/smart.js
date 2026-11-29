// স্মার্ট সহায়ক: ৩০ দিনের পূর্বাভাস, অস্বাভাবিক খরচ, লক্ষ্য-পরিকল্পনা, লেখা/ভয়েস থেকে এন্ট্রি।
// সবই ফোনের ভেতরে নিয়ম ও হিসাব দিয়ে চলে — কোনো তথ্য বাইরে যায় না, এটি সত্যিকারের AI মডেল নয়।
export function install(c) {
  const { DB, esc, tk, toBn, todayStr, shiftMonth, monthLabel, sums, monthTx, totalBal, pl, catList, txForm, toast } = c;
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  const hist = () => { const cur = todayStr().slice(0, 7), r = []; for (let i = 1; i <= 3; i++) { const m = shiftMonth(cur, -i); if (monthTx(m).some(t => t.type === 'income' || t.type === 'expense')) r.push(m); } return r; };
  const dIn = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  // ---------- ৩০ দিনের পূর্বাভাস ----------
  function forecast() {
    const H = hist(); if (!H.length) return null; const n = H.length, cur = todayStr().slice(0, 7), td = todayStr();
    const inc = Array(32).fill(0), out = Array(32).fill(0); let aI = 0, aE = 0;
    H.forEach(m => { const s = sums(m); aI += s.income / n; aE += s.expense / n; monthTx(m).forEach(t => { const d = +t.date.slice(8); if (t.type === 'income') inc[d] += (+t.amt || 0) / n; else if (t.type === 'loan' || t.type === 'saving') out[d] += (+t.amt || 0) / n; }); });
    const tpl = new Map(); DB.tx.forEach(x => { if (x.type === 'expense' && x.recur === 'month' && x.date && !x.dateUnknown) { const k = (x.item || x.cat || '') + '|' + (+x.amt), p = tpl.get(k); if (!p || x.date > p.date) tpl.set(k, x); } });
    const rec = Array(32).fill(0); let fx = 0; tpl.forEach(x => { rec[Math.min(31, +x.date.slice(8))] += +x.amt || 0; fx += +x.amt || 0; });
    const varD = Math.max(0, aE - fx) / 30, got = monthTx(cur).filter(t => t.type === 'income').reduce((a, t) => a + (+t.amt || 0), 0), f0 = aI > 0 ? Math.min(1, Math.max(0, (aI - got) / aI)) : 1;
    const run = (im, em) => { let b = totalBal(); const pts = [b]; for (let i = 1; i <= 30; i++) { const d = dIn(td, i), dom = +d.slice(8), f = d.slice(0, 7) === cur ? f0 : 1; b += inc[dom] * im * f - out[dom] - rec[dom] - varD * em; pts.push(b); } return pts; };
    const mid = run(1, 1), low = run(.85, 1.2), high = run(1.05, .9);
    let minI = 0; mid.forEach((v, i) => { if (v < mid[minI]) minI = i; }); let negI = low.findIndex(v => v < 0);
    return { H, mid, low, high, now: mid[0], end: mid[30], minI, min: mid[minI], negI, aI, aE, td };
  }
  function chart(F) {
    const W = 340, Hh = 130, P = 6, all = [...F.low, ...F.high, 0], mx = Math.max(...all), mn = Math.min(...all), sp = mx - mn || 1, X = i => P + i * (W - 2 * P) / 30, Y = v => P + (mx - v) * (Hh - 2 * P) / sp;
    const line = a => a.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' '), band = F.high.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ') + F.low.map((v, i) => 'L' + X(30 - i).toFixed(1) + ' ' + Y(F.low[30 - i]).toFixed(1)).join(' ') + 'Z';
    return `<svg viewBox="0 0 ${W} ${Hh}" class="smch" role="img" aria-label="৩০ দিনের ব্যালেন্স পূর্বাভাস"><path d="${band}" fill="var(--acc)" opacity=".16"/><line x1="${P}" x2="${W - P}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--exp)" stroke-dasharray="4 3" opacity=".7"/><path d="${line(F.mid)}" fill="none" stroke="var(--acc)" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  }
  // ---------- অস্বাভাবিক খরচ ----------
  function anomalies() {
    const H = hist(), td = todayStr(), cur = td.slice(0, 7), res = [], dim = new Date(+cur.slice(0, 4), +cur.slice(5, 7), 0).getDate(), frac = Math.max(+td.slice(8) / dim, .15);
    if (H.length >= 2) {
      const cats = {}; H.forEach(m => monthTx(m).forEach(t => { if (t.type === 'expense') (cats[t.cat || 'অন্যান্য'] ||= {})[m] = ((cats[t.cat || 'অন্যান্য'] || {})[m] || 0) + (+t.amt || 0); }));
      const now = {}; monthTx(cur).forEach(t => { if (t.type === 'expense') now[t.cat || 'অন্যান্য'] = (now[t.cat || 'অন্যান্য'] || 0) + (+t.amt || 0); });
      Object.entries(now).forEach(([cat, v]) => { const a = mean(H.map(m => (cats[cat] || {})[m] || 0)); if (a > 0 && v > a * 1.5 && v - a >= 500) res.push({ sev: v > a * 2 ? 2 : 1, ic: '📈', t: `${cat}: এ মাসে ইতিমধ্যে ${tk(v)}`, s: `আগের ${toBn(H.length)} মাসের গড় ${tk(Math.round(a))} — প্রায় ${toBn((v / a).toFixed(1))} গুণ` }); });
      const tot = mean(H.map(m => sums(m).expense)), sofar = sums(cur).expense; if (tot > 0 && sofar / frac > tot * 1.3 && sofar > tot * .5) res.push({ sev: 1, ic: '⚡', t: 'মাসের গতি বেশি', s: `এ গতিতে মাস শেষে প্রায় ${tk(Math.round(sofar / frac))} খরচ হবে (গড় ${tk(Math.round(tot))})` });
    }
    const since = dIn(td, -30), byCat = {}; DB.tx.forEach(t => { if (t.type === 'expense' && t.date && t.date < since) (byCat[t.cat || 'অন্যান্য'] ||= []).push(+t.amt || 0); });
    DB.tx.filter(t => t.type === 'expense' && t.date >= since && !t.dateUnknown).forEach(t => { const a = byCat[t.cat || 'অন্যান্য'] || []; if (a.length >= 4) { const m = med(a); if (m > 0 && +t.amt >= m * 4 && +t.amt >= 1000) res.push({ sev: 1, ic: '🔎', t: `অস্বাভাবিক বড় এন্ট্রি: ${tk(t.amt)}`, s: `${t.item || t.cat || 'ব্যয়'} · ${toBn(t.date.slice(8) + '/' + t.date.slice(5, 7))} — এই খাতের সাধারণ খরচ ${tk(Math.round(m))}` }); } });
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
    let s = nd(raw.trim()); if (!s) return null; let amt = 0;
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
    return { type, amt, date, cat, item, note: raw.trim() };
  }
  const makeEntry = text => { const p = parseEntry(text); if (!p) return toast('টাকার অঙ্ক পাওয়া যায়নি — যেমন: "আজ বাজারে ৮৫০ টাকা খরচ করেছি"'); txForm(null, p.type, p); };
  // ---------- পাতা ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function view() {
    const F = forecast(), A = anomalies(), G = goalPlan(), sig = [];
    let fc;
    if (!F) fc = `<div class="smem">পূর্বাভাসের জন্য অন্তত একটি পূর্ণ মাসের আয়-ব্যয়ের তথ্য দরকার। কিছুদিন লেনদেন যোগ করতে থাকুন।</div>`;
    else { const bad = F.negI >= 0, tone = F.min < 0 ? 'bad' : bad ? 'warn' : 'ok'; sig.push(F.min < 0 ? `🔮 এই হারে চললে ${toBn(F.minI)} দিনের মধ্যে ব্যালেন্স ঋণাত্মক হতে পারে` : bad ? '🔮 খারাপ পরিস্থিতিতে ব্যালেন্স শূন্যের নিচে নামতে পারে — সতর্ক থাকুন' : `🔮 ৩০ দিন পর আনুমানিক ব্যালেন্স ${tk(Math.round(F.end))}`);
      fc = `<div class="smk ${tone}"><div><small>এখন হাতে</small><b>${tk(Math.round(F.now))}</b></div><div><small>৩০ দিন পর (আনুমানিক)</small><b>${F.end < 0 ? '−' : ''}${tk(Math.abs(Math.round(F.end)))}</b></div></div>${chart(F)}<div class="smleg"><span><i class="l1"></i>সম্ভাব্য</span><span><i class="l2"></i>ভালো–খারাপ পরিসীমা</span></div>
      <p class="shint">${F.min < 0 ? `⚠️ সম্ভাব্য সবচেয়ে কম ব্যালেন্স ${tk(Math.round(F.min))} (প্রায় ${toBn(F.minI)} দিন পরে)।` : `সম্ভাব্য সর্বনিম্ন ব্যালেন্স ${tk(Math.round(F.min))}।`}${F.negI >= 0 && F.min >= 0 ? ` খারাপ পরিস্থিতিতে (আয় ১৫% কম, খরচ ২০% বেশি) ${toBn(F.negI)} দিনের দিকে ঘাটতি হতে পারে।` : ''} গত ${toBn(F.H.length)} মাসের গড় আয় ${tk(Math.round(F.aI))}, গড় খরচ ${tk(Math.round(F.aE))}, নিয়মিত খরচ ও ঋণ/সঞ্চয় ধরে হিসাব। এটি অনুমান — নিশ্চিত নয়।</p>`; }
    const an = A.length ? A.map(a => `<div class="sma s${a.sev}"><span>${a.ic}</span><div><b>${esc(a.t)}</b><small>${esc(a.s)}</small></div></div>`).join('') : `<div class="smem">${hist().length < 2 ? 'তুলনার জন্য অন্তত ২ মাসের তথ্য দরকার।' : '✅ এখন পর্যন্ত অস্বাভাবিক কিছু পাওয়া যায়নি।'}</div>`;
    if (A.length) sig.push('🚨 ' + A[0].t);
    let gl; if (G.none) gl = `<div class="smem">কোনো সঞ্চয়ের লক্ষ্য নেই। "বাজেট ও লক্ষ্য" থেকে একটি লক্ষ্য ঠিক করুন।</div>`;
    else gl = `<p class="shint">গত ${toBn(G.n)} মাসে গড়ে মাসে ${G.net > 0 ? tk(G.net) + ' উদ্বৃত্ত থেকেছে' : 'উদ্বৃত্ত থাকেনি (আয় ≤ খরচ)'}।</p>` + G.list.map(({ g, rem, mo, mo2 }) => `<div class="smg"><b>${esc(g.name)}</b><small>বাকি ${tk(rem)}</small><p>${mo ? `এই হারে চললে প্রায় <b>${toBn(mo)} মাস</b> লাগবে।` : 'এই হারে লক্ষ্যে পৌঁছানো সম্ভব নয়, খরচ কমাতে হবে।'}${G.top && G.cut > 0 ? ` "${esc(G.top[0])}" খাতে ১০% কমালে (মাসে ${tk(G.cut)})${mo2 ? ` ${toBn(mo2)} মাসে` : ' সম্ভব'}।` : ''}</p></div>`).join('');
    if (!G.none && G.list[0] && G.list[0].mo) sig.push(`🎯 "${G.list[0].g.name}" লক্ষ্যে পৌঁছাতে ~${toBn(G.list[0].mo)} মাস`);
    return `<h1 class="pg">✨ স্মার্ট সহায়ক</h1>
    <section class="card smi"><h2>🗣️ লিখে এন্ট্রি</h2><p class="shint">যেমন: "আজ বাজারে ৮৫০ টাকা খরচ করেছি" · "গতকাল ৫ হাজার টাকা বেতন পেলাম"</p><div class="smrow"><input id="sm_txt" type="text" placeholder="এখানে লিখুন বা কীবোর্ডের 🎙 চাপুন" autocomplete="off">${SR ? '<button class="mini" data-act="sm-mic" aria-label="ভয়েস">🎙</button>' : ''}</div><button class="btn pri wide" data-act="sm-go">এন্ট্রির ফর্ম খুলুন</button><p class="shint">ফর্মে তথ্য আগে থেকে বসে যাবে — আপনি দেখে নিয়ে সংরক্ষণ করবেন। ${SR ? '' : 'ভয়েসের জন্য ফোনের কীবোর্ডের মাইক্রোফোন বোতাম ব্যবহার করুন।'}</p></section>
    ${sig.length ? `<section class="card smsum"><h2>🧠 এক নজরে</h2>${sig.map(x => `<p>${esc(x)}</p>`).join('')}</section>` : ''}
    <section class="card"><h2>🔮 ৩০ দিনের পূর্বাভাস</h2>${fc}</section>
    <section class="card"><h2>🚨 অস্বাভাবিক খরচ</h2>${an}</section>
    <section class="card"><h2>🎯 লক্ষ্য-পরিকল্পনা</h2>${gl}</section>
    <p class="shint" style="text-align:center">সব হিসাব আপনার ফোনের ভেতরেই হয়; কিছু বাইরে যায় না। এটি নিয়ম ও গণিত-ভিত্তিক সহায়ক, সত্যিকারের এআই নয়।</p>`;
  }
  function onAct(a) {
    if (a === 'sm-go') { const i = document.getElementById('sm_txt'); return makeEntry(i ? i.value : ''); }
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
  return { view, onAct, parseEntry, forecast, anomalies, goalPlan, homeItems };
}
