// ব্যক্তিগত কুইক নোট ও স্মার্ট লিস্ট — নোট/বাজার/ওষুধ/কাজ; হিসাবের ডেটা থেকে সম্পূর্ণ আলাদা (users/<uid>/notes)
export const NT = { note: { e: '📝', l: 'সাধারণ নোট' }, shop: { e: '🛒', l: 'বাজার' }, med: { e: '💊', l: 'ওষুধ' }, todo: { e: '✅', l: 'কাজ' } };
const DEFT = { note: 'নতুন নোট', shop: 'আজকের বাজার', med: 'ওষুধের তালিকা', todo: 'আজকের কাজ' };
const EMO = ['📝', '🛒', '💊', '✅', '🏠', '📚', '🚗', '💡', '🕌', '🎁', '💰', '📌'];
export function install(c) {
  const { D, S, DB, esc, toBn, formSheet, confirmSheet, menuSheet, toast, newId, go, paint, SWATCH, txForm, todayStr, MONTHS, txPath, catOpts, defAcc, tk } = c;
  const path = () => `users/${S.target}/notes`;
  const isList = n => n.type !== 'note';
  const items = n => Array.isArray(n.items) ? n.items : [];
  const actv = n => items(n).filter(i => !i.done), done = n => items(n).filter(i => i.done);
  const byId = id => DB.notes.find(n => n.id === id);
  const save = (n, patch) => D.update(path(), n.id, { ...patch, updatedAt: Date.now() });
  const tm = n => NT[n.type] || NT.note;
  const ic = n => n.ic || tm(n).e;
  const accent = n => n.color || 'var(--acc)';
  const prog = n => { const t = items(n).length; return t ? `${toBn(done(n).length)}/${toBn(t)}` : ''; };
  const newItems = txt => String(txt || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(t => ({ id: newId(), t, done: false }));

  // ---------- রিমাইন্ডার ----------
  const pad2 = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const REP = { once: 'একবার', day: 'প্রতিদিন', week: 'প্রতি সপ্তাহে', month: 'প্রতি মাসে' };
  const REPN = { once: 0, day: 1, week: 7, month: 30 };
  const remOn = n => !!(n && n.rem && n.rem.d && n.rem.t);
  const startMs = r => new Date(`${r.d}T${r.t}`).getTime();
  const occ = (r, i) => { const b = new Date(startMs(r)); if (r.rep === 'day') b.setDate(b.getDate() + i); else if (r.rep === 'week') b.setDate(b.getDate() + 7 * i); else if (r.rep === 'month') b.setMonth(b.getMonth() + i); return b.getTime(); };
  function dueInfo(r, now = Date.now()) {
    if (!r || !r.d || !r.t) return {}; const s = startMs(r); if (isNaN(s)) return {};
    if (!r.rep || r.rep === 'once') return s <= now ? { last: s } : { next: s };
    let i = 0;
    if (s <= now) { if (r.rep === 'day') i = Math.floor((now - s) / 864e5); else if (r.rep === 'week') i = Math.floor((now - s) / 6048e5); else { const a = new Date(s), b = new Date(now); i = Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - 1); }
      while (occ(r, i + 1) <= now) i++; while (i > 0 && occ(r, i) > now) i--; }
    const cur = occ(r, i); return cur <= now ? { last: cur, next: occ(r, i + 1) } : { next: cur };
  }
  const isDue = n => { if (!remOn(n)) return false; const x = dueInfo(n.rem); return !!x.last && x.last > (n.rem.ack || 0); };
  function whenTxt(ms) {
    const d = new Date(ms), t = new Date(); const tm = new Date(); tm.setDate(tm.getDate() + 1); const h = d.getHours();
    const day = ymd(d) === ymd(t) ? 'আজ' : ymd(d) === ymd(tm) ? 'আগামীকাল' : toBn(d.getDate()) + ' ' + MONTHS[d.getMonth()];
    return `${day} • ${toBn(pad2(h % 12 || 12))}:${toBn(pad2(d.getMinutes()))} ${h < 12 ? 'AM' : 'PM'}`;
  }
  function remLine(n) {
    if (!remOn(n)) return null; const x = dueInfo(n.rem), rp = n.rem.rep && n.rem.rep !== 'once' ? ' · ' + REP[n.rem.rep] : '';
    if (isDue(n)) return { now: true, txt: 'এখন করার সময়' };
    if (x.next) return { txt: whenTxt(x.next) + rp };
    return { past: true, txt: 'সময় পার হয়েছে' };
  }
  const bridge = () => { try { const A = window.Android; return A && typeof A.remind === 'function' ? A : null; } catch (e) { return null; } };
  const sched = new Map();
  // ---------- অ্যালার্মের রিংটোন (প্রতিটি নোটের আলাদা) ----------
  const PKG = 'android.resource://bd.amarhishab.app/raw/', PRE = { classic: 'ah_classic', bell: 'ah_bell', digital: 'ah_digital', gentle: 'ah_gentle' };
  const TONES = [['default', '🔔 ডিফল্ট অ্যালার্ম'], ['classic', '☎️ ক্লাসিক'], ['bell', '🛎️ বেল'], ['digital', '⏰ ডিজিটাল'], ['gentle', '🎐 জেন্টল']];
  const toneUri = n => { const t = n && n.tone; if (!t || t.k === 'default') return ''; return t.k === 'custom' ? t.uri || '' : PRE[t.k] ? PKG + PRE[t.k] : ''; };
  const toneName = n => { const t = n && n.tone; if (!t || t.k === 'default') return 'ডিফল্ট অ্যালার্ম'; if (t.k === 'custom') return t.name || 'নিজের বাছাই'; return (TONES.find(x => x[0] === t.k) || [0, t.k])[1].replace(/^\S+\s/, ''); };
  const toneSent = new Map();
  function toneMenu(n) {
    const A = bridge(); if (!A) return toast('রিংটোন বদলানো শুধু ফোনের অ্যাপে কাজ করে');
    const cur = n.tone && n.tone.k || 'default';
    const it = TONES.map(([k, l]) => ({ l: (cur === k ? '✓ ' : '') + l, f: () => save(n, { tone: { k } }).then(() => toast('রিংটোন: ' + l.replace(/^\S+\s/, ''))) }));
    if (typeof A.pickTone === 'function') it.push({ l: (cur === 'custom' ? '✓ ' : '') + '🎵 ফোনের সাউন্ড/রিংটোন থেকে বেছে নিন…' + (cur === 'custom' && n.tone.name ? ' (' + n.tone.name + ')' : ''), f: () => {
      window.__tonePicked = (uri, name) => { window.__tonePicked = null; if (!uri) return save(n, { tone: { k: 'default' } }).then(() => toast('ডিফল্ট রিংটোন')); save(n, { tone: { k: 'custom', uri, name: name || 'নিজের বাছাই' } }).then(() => toast('রিংটোন: ' + (name || 'নিজের বাছাই'))); };
      try { A.pickTone(n.tone && n.tone.k === 'custom' ? n.tone.uri || '' : ''); } catch (e) { toast('রিংটোন বাছাই খোলা যায়নি'); } } });
    if (typeof A.saveTone === 'function') it.push({ l: '📁 নিজের অডিও ফাইল (MP3 ইত্যাদি) থেকে বেছে নিন', f: () => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*';
      i.onchange = () => { const fl = i.files && i.files[0]; if (!fl) return; if (fl.size > 4e6) return toast('ফাইলটি ৪ MB-এর বেশি — ছোট অডিও বা ছোট করে কাটা ফাইল নিন');
        const r = new FileReader(); r.onload = () => { let uri = ''; try { uri = A.saveTone(fl.name.replace(/[^\w.\-\u0980-\u09FF ]/g, '_'), fl.type || 'audio/mpeg', String(r.result).split(',')[1] || ''); } catch (e) {}
          if (!uri) return toast('ফাইলটি ফোনে সংরক্ষণ করা যায়নি');
          const nm = fl.name.replace(/\.[^.]+$/, '').replace(/['"\\]/g, ' ').slice(0, 40); save(n, { tone: { k: 'custom', uri, name: nm } }).then(() => toast('রিংটোন: ' + nm + ' — নোটের ⋮ মেনু থেকে “পরীক্ষা” করে দেখুন')); };
        r.onerror = () => toast('ফাইল পড়া যায়নি'); r.readAsDataURL(fl); };
      i.click(); } });
    menuSheet('🎵 অ্যালার্মের রিংটোন', it);
  }
  function sync() {
    const A = bridge(); if (!A || !DB.notes) return; const ids = new Set();
    DB.notes.forEach(n => { ids.add(n.id); if (typeof A.setTone === 'function') { const tu = toneUri(n); if (toneSent.get(n.id) !== tu) { toneSent.set(n.id, tu); try { A.setTone(n.id, tu); } catch (e) {} } } const x = remOn(n) && !n.arc ? dueInfo(n.rem) : {}; const key = x.next ? [n.id, x.next, n.title, n.type, n.rem.rep].join('|') : '';
      if (sched.get(n.id) === key) return; sched.set(n.id, key);
      try { if (key) { const ok = A.remind(n.id, `${ic(n)} ${n.title || tm(n).l}`, `আপনার “${n.title || tm(n).l}” ${isList(n) ? 'তালিকাটি' : 'নোটটি'} এখন দেখুন।`, '#/note/' + n.id, REPN[n.rem.rep] || 0, String(x.next)); if (ok === false) toast('⚠️ ফোনে অ্যালার্ম বসানো যায়নি — নোটিফিকেশন সেটিংস দেখুন'); } else A.unremind(n.id); } catch (e) {} });
    [...sched.keys()].forEach(id => { if (!ids.has(id)) { sched.delete(id); try { A.unremind(id); } catch (e) {} } });
  }
  const askPerm = () => { try { const A = window.Android; if (!A || !A.askNotif) return; if (A.notifOk && A.notifOk()) return; setTimeout(async () => { if (await confirmSheet('🔔 রিমাইন্ডার চালু করতে নোটিফিকেশনের অনুমতি প্রয়োজন। না দিলে নোট ও রিমাইন্ডার সংরক্ষিত থাকবে, কিন্তু ফোনে নোটিফিকেশন আসবে না।', 'অনুমতি দিন')) A.askNotif(); }, 500); } catch (e) {} };
  const defRem = () => { const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); if (d.getHours() < 1) d.setHours(9); return { rd: ymd(d), rt: `${pad2(d.getHours())}:00` }; };
  const remFields = v => [{ k: 'rem', type: 'seg', options: [{ v: 'off', l: '🔕 রিমাইন্ডার নেই' }, { v: 'on', l: '🔔 মনে করিয়ে দিন' }] },
    ...(v.rem === 'on' ? [{ k: 'rd', type: 'datep', label: '📅 তারিখ' }, { k: 'rt', type: 'time', label: '⏰ সময়' }, { k: 'rr', type: 'seg', options: Object.entries(REP).map(([k, l]) => ({ v: k, l })) }] : [])];
  function remFrom(o) {
    if (o.rem !== 'on') return null; if (!o.rd || !o.rt) throw new Error('তারিখ ও সময় দিন');
    const r = { d: o.rd, t: o.rt, rep: o.rr || 'once' };
    if (r.rep === 'once' && startMs(r) <= Date.now()) throw new Error('রিমাইন্ডারের সময় ভবিষ্যতের হতে হবে');
    r.ack = Date.now(); askPerm(); return r;
  }
  function remEdit(n) {
    const r = n.rem || {}; formSheet({ title: '🔔 রিমাইন্ডার', values: { rem: remOn(n) ? 'on' : 'off', ...defRem(), ...(remOn(n) ? { rd: r.d, rt: r.t } : {}), rr: r.rep || 'once' }, saveLabel: 'সংরক্ষণ করুন', fields: remFields,
      onSave: async o => { const rem = remFrom(o); await save(n, { rem }); toast(rem ? 'রিমাইন্ডার সেট হয়েছে' : 'রিমাইন্ডার বন্ধ হয়েছে'); } });
  }
  // ---------- নোট ↔ আয়/ব্যয় (একটি আইটেম = একটি নির্দিষ্ট হিসাব-রেকর্ড; আইডি স্থির, তাই ডুপ্লিকেট হয় না) ----------
  const txIdOf = it => 'nt_' + it.id;
  const linkedTx = it => (DB.tx || []).find(t => t.id === txIdOf(it));
  const finOf = it => it && it.fin && (it.fin.type === 'income' || it.fin.type === 'expense') ? it.fin : null;
  const dmy = d => d ? toBn(d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4)) : '';
  const noFin = i => { const { fin, ...r } = i; return r; };
  async function putTx(n, it, f) {
    const old = linkedTx(it) || {}, { id: _x, ...rest } = old, ts = old.ts || Date.now();
    await D.set(txPath(), txIdOf(it), { ...rest, type: f.type, date: f.date, item: it.t, amt: f.amt, cat: f.cat || '', note: old.note || '', acc: old.acc || defAcc(), ts, createdAt: old.createdAt || ts, updatedAt: Date.now(), src: 'note', srcId: it.id, noteId: n.id });
  }
  const dropTx = async it => { if (linkedTx(it)) await D.del(txPath(), txIdOf(it)); };
  async function untick(n, it) {
    const had = !!linkedTx(it); if (had && !(await confirmSheet('আবার “বাকি” করলে এর সঙ্গে যুক্ত আয়/ব্যয়ের হিসাবও সরে যাবে। চালিয়ে যাবেন?', 'হ্যাঁ, বাকি করুন', true))) return; await dropTx(it);
    await save(n, { items: items(n).map(i => i.id === it.id ? { ...i, done: false, at: Date.now() } : i) });
    if (had) toast('হিসাব থেকে সরানো হয়েছে — আইটেমটি আবার বাকি');
  }
  function entrySheet(n, it, editing) {
    const tx = linkedTx(it), f0 = tx ? { type: tx.type, amt: tx.amt, date: tx.date, cat: tx.cat } : finOf(it);
    const kind0 = f0 ? f0.type : editing ? 'none' : n.type === 'shop' ? 'expense' : 'none';
    formSheet({ title: editing ? '✏️ এন্ট্রি সম্পাদনা' : '✅ এন্ট্রি নিশ্চিত করুন', saveLabel: editing ? '✓ সংরক্ষণ করুন' : '✓ নিশ্চিত করুন',
      values: { kind: kind0, t: it.t, amt: f0 ? f0.amt : '', date: f0 ? f0.date : todayStr(), c_expense: f0 && f0.type === 'expense' ? f0.cat || '' : '', c_income: f0 && f0.type === 'income' ? f0.cat || '' : '' },
      fields: v => [{ k: 'kind', type: 'seg', options: [{ v: 'expense', l: '🔴 ব্যয়' }, { v: 'income', l: '🟢 আয়' }, { v: 'none', l: '✓ শুধু সম্পন্ন' }] },
        { k: 't', label: '📝 বিবরণ', type: 'text', req: true },
        ...(v.kind !== 'none' ? [{ k: 'amt', label: '💰 পরিমাণ (টাকা)', type: 'money', big: true, req: true, ph: '০' }, { k: 'date', label: '📅 তারিখ', type: 'datep', req: true }, { k: 'c_' + v.kind, label: v.kind === 'income' ? '📂 আয়ের ধরন' : '📂 খাত', type: 'cats', options: [{ v: '', l: '—' }, ...catOpts(v.kind, '')] }] : [])],
      onSave: async o => {
        const t = String(o.t || '').trim(); if (!t) throw new Error('বিবরণ লিখুন'); const it2 = { ...it, t };
        if (o.kind === 'none') { await dropTx(it); await save(n, { items: items(n).map(i => i.id === it.id ? { ...noFin(i), t, done: true, at: i.at || Date.now() } : i) }); toast(editing ? 'আপডেট হয়েছে' : 'সম্পন্ন করা হয়েছে'); return; }
        const amt = +o.amt; if (!(amt > 0)) throw new Error('পরিমাণ শূন্যের বেশি হতে হবে'); if (!/^\d{4}-\d\d-\d\d$/.test(o.date || '')) throw new Error('সঠিক তারিখ দিন');
        const f = { type: o.kind, amt, date: o.date, cat: o['c_' + o.kind] || '' };
        await putTx(n, it2, f); await save(n, { items: items(n).map(i => i.id === it.id ? { ...i, t, done: true, at: i.at || Date.now(), fin: f } : i) });
        const ky = o.kind === 'expense' ? 'ব্যয়ের' : 'আয়ের'; toast(editing && (tx || finOf(it)) ? `✅ ${ky} তথ্য সফলভাবে আপডেট হয়েছে।` : '✅ তথ্য সফলভাবে সংরক্ষণ করা হয়েছে।');
      } });
  }
  async function removeItem(n, it) {
    const drop = () => save(n, { items: items(n).filter(i => i.id !== it.id) });
    if (!linkedTx(it)) { if (!(await confirmSheet('আপনি কি এই এন্ট্রিটি মুছে ফেলতে চান?', 'মুছে ফেলুন', true))) return; await drop(); toast('মুছে ফেলা হয়েছে'); return; }
    menuSheet(it.t, [{ l: '📤 নোট থেকে সরিয়ে দিন — আয়/ব্যয়ের হিসাব অক্ষত থাকবে', f: async () => { await drop(); toast('নোট থেকে সরানো হয়েছে — হিসাব অক্ষত আছে'); } },
      { l: '🗑 হিসাবসহ মুছে ফেলুন (আয়/ব্যয় থেকেও যাবে)', f: async () => { if (!(await confirmSheet('আপনি কি এই এন্ট্রিটি মুছে ফেলতে চান? আয়/ব্যয়ের হিসাব থেকেও সরে যাবে।', 'মুছে ফেলুন', true))) return; await dropTx(it); await drop(); toast('হিসাবসহ মুছে ফেলা হয়েছে'); } }]);
  }
  const dnRow = (n, i) => { const fin = finOf(i), tx = fin ? linkedTx(i) : null, v = tx ? { type: tx.type, amt: tx.amt, date: tx.date } : fin;
    const sub = v ? `<small class="ntfin ${v.type}"><b>✅ ${v.type === 'income' ? 'আয়' : 'ব্যয়'} হিসেবে যোগ করা হয়েছে</b><br>${esc(tk(v.amt))} · ${dmy(v.date)}</small>` : '';
    const warn = fin && !tx ? '<small class="ntfin warn">⚠ হিসাব থেকে সরে গেছে — সম্পাদনা করে আবার যুক্ত করুন</small>' : '';
    return `<div class="nti2 dn">${chk(n, i)}<button class="nttx" data-act="nt-ed" data-n="${esc(n.id)}" data-i="${esc(i.id)}"><span class="ntl">${esc(i.t)}</span>${sub}${warn}</button><button class="ntab" data-act="nt-ed" data-n="${esc(n.id)}" data-i="${esc(i.id)}" aria-label="সম্পাদনা">✏️</button><button class="ntab txt" data-act="nt-rm" data-n="${esc(n.id)}" data-i="${esc(i.id)}" aria-label="নোট থেকে সরিয়ে দিন">${fin ? '📤 সরান' : '🗑️'}</button></div>`; };
  // ---------- হোম সেকশন ----------
  const chk = (n, i) => `<button class="ntchk${i.done ? ' on' : ''}" data-act="nt-tg" data-n="${esc(n.id)}" data-i="${esc(i.id)}" aria-label="${i.done ? 'আবার বাকি করুন' : 'সম্পন্ন করুন'}: ${esc(i.t)}"><i></i></button>`;
  function meta(n) {
    if (!isList(n)) { const b = (n.body || '').replace(/\s+/g, ' ').trim(); return b ? esc(b.slice(0, 60)) : 'খালি নোট'; }
    const a = actv(n).length, d = done(n).length;
    if (!a && !d) return 'এখনো কোনো আইটেম নেই'; if (!a) return `🎉 সব সম্পন্ন · ${toBn(d)}টি`; return d ? `${toBn(a)}টি বাকি · ${toBn(d)}টি সম্পন্ন` : `${toBn(a)}টি আইটেম বাকি`;
  }
  const remChip = n => { const r = remLine(n); return r ? `<span class="ntrm${r.now ? ' now' : r.past ? ' past' : ''}">🔔 ${esc(r.txt)}</span>` : ''; };
  function preview(n) {
    return `<a class="ntp${isDue(n) ? ' due' : ''}" href="#/note/${esc(n.id)}"><span class="nti" style="background:${accent(n)}">${esc(ic(n))}</span><span class="ntm"><b>${esc(n.title || tm(n).l)}</b><small>${meta(n)}${remChip(n) ? ' · ' + remChip(n) : ''}</small></span><em>›</em></a>`;
  }
  const rank = n => { const x = remOn(n) && !n.arc ? dueInfo(n.rem) : {}; return isDue(n) ? 0 : x.next ? 1 : isList(n) && actv(n).length ? 2 : 3; };
  function homeSec() {
    const l = DB.notes.filter(n => !n.arc).sort((a, b) => rank(a) - rank(b) || (rank(a) === 1 ? dueInfo(a.rem).next - dueInfo(b.rem).next : 0) || (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 2);
    const plus = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    const hd = '<div class="h-row"><h2>আমার নোট</h2><a class="lnk" href="#/notes">সব নোট দেখুন →</a></div>', ico = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/></svg>';
    if (!l.length) return `<section class="sec ntsec">${hd}<div class="ntc ntcompact"><span class="nic">${ico}</span><span class="ntt"><b>কোনো নোট নেই</b><small>এক ট্যাপে তালিকা শুরু করুন</small></span><button class="btn pri ntnew" data-act="nt-new">${plus}<span>নতুন নোট</span></button></div><div class="ntq scroll">${Object.entries(NT).map(([k, v]) => `<button data-act="nt-new" data-t="${k}">${v.e} ${v.l}</button>`).join('')}</div></section>`;
    return `<section class="sec ntsec">${hd}${l.map(preview).join('')}<div class="ntfoot"><button class="btn pri ntnew" data-act="nt-new">${plus}<span>নতুন নোট</span></button></div></section>`;
  }
  // ---------- সব নোট পেজ ----------
  const hay = n => [n.title, n.body, ...items(n).map(i => i.t)].join(' ').toLowerCase();
  const cardOf = n => { const a = actv(n); const sub = isList(n) ? (a.length ? a.slice(0, 2).map(i => i.t).join(' · ') : items(n).length ? 'সব সম্পন্ন' : 'খালি') : (n.body || '').replace(/\s+/g, ' ').slice(0, 60);
    return `<a class="ntcard" href="#/note/${esc(n.id)}"><span class="nti" style="background:${accent(n)}">${esc(ic(n))}</span><span class="ntm"><b>${esc(n.title || tm(n).l)}${n.tpl ? ' <u>🔁</u>' : ''}</b>${remChip(n)}<small>${esc(sub)}</small></span>${prog(n) ? `<em>${prog(n)}</em>` : ''}</a>`; };
  function listHtml() {
    const q = (S.ntQ || '').trim().toLowerCase(); let l = DB.notes.filter(n => !!n.arc === !!S.ntArc); if (q) l = l.filter(n => hay(n).includes(q));
    l.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return l.length ? l.map(cardOf).join('') : `<div class="empty3"><b>${q ? 'মিলছে না' : S.ntArc ? 'আর্কাইভ খালি' : 'এখনো কোনো নোট নেই'}</b>${q || S.ntArc ? '' : '<small>নিচের “নতুন নোট” চাপুন।</small>'}</div>`;
  }
  function viewNotes() {
    const na = DB.notes.filter(n => !n.arc).length, nr = DB.notes.length - na;
    return `<div class="ntbar"><input id="ntq" type="search" placeholder="🔎 নোট বা তালিকায় খুঁজুন" value="${esc(S.ntQ || '')}" autocomplete="off"></div><div class="ntchips"><button class="${S.ntArc ? '' : 'on'}" data-act="nt-arc" data-v="0">সক্রিয় (${toBn(na)})</button><button class="${S.ntArc ? 'on' : ''}" data-act="nt-arc" data-v="1">আর্কাইভ (${toBn(nr)})</button></div><div id="ntlist" class="ntlist">${listHtml()}</div>`;
  }
  // ---------- একটি নোট/লিস্ট ----------
  const irow = (n, i) => `<div class="nti2${i.done ? ' dn' : ''}">${chk(n, i)}<button class="nttx" data-act="nt-it" data-n="${esc(n.id)}" data-i="${esc(i.id)}">${esc(i.t)}</button><button class="ntx" data-act="nt-del" data-n="${esc(n.id)}" data-i="${esc(i.id)}" aria-label="মুছুন">✕</button></div>`;
  function viewNote(r) {
    const n = byId(r.a); if (!n) return `<div class="empty"><b>নোটটি পাওয়া যায়নি</b><a class="btn pri" href="#/notes">সব নোট</a></div>`;
    const head = `<div class="nthead"><span class="nti big" style="background:${accent(n)}">${esc(ic(n))}</span><div><b>${esc(n.title || tm(n).l)}</b><small>${tm(n).l}${n.tpl ? ' · 🔁 টেমপ্লেট' : ''}${n.arc ? ' · আর্কাইভ' : ''}${prog(n) ? ' · ' + prog(n) : ''}</small></div><button class="hb" data-act="nt-menu" data-n="${esc(n.id)}" aria-label="আরও">⋮</button></div>`;
    const rl = remLine(n), rr = rl ? `<button class="ntrem${rl.now ? ' now' : ''}" data-act="nt-rem" data-n="${esc(n.id)}">🔔 ${esc(rl.txt)}<em>পরিবর্তন</em></button>${bridge() ? `<button class="ntrem tone" data-act="nt-tone" data-n="${esc(n.id)}">🎵 রিংটোন: ${esc(toneName(n))}<em>পরিবর্তন</em></button>` : ''}` : '';
    if (!isList(n)) return head + rr + `<textarea id="ntbody" class="ntta" data-n="${esc(n.id)}" rows="12" placeholder="এখানে লিখুন…">${esc(n.body || '')}</textarea>`;
    const a = actv(n), d = done(n);
    return head + rr + `<div class="ntadd"><input id="ntai" data-n="${esc(n.id)}" type="text" placeholder="নতুন আইটেম লিখে ‘যোগ’ চাপুন" autocomplete="off"><button class="btn pri" data-act="nt-add" data-n="${esc(n.id)}">যোগ</button></div>
    <h4 class="nth4">বাকি আছে (${toBn(a.length)})</h4><div class="ntrows">${a.length ? a.map(i => irow(n, i)).join('') : `<div class="ntdone">${d.length ? '🎉 সব সম্পন্ন' : 'উপরে আইটেম যোগ করুন'}</div>`}</div>
    ${d.length ? `<div class="nth4 row"><span>সম্পন্ন (${toBn(d.length)})</span><button class="lnk2" data-act="nt-hide" data-n="${esc(n.id)}">${n.hideDone ? 'সম্পন্নগুলো দেখান' : '✓ সম্পন্নগুলো লুকান'}</button></div>${n.hideDone ? '' : `<div class="ntrows">${d.map(i => dnRow(n, i)).join('')}</div>`}` : ''}`;
  }
  // ---------- তৈরি/সম্পাদনা ----------
  function compose(type0) {
    formSheet({ title: 'নতুন নোট', values: { type: type0 || 'shop', title: '', body: '', rem: 'off', rr: 'once', ...defRem() }, saveLabel: 'তৈরি করুন',
      fields: v => [{ k: 'type', type: 'seg', options: Object.entries(NT).map(([k, x]) => ({ v: k, l: x.e + ' ' + x.l })) }, { k: 'title', label: 'নাম (ঐচ্ছিক)', type: 'text', ph: DEFT[v.type] }, { k: 'body', label: v.type === 'note' ? 'লেখা' : 'আইটেম (প্রতি লাইনে একটি, ঐচ্ছিক)', type: 'textarea', rows: v.type === 'note' ? 5 : 4, ph: v.type === 'note' ? 'যা মনে রাখতে চান…' : 'চাল\nডাল\nতেল' }, ...remFields(v)],
      onSave: async o => { const t = Date.now(), id = newId(); const doc = { type: o.type, title: o.title || DEFT[o.type], ic: '', color: '', body: o.type === 'note' ? o.body : '', items: o.type === 'note' ? [] : newItems(o.body), arc: false, tpl: false, hideDone: false, createdAt: t, updatedAt: t };
        const rem = remFrom(o); if (rem) doc.rem = rem;
        await D.set(path(), id, doc); toast(rem ? 'নোট ও রিমাইন্ডার তৈরি হয়েছে' : 'নোট তৈরি হয়েছে'); if (!c.stayHome()) go('#/note/' + id); } });
  }
  function editMeta(n) {
    formSheet({ title: 'নাম, আইকন ও রং', values: { title: n.title || '', ic: ic(n), color: n.color || '' }, saveLabel: 'সংরক্ষণ করুন',
      fields: () => [{ k: 'title', label: 'নাম', type: 'text', req: true }, { k: 'ic', label: 'আইকন', type: 'text', ph: '📝' }, { k: 'icf', type: 'fill', target: 'ic', options: EMO }, { k: 'color', label: 'রং (ঐচ্ছিক)', type: 'swatch', options: SWATCH }],
      onSave: async o => save(n, { title: o.title, ic: [...String(o.ic || '')].slice(0, 2).join(''), color: o.color || '' }) });
  }
  function itemEdit(n, id) {
    const it = items(n).find(x => x.id === id); if (!it) return;
    formSheet({ title: 'আইটেম সম্পাদনা', values: { t: it.t }, fields: () => [{ k: 't', label: 'আইটেম', type: 'text', req: true }], delMsg: 'এই আইটেম মুছে ফেলবেন?',
      onSave: async o => save(n, { items: items(n).map(x => x.id === id ? { ...x, t: o.t } : x) }), onDelete: async () => { await dropTx(it); return save(n, { items: items(n).filter(x => x.id !== id) }); } });
  }
  async function reuse(n) {
    const t = Date.now(), id = newId(); await D.set(path(), id, { type: n.type, title: n.title, ic: n.ic || '', color: n.color || '', body: '', items: items(n).map(i => ({ id: newId(), t: i.t, done: false })), arc: false, tpl: false, hideDone: false, createdAt: t, updatedAt: t });
    toast('নতুন তালিকা তৈরি হয়েছে — সব আইটেম বাকি'); go('#/note/' + id);
  }
  function toAccounts(n) {
    const note = items(n).map(i => i.t).join(', ').slice(0, 140);
    txForm(null, 'expense', { type: 'expense', item: n.title || '', note, amt: '', cat: '' });
  }
  function menu(n) {
    const it = [{ l: '✎ নাম, আইকন ও রং', f: () => editMeta(n) }, { l: remOn(n) ? '🔔 রিমাইন্ডার পরিবর্তন/বন্ধ' : '🔔 রিমাইন্ডার যোগ করুন', f: () => remEdit(n) }, ...(remOn(n) && bridge() ? [{ l: '🎵 অ্যালার্মের রিংটোন', f: () => toneMenu(n) }] : []), ...(bridge() ? [{ l: '🔔 পরীক্ষা নোটিফিকেশন পাঠান', f: () => { let ok = false; try { ok = window.Android.testNotif(); } catch (e) {} toast(ok ? 'পরীক্ষা নোটিফিকেশন পাঠানো হয়েছে — না এলে নিচের সেটিংস খুলে অনুমতি দিন' : 'নোটিফিকেশন পাঠানো যায়নি'); } }, { l: '⚙️ ফোনের নোটিফিকেশন সেটিংস', f: () => { try { window.Android.openNotifSettings(); } catch (e) {} } }] : [])];
    if (isList(n)) { it.push({ l: '🔁 নতুন করে ব্যবহার করুন (সব আইটেম বাকি)', f: () => reuse(n) }, { l: n.tpl ? '🔁 টেমপ্লেট চিহ্ন সরান' : '🔁 টেমপ্লেট হিসেবে রাখুন', f: () => save(n, { tpl: !n.tpl }) }, { l: '💳 হিসাবে যোগ করুন (ব্যয়)', f: () => toAccounts(n) }); }
    it.push({ l: n.arc ? '📤 আর্কাইভ থেকে ফেরান' : '📦 আর্কাইভ করুন', f: async () => { await save(n, { arc: !n.arc }); toast(n.arc ? 'ফেরানো হয়েছে' : 'আর্কাইভ হয়েছে'); if (!n.arc) go('#/notes'); } }, { l: '🗑 মুছে ফেলুন', f: async () => { if (await confirmSheet(`“${n.title}” চিরতরে মুছে যাবে।${items(n).some(i => linkedTx(i)) ? ' যুক্ত আয়/ব্যয়ের হিসাব অক্ষত থাকবে।' : ''}`, 'মুছে ফেলুন', true)) { await D.del(path(), n.id); toast('মুছে ফেলা হয়েছে'); go('#/notes'); } } });
    menuSheet(n.title || tm(n).l, it);
  }
  async function addFrom(n, inp) { const v = newItems(inp.value); if (!v.length) return; inp.value = ''; S.ntFocus = 1; await save(n, { items: [...items(n), ...v] }); }
  // ---------- ইভেন্ট ----------
  async function onAct(a, d) {
    const n = d.n ? byId(d.n) : null;
    switch (a) {
      case 'nt-new': return compose(d.t);
      case 'nt-arc': S.ntArc = d.v === '1'; return paint();
      case 'nt-tg': { if (!n) return; const it = items(n).find(i => i.id === d.i); if (!it) return; if (it.done) return untick(n, it); if (n.type === 'shop' || finOf(it)) return entrySheet(n, it, false); return save(n, { items: items(n).map(i => i.id === d.i ? { ...i, done: true, at: Date.now() } : i) }); }
      case 'nt-ed': { const it = n && items(n).find(i => i.id === d.i); return it && entrySheet(n, it, true); }
      case 'nt-rm': { const it = n && items(n).find(i => i.id === d.i); return it && removeItem(n, it); }
      case 'nt-hide': return n && save(n, { hideDone: !n.hideDone });
      case 'nt-add': { const inp = document.getElementById('ntai'); return n && inp && addFrom(n, inp); }
      case 'nt-it': return n && itemEdit(n, d.i);
      case 'nt-del': { const it = n && items(n).find(i => i.id === d.i); if (!it) return; await dropTx(it); return save(n, { items: items(n).filter(i => i.id !== d.i) }); }
      case 'nt-menu': return n && menu(n);
      case 'nt-rem': return n && remEdit(n);
      case 'nt-tone': return n && toneMenu(n);
    }
  }
  const root = document.getElementById('app');
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ntai') { e.preventDefault(); const n = byId(e.target.dataset.n); if (n) addFrom(n, e.target); } });
  root.addEventListener('input', e => { if (e.target.id === 'ntq') { S.ntQ = e.target.value; const L = document.getElementById('ntlist'); if (L) L.innerHTML = listHtml(); } });
  root.addEventListener('change', e => { if (e.target.id === 'ntbody') { const n = byId(e.target.dataset.n); if (n && (n.body || '') !== e.target.value) save(n, { body: e.target.value }); } });
  root.addEventListener('focusout', e => { if (e.target.id === 'ntbody') { const n = byId(e.target.dataset.n); if (n && (n.body || '') !== e.target.value) save(n, { body: e.target.value }); } });
  const afterRender = () => { try { sync(); const m = /^#\/note\/([^/?]+)/.exec(location.hash); const cn = m && byId(m[1]); if (cn && isDue(cn)) save(cn, { rem: { ...cn.rem, ack: dueInfo(cn.rem).last } }); } catch (e) {} if (S.ntFocus) { S.ntFocus = 0; const i = document.getElementById('ntai'); if (i) i.focus({ preventScroll: true }); } };
  return { homeSec, viewNotes, viewNote, onAct, compose, afterRender, byId, sync, dueInfo, isDue };
}
