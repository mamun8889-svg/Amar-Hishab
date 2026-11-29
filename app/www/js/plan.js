// বাজেট, সঞ্চয়ের লক্ষ্য ও নিয়মিত লেনদেনের মনে করানো — ব্যক্তিগত হিসাবের নিজস্ব ডেটা (users/{uid}/plan)
export function install(c) {
  const { D, S, DB, esc, toBn, tk, num, formSheet, confirmSheet, menuSheet, toast, newId, go, monthLabel, todayStr, catList, txForm } = c;
  const path = () => `users/${S.target}/plan`;
  const bud = () => DB.plan.find(x => x.id === 'budget') || null;
  const goals = () => DB.plan.filter(x => x.kind === 'goal').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const expCats = () => { try { return catList().filter(x => x.type === 'expense').map(x => x.name); } catch (e) { return []; } };
  function spent(m) { const g = {}; let t = 0; DB.tx.forEach(x => { if (x.type === 'expense' && !x.dateUnknown && x.date && x.date.slice(0, 7) === m) { const a = +x.amt || 0; t += a; const k = x.cat || 'অন্যান্য'; g[k] = (g[k] || 0) + a; } }); return { t, g }; }
  const pct = (v, m) => m > 0 ? Math.round(v / m * 100) : 0;
  const bar = (v, max) => { const p = max > 0 ? v / max : 0; return `<div class="plb ${p >= 1 ? 'over' : p >= .8 ? 'warn' : 'ok'}" role="progressbar" aria-valuenow="${pct(v, max)}"><i style="width:${Math.min(100, p * 100)}%"></i></div>`; };
  const insightData = () => { const b = bud(); return { budget: b && (b.total > 0 || Object.values(b.cats || {}).some(v => v > 0)) ? { total: +b.total || 0, cats: b.cats || {} } : null, goals: goals().map(g => ({ name: g.name, target: +g.target || 0, saved: +g.saved || 0 })) }; };

  // ---------- বাজেট ----------
  function editBudget() {
    const b = bud() || {}, cats = expCats(), v = { total: b.total ? String(b.total) : '' }; cats.forEach((n, i) => { v['c' + i] = (b.cats || {})[n] ? String((b.cats || {})[n]) : ''; });
    formSheet({ title: '🎯 মাসিক বাজেট', values: v, saveLabel: 'সংরক্ষণ করুন', zeroOk: true,
      fields: () => [{ k: 'total', label: 'মোট মাসিক বাজেট (টাকা) — ফাঁকা রাখলে নেই', type: 'money', ph: '০' }, ...cats.map((n, i) => ({ k: 'c' + i, label: n + ' খাতের বাজেট', type: 'money', ph: 'নেই' }))],
      onSave: async o => { const cs = {}; cats.forEach((n, i) => { const a = num(o['c' + i]); if (a > 0) cs[n] = a; }); const t = num(o.total); await D.set(path(), 'budget', { kind: 'budget', total: t > 0 ? t : 0, cats: cs, updatedAt: Date.now() }); toast('বাজেট সংরক্ষিত হয়েছে'); } });
  }
  function budgetSec() {
    const b = bud(), m = S.month, sp = spent(m), has = b && (b.total > 0 || Object.values(b.cats || {}).some(x => x > 0));
    if (!has) return `<section class="sec plsec"><div class="h-row"><h2>🎯 মাসিক বাজেট</h2></div><div class="ntc ntempty"><b>এখনো বাজেট ঠিক করা হয়নি</b><small>মোট বা খাতভিত্তিক সীমা দিলে সীমার কাছাকাছি গেলে স্মার্ট কার্ডে জানানো হবে</small><div class="ntq"><button data-act="pl-bud">🎯 বাজেট ঠিক করুন</button></div></div></section>`;
    const rows = Object.entries(b.cats || {}).filter(([, l]) => l > 0).map(([k, l]) => { const s = sp.g[k] || 0; return `<div class="plr"><div><b>${esc(k)}</b><span>${tk(s)} / ${tk(l)} · ${toBn(pct(s, l))}%</span></div>${bar(s, l)}</div>`; }).join('');
    const tot = b.total > 0 ? `<div class="plr big"><div><b>মোট ব্যয় (${esc(monthLabel(m))})</b><span>${tk(sp.t)} / ${tk(b.total)} · ${toBn(pct(sp.t, b.total))}%</span></div>${bar(sp.t, b.total)}<small>${sp.t > b.total ? `বাজেট ${tk(sp.t - b.total)} ছাড়িয়েছে` : `বাকি ${tk(b.total - sp.t)}`}</small></div>` : '';
    return `<section class="sec plsec"><div class="h-row"><h2>🎯 মাসিক বাজেট</h2><button class="lnk" data-act="pl-bud">সম্পাদনা</button></div>${tot}${rows}<p class="hint">ব্যয় = সব ব্যয়ের লেনদেন (ইনসাইট থেকে বাদ দেওয়াগুলোও ধরা হয়)।</p></section>`;
  }
  // ---------- সঞ্চয়ের লক্ষ্য ----------
  function editGoal(g) {
    formSheet({ title: g ? '✎ লক্ষ্য সম্পাদনা' : '🏁 নতুন সঞ্চয়ের লক্ষ্য', values: { name: g?.name || '', target: g ? String(g.target) : '', due: g && g.due ? 'keep' : '' }, saveLabel: g ? 'সংরক্ষণ করুন' : 'তৈরি করুন',
      fields: () => [{ k: 'name', label: 'লক্ষ্যের নাম (যেমন: হজ্জ, ঘর মেরামত)', req: true }, { k: 'target', label: 'লক্ষ্যমাত্রা (টাকা)', type: 'money', req: true, ph: '০' }, { k: 'due', label: 'লক্ষ্যের তারিখ (ঐচ্ছিক)', type: 'select', options: [...(g && g.due ? [{ v: 'keep', l: 'বর্তমান: ' + toBn(g.due) }] : []), { v: '', l: 'নেই' }, { v: '3', l: '৩ মাস পর' }, { v: '6', l: '৬ মাস পর' }, { v: '12', l: '১ বছর পর' }, { v: '24', l: '২ বছর পর' }, { v: '36', l: '৩ বছর পর' }] }],
      onSave: async o => { const t = num(o.target), n = (o.name || '').trim(); if (!n) throw new Error('নাম দিন'); if (!(t > 0)) throw new Error('লক্ষ্যমাত্রা দিন');
        const dd = (() => { if (o.due === 'keep') return g.due; if (!o.due) return ''; const x = new Date(); x.setMonth(x.getMonth() + (+o.due || 0)); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); })();
        if (g) await D.update(path(), g.id, { name: n, target: t, due: dd }); else { const id = 'g_' + newId(); await D.set(path(), id, { kind: 'goal', name: n, target: t, saved: 0, hist: [], createdAt: Date.now(), due: dd }); } toast('সংরক্ষিত হয়েছে'); } });
  }
  function deposit(g) {
    formSheet({ title: `${g.name} — জমা/উত্তোলন`, values: { mode: 'in', amt: '' }, saveLabel: 'সংরক্ষণ করুন',
      fields: () => [{ k: 'mode', type: 'seg', options: [{ v: 'in', l: '➕ জমা' }, { v: 'out', l: '➖ তুললাম' }] }, { k: 'amt', label: 'পরিমাণ (টাকা)', type: 'money', big: true, req: true, ph: '০' }],
      onSave: async o => { const a = num(o.amt); if (!(a > 0)) throw new Error('পরিমাণ দিন'); const d = o.mode === 'out' ? -a : a; if ((+g.saved || 0) + d < 0) throw new Error('জমার চেয়ে বেশি তোলা যাবে না');
        await D.update(path(), g.id, { saved: (+g.saved || 0) + d, hist: [...(g.hist || []), { d: todayStr(), a: d }].slice(-200) }); toast(d > 0 ? 'জমা হয়েছে' : 'উত্তোলন সংরক্ষিত'); } });
  }
  function eta(g) {
    const dep = (g.hist || []).filter(h => h.a > 0); if (dep.length < 2) return ''; const rem = g.target - g.saved; if (rem <= 0) return '';
    const first = dep[0].d.slice(0, 7), now = todayStr().slice(0, 7), mo = Math.max(1, (+now.slice(0, 4) - +first.slice(0, 4)) * 12 + (+now.slice(5) - +first.slice(5)) + 1); const avg = dep.reduce((a, h) => a + h.a, 0) / mo;
    return avg > 0 ? `এখনকার গতিতে (গড় ${tk(Math.round(avg))}/মাস) আনুমানিক ${toBn(Math.ceil(rem / avg))} মাসে পূর্ণ হতে পারে` : '';
  }
  function goalCard(g) {
    const t = +g.target || 0, s = +g.saved || 0, done = s >= t;
    return `<div class="plg${done ? ' done' : ''}"><div class="plgh"><b>${done ? '🏆' : '🏁'} ${esc(g.name)}</b><button class="ntx" data-act="pl-gmenu" data-id="${esc(g.id)}" aria-label="মেনু">⋮</button></div><div class="plgv"><strong>${tk(s)}</strong><span>/ ${tk(t)} · ${toBn(Math.min(100, pct(s, t)))}%</span></div>${bar(s, t)}<small>${done ? 'লক্ষ্য পূরণ হয়েছে 🎉' : `আর ${tk(t - s)} বাকি`}${eta(g) ? ' · ' + esc(eta(g)) : ''}</small>${done ? '' : `<button class="btn pri plb2" data-act="pl-dep" data-id="${esc(g.id)}">➕ জমা করুন</button>`}</div>`;
  }
  function goalSec() {
    const l = goals();
    return `<section class="sec plsec"><div class="h-row"><h2>🏁 সঞ্চয়ের লক্ষ্য</h2><button class="lnk" data-act="pl-gnew">+ নতুন লক্ষ্য</button></div>${l.length ? l.map(goalCard).join('') : `<div class="ntc ntempty"><b>কোনো লক্ষ্য নেই</b><small>যেমন হজ্জ বা ঘর মেরামতের জন্য জমানো</small><div class="ntq"><button data-act="pl-gnew">🏁 লক্ষ্য ঠিক করুন</button></div></div>`}<p class="hint">এই জমা আলাদা হিসাব — আপনার অ্যাকাউন্টের ব্যালেন্স বা লেনদেনে কিছু বদলায় না।</p></section>`;
  }
  // ---------- নিয়মিত লেনদেন ----------
  const skipKey = (k, m) => k + '|' + m;
  const skips = () => { try { return JSON.parse(localStorage.getItem('ah_rc_skip') || '{}'); } catch (e) { return {}; } };
  function dueList() {
    const today = todayStr(), m = today.slice(0, 7), dim = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), sk = skips(), tpl = new Map();
    DB.tx.forEach(x => { if (x.type === 'expense' && x.recur === 'month' && x.date && !x.dateUnknown) { const k = (x.item || x.cat || '') + '|' + (+x.amt); const cur = tpl.get(k); if (!cur || x.date > cur.date) tpl.set(k, x); } });
    return [...tpl.entries()].filter(([k, x]) => x.date.slice(0, 7) < m && +today.slice(8) >= Math.min(+x.date.slice(8), dim) && !sk[skipKey(k, m)] && !DB.tx.some(y => y.type === 'expense' && y.date && y.date.slice(0, 7) === m && (y.item || y.cat) === (x.item || x.cat) && +y.amt === +x.amt)).map(([k, x]) => ({ k, x })).slice(0, 2);
  }
  function homeDue() {
    const l = dueList(); if (!l.length) return '';
    return `<section class="sec rcsec"><div class="h-row"><h2>🔁 নিয়মিত লেনদেন</h2></div>${l.map(({ k, x }) => `<div class="rcr"><div><b>${esc(x.item || x.cat)}</b><span>${tk(+x.amt)} · প্রতি মাসের ${toBn(+x.date.slice(8))} তারিখ — এ মাসে এখনো যোগ হয়নি</span></div><button class="btn pri" data-act="rc-add" data-k="${esc(encodeURIComponent(k))}">যোগ করুন</button><button class="btn ghost" data-act="rc-skip" data-k="${esc(encodeURIComponent(k))}">এখন নয়</button></div>`).join('')}</section>`;
  }
  const viewPlan = () => `${budgetSec()}${goalSec()}`;
  async function onAct(a, d) {
    if (a === 'pl-bud') return editBudget();
    if (a === 'pl-gnew') return editGoal();
    const g = DB.plan.find(x => x.id === d.id);
    if (a === 'pl-dep') return g && deposit(g);
    if (a === 'pl-gmenu' && g) return menuSheet(g.name, [{ l: '➕ জমা/উত্তোলন', f: () => deposit(g) }, { l: '✎ নাম ও লক্ষ্যমাত্রা', f: () => editGoal(g) }, { l: '🗑 লক্ষ্য মুছুন', danger: true, f: async () => { if (await confirmSheet(`“${g.name}” লক্ষ্যটি মুছে ফেলবেন?`, 'মুছুন', true)) { await D.del(path(), g.id); toast('মুছে ফেলা হয়েছে'); } } }]);
    if (a === 'rc-add' || a === 'rc-skip') {
      const k = decodeURIComponent(d.k), it = dueList().find(z => z.k === k); if (!it) return;
      if (a === 'rc-skip') { const s = skips(); s[skipKey(k, todayStr().slice(0, 7))] = 1; try { localStorage.setItem('ah_rc_skip', JSON.stringify(s)); } catch (e) {} return c.paint(); }
      const x = it.x; return txForm(null, 'expense', { type: 'expense', item: x.item || '', cat: x.cat || '', amt: String(x.amt), note: x.note || '', acc: x.acc, recur: x.recur, noIns: x.noIns });
    }
  }
  return { viewPlan, homeDue, onAct, insightData, bud, goals };
}
