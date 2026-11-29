// অনলাইন মোড = অফলাইন-ফার্স্ট। সব পড়া/লেখা এই ফোনের লোকাল ডেটাবেসে হয়।
// Firebase শুধু নিরাপদ ক্লাউড ব্যাকআপ ও সিঙ্কের মাধ্যম:
//   লোকাল সেভ → পেন্ডিং তালিকায় চিহ্ন → Firebase-এ লেখা (নিশ্চিত হলে তবেই "সিঙ্কড") ।
// Firebase থেকে পড়া হয় শুধু: নতুন ফোনে প্রথমবার ডেটা আনতে, দিনে একবার যাচাইয়ে (count), ও হাতে "ক্লাউড থেকে ফেরান" চাপলে।
const SK = 'ah_sync_v1', SESS = 'ah_session_v1';
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const enc = k => encodeURIComponent(k);
const wt = (p, ms) => Promise.race([p, new Promise((_, rj) => setTimeout(() => rj(Object.assign(new Error('সার্ভার সাড়া দিচ্ছে না'), { code: 'timeout' })), ms))]);
const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

export async function hybridBackend({ localBackend, CONFIG, FB, toEmail, uid }) {
  const ST = rd(SK, {}); ST.pend ||= {}; ST.pulled ||= {}; ST.c ||= { d: today(), r: 0, w: 0 };
  const saveST = () => wr(SK, ST);
  const cnt = (t, n) => { if (ST.c.d !== today()) ST.c = { d: today(), r: 0, w: 0 }; ST.c[t] += n; };
  const subs = new Set(); const fire = () => { saveST(); subs.forEach(f => { try { f(); } catch (e) {} }); };
  let me = null, timer = null, pushing = false, pulling = false, nightlyRunning = false, nightlyTimer = null;

  const L = localBackend({ key: 'amar_hishab_cloud_v1', onWrite: (p, i) => { if (!me || p === 'users') return; ST.pend[p + '|' + i] = Date.now(); saveST(); schedule(10000); fire(); } });

  // ---------- Firebase (দেরিতে লোড; অফলাইনে অ্যাপ আটকায় না) ----------
  let A, Au, F, app, auth, db, loading = null;
  const fb = () => loading ||= (async () => {
    const u = m => `https://www.gstatic.com/firebasejs/${FB}/firebase-${m}.js`;
    try { [A, Au, F] = await Promise.all([import(u('app')), import(u('auth')), import(u('firestore'))]); }
    catch (e) { loading = null; throw Object.assign(new Error('ইন্টারনেট নেই বা Firebase পাওয়া যাচ্ছে না'), { code: 'offline' }); }
    app = A.initializeApp(CONFIG); auth = Au.getAuth(app); db = F.getFirestore(app);
    Au.onAuthStateChanged(auth, user => { ST.authLost = !user && !!me; fire(); });
    return true;
  })();
  const authReady = async () => { await fb(); if (auth.authStateReady) await wt(auth.authStateReady(), 8000); };
  const norm = e => { const c = e.code || ''; const m = { 'auth/invalid-credential': 'আইডি বা পাসওয়ার্ড ভুল', 'auth/invalid-email': 'ইমেইলটি সঠিক নয়', 'auth/requires-recent-login': 'নিরাপত্তার জন্য আবার লগইন করে চেষ্টা করুন', 'auth/operation-not-allowed': 'এই প্রজেক্টে ইমেইল বদলানো চালু নেই — Firebase সেটিংস দেখতে হবে', 'auth/missing-email': 'ইমেইল লিখুন', 'auth/wrong-password': 'আইডি বা পাসওয়ার্ড ভুল', 'auth/user-not-found': 'আইডি বা পাসওয়ার্ড ভুল', 'auth/email-already-in-use': 'এই আইডি আগেই নেওয়া হয়েছে', 'auth/weak-password': 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন', 'auth/network-request-failed': 'ইন্টারনেট নেই — সংযোগ দেখে আবার চেষ্টা করুন', 'auth/too-many-requests': 'অনেকবার ভুল হয়েছে — কিছুক্ষণ পরে চেষ্টা করুন', offline: 'ইন্টারনেট নেই — সংযোগ দেখে আবার চেষ্টা করুন', 'permission-denied': 'এই কাজের অনুমতি নেই' }; return new Error(m[c] || e.message || 'কিছু একটা ভুল হয়েছে'); };
  const wrap = f => async (...a) => { try { return await f(...a); } catch (e) { throw norm(e); } };

  // ---------- সেশন ----------
  const authCbs = new Set(); let last;
  const emit = u => { last = u; authCbs.forEach(cb => cb(u)); };
  const setSession = (uid0, email, prof) => {
    me = { uid: uid0, email, ...prof }; wr(SESS, { uid: uid0, email, prof });
    L._load('amar_hishab_cloud_v1_' + uid0);
    const U = L._docs(); (U.users ||= {})[uid0] = { ...prof }; L._save();
    migrateOld(uid0); scheduleNightly(); schedule(4000);
  };
  const boot = rd(SESS, null);
  if (boot && boot.uid) { me = { uid: boot.uid, email: boot.email, ...boot.prof }; L._load('amar_hishab_cloud_v1_' + boot.uid); const U = L._docs(); (U.users ||= {})[boot.uid] ||= { ...boot.prof }; }

  // এই ফোনে আগের লোকাল-মোডের তথ্য থাকলে নতুন অ্যাকাউন্টে একবার তুলে আনা (কিছু মুছে না, শুধু যোগ করে)
  function migrateOld(newUid) {
    try {
      if (ST.migrated && ST.migrated[newUid]) return; (ST.migrated ||= {})[newUid] = Date.now();
      const raw = localStorage.getItem('amar_hishab_local_v1'); if (!raw) return; const O = JSON.parse(raw); const od = O && O.docs; if (!od) return;
      const ou = Object.keys(od.users || {}).find(k => (od.users[k] || {}).role === 'super') || O.session || Object.keys(od.users || {})[0];
      const docs = L._docs(); const now = Date.now(); let n = 0;
      for (const path of Object.keys(od)) {
        if (path === 'users' || path === 'usernames' || path === 'config') continue;
        let np = path; if (ou && path.startsWith('users/' + ou + '/')) np = 'users/' + newUid + path.slice(('users/' + ou).length); else if (path.startsWith('users/')) continue;
        for (const id of Object.keys(od[path])) { const t = (docs[np] ||= {}); if (t[id] !== undefined) continue; t[id] = od[path][id]; ST.pend[np + '|' + id] = now; n++; }
      }
      if (n) { L._save(); L._notifyAll(); } ST.migratedN = n; saveST();
    } catch (e) { console.error(e); }
  }
  // ---------- পুশ (শুধু লেখা) ----------
  const mref = k => F.doc(db, 'users', me.uid, 'mirror', enc(k));
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(() => { push().catch(() => {}); }, ms); }
  async function push() {
    if (!me || pushing) return false;
    const keys = Object.keys(ST.pend); if (!keys.length) return true;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { ST.lastErr = 'ইন্টারনেট নেই — ডেটা ফোনে নিরাপদ, পরে সিঙ্ক হবে'; fire(); return false; }
    pushing = true; fire();
    try {
      await authReady(); if (!auth.currentUser) throw Object.assign(new Error('লগইন সেশন নবায়ন দরকার — একবার লগআউট করে আবার লগইন করুন'), { code: 'auth' });
      const docs = L._docs();
      for (let i = 0; i < keys.length; i += 400) {
        const chunk = keys.slice(i, i + 400), stamps = chunk.map(k => ST.pend[k]); const b = F.writeBatch(db);
        for (const k of chunk) { const ix = k.indexOf('|'), p = k.slice(0, ix), id = k.slice(ix + 1), d = docs[p] && docs[p][id]; if (d) b.set(mref(k), { p, i: id, d: JSON.stringify(d), u: Date.now() }); else b.delete(mref(k)); }
        await wt(b.commit(), 30000); cnt('w', chunk.length);
        chunk.forEach((k, j) => { if (ST.pend[k] === stamps[j]) delete ST.pend[k]; });
        saveST();
      }
      ST.lastOk = Date.now(); ST.lastErr = ''; ST.fails = 0; return true;
    } catch (e) {
      ST.fails = (ST.fails || 0) + 1; ST.lastErr = e.code === 'resource-exhausted' ? 'Firebase-এর দৈনিক সীমা শেষ — ডেটা ফোনে নিরাপদ, পরে সিঙ্ক হবে' : (e.message || 'সিঙ্ক ব্যর্থ') + ' — ডেটা ফোনে নিরাপদ'; ST.lastErrAt = Date.now();
      schedule(Math.min(60000 * Math.pow(2, ST.fails - 1), 1800000)); return false;
    } finally { pushing = false; fire(); }
  }

  // ---------- পুল (পড়া — শুধু নতুন ফোন / হাতে চাপলে) ----------
  async function pull(replace) {
    if (!me || pulling) return 0; pulling = true; fire();
    try {
      await authReady(); if (!auth.currentUser) throw Object.assign(new Error('লগইন সেশন নবায়ন দরকার'), { code: 'auth' });
      const snap = await wt(F.getDocs(F.collection(db, 'users', me.uid, 'mirror')), 45000); cnt('r', snap.size || 0);
      const docs = L._docs(), seen = new Set(); let n = 0;
      snap.forEach(d => { const x = d.data(); const k = x.p + '|' + x.i; seen.add(k); if (ST.pend[k]) return; try { (docs[x.p] ||= {})[x.i] = JSON.parse(x.d); n++; } catch (e) {} });
      if (replace) for (const p of Object.keys(docs)) { if (p === 'users' || p === 'config' || p === 'usernames') continue; for (const i of Object.keys(docs[p])) if (!seen.has(p + '|' + i) && !ST.pend[p + '|' + i]) delete docs[p][i]; }
      L._save(); L._notifyAll(); ST.pulled[me.uid] = Date.now(); ST.lastOk = Date.now(); ST.lastErr = ''; return n;
    } catch (e) { ST.lastErr = (e.message || 'ডেটা আনা যায়নি'); throw norm(e); }
    finally { pulling = false; fire(); }
  }

  // ---------- রাত ১২টার ব্যাকআপ (লেখা + সর্বোচ্চ ১টি count-যাচাই) ----------
  async function nightly() {
    if (!me || nightlyRunning) return; nightlyRunning = true; fire();
    try {
      let ok = await push(); if (!ok && Object.keys(ST.pend).length) return;
      await authReady(); const docs = L._docs(); let n = 0; const all = [];
      for (const p of Object.keys(docs)) { if (p === 'usernames' || p === 'config' || p === 'users') continue; for (const i of Object.keys(docs[p])) { n++; all.push(p + '|' + i); } }
      const c = await wt(F.getCountFromServer(F.collection(db, 'users', me.uid, 'mirror')), 30000); cnt('r', 1);
      const remote = c.data().count;
      if (remote !== n) { const now = Date.now(); all.forEach(k => { ST.pend[k] = now; }); saveST(); ok = await push(); if (!ok) return; }
      await wt(F.setDoc(F.doc(db, 'users', me.uid, 'syncmeta', 'state'), { n, ts: Date.now(), ver: 1 }), 20000); cnt('w', 1);
      ST.lastBackup = Date.now(); ST.lastBackupDay = today(); ST.lastOk = Date.now();
    } catch (e) { ST.lastErr = (e.message || 'ব্যাকআপ ব্যর্থ') + ' — ডেটা ফোনে নিরাপদ'; schedule(600000); }
    finally { nightlyRunning = false; fire(); }
  }
  function scheduleNightly() {
    clearTimeout(nightlyTimer); const d = new Date(); const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 5);
    nightlyTimer = setTimeout(() => { nightly(); scheduleNightly(); }, next - d);
    if (ST.lastBackupDay !== today()) setTimeout(() => { nightly(); }, 12000);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => { if (me) schedule(1500); });
    document.addEventListener('visibilitychange', () => { if (me && document.visibilityState === 'visible') schedule(2500); else if (me && Object.keys(ST.pend).length) push().catch(() => {}); });
  }

  const api = Object.assign(Object.create(L), {
    mode: 'hybrid',
    async init() { if (me) { migrateOld(me.uid); scheduleNightly(); schedule(5000); } },
    onAuth(cb) { authCbs.add(cb); cb(me ? { ...me } : null); return () => authCbs.delete(cb); },
    needsSetup: async () => {
      if (ST.setupDone) return false;
      try { await fb(); const s = await wt(F.getDoc(F.doc(db, 'config', 'super')), 15000); cnt('r', 1); if (s.exists()) { ST.setupDone = 1; saveST(); return false; } return true; } catch (e) { return false; }
    },
    async signupOpen() { return !ST.setupDone; },
    async getAppConfig() { return { signup: !ST.setupDone }; },
    async setAppConfig() {},
    login: wrap(async (id, pw) => {
      await fb(); const c = await Au.signInWithEmailAndPassword(auth, toEmail(id), pw); const u0 = c.user.uid;
      let prof = (rd(SESS, null) || {}).uid === u0 ? rd(SESS, {}).prof : null;
      if (!prof) { try { const s = await wt(F.getDoc(F.doc(db, 'users', u0)), 15000); cnt('r', 1); if (s.exists()) prof = s.data(); } catch (e) {} }
      prof ||= { name: (c.user.email || id).split('@')[0], username: String(id).toLowerCase(), role: 'super', active: true };
      if (prof.active === false) { await Au.signOut(auth); throw new Error('এই অ্যাকাউন্ট বন্ধ আছে'); }
      ST.setupDone = 1; setSession(u0, c.user.email, prof); fire(); emit({ ...me });
      if (!ST.pulled[u0]) pull().catch(e => { ST.lastErr = e.message; fire(); });
    }),
    verify: wrap(async pw => { if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('ইন্টারনেট ছাড়া পাসওয়ার্ড যাচাই করা যায় না — PIN বা ফিঙ্গারপ্রিন্ট ব্যবহার করুন'); await fb(); await Au.signInWithEmailAndPassword(auth, me.email || toEmail(me.username), pw); return true; }),
    logout: wrap(async () => { try { if (Object.keys(ST.pend).length) await wt(push(), 6000); } catch (e) {} me = null; wr(SESS, null); clearTimeout(timer); clearTimeout(nightlyTimer); try { if (auth) await Au.signOut(auth); } catch (e) {} emit(null); }),
    setupSuper: wrap(async (id, pw, name) => {
      await fb(); const c = await Au.createUserWithEmailAndPassword(auth, toEmail(id), pw); const u0 = c.user.uid; const b = F.writeBatch(db);
      const prof = { name, username: id.toLowerCase(), role: 'super', active: true, createdAt: Date.now() };
      b.set(F.doc(db, 'config', 'super'), { uid: u0 }); b.set(F.doc(db, 'config', 'app'), { signup: false }); b.set(F.doc(db, 'users', u0), prof); b.set(F.doc(db, 'usernames', id.toLowerCase()), { uid: u0, name });
      await wt(b.commit(), 30000); cnt('w', 4); ST.setupDone = 1; ST.pulled[u0] = Date.now(); setSession(u0, c.user.email, prof); fire(); emit({ ...me }); return u0;
    }),
    signup: wrap(async (id, pw, name) => {
      await fb(); const c = await Au.createUserWithEmailAndPassword(auth, toEmail(id), pw); const u0 = c.user.uid;
      const prof = { name, username: id.toLowerCase(), role: 'user', active: true, createdAt: Date.now() };
      await wt(F.setDoc(F.doc(db, 'users', u0), prof), 20000); cnt('w', 1); await F.setDoc(F.doc(db, 'usernames', id.toLowerCase()), { uid: u0, name }); ST.pulled[u0] = Date.now(); setSession(u0, c.user.email, prof); fire(); emit({ ...me }); return u0;
    }),
    async createUser() { throw new Error('অনলাইন মোডে এখন একটি অ্যাকাউন্ট সমর্থিত — নতুন ব্যবহারকারী যোগ করা যাবে না'); },
    changePassword: wrap(async (old, nw) => { await fb(); const u = auth.currentUser; if (!u) throw new Error('ইন্টারনেট সংযোগ দিয়ে আবার লগইন করুন'); await Au.reauthenticateWithCredential(u, Au.EmailAuthProvider.credential(u.email, old)); await Au.updatePassword(u, nw); }),
    changeEmail: wrap(async (pw, email) => { await fb(); const u = auth.currentUser; if (!u) throw new Error('ইন্টারনেট সংযোগ দিয়ে আবার লগইন করুন'); await Au.reauthenticateWithCredential(u, Au.EmailAuthProvider.credential(u.email, pw)); await Au.verifyBeforeUpdateEmail(u, String(email).trim().toLowerCase()); }),
    currentEmail: () => (typeof auth !== 'undefined' && auth && auth.currentUser && auth.currentUser.email) || '',
    resetEmail: wrap(async email => { await fb(); await Au.sendPasswordResetEmail(auth, email); }),
    // সিঙ্ক স্ট্যাটাস
    onSync(f) { subs.add(f); return () => subs.delete(f); },
    syncInfo() { if (ST.c.d !== today()) ST.c = { d: today(), r: 0, w: 0 }; return { pending: Object.keys(ST.pend).length, r: ST.c.r, w: ST.c.w, lastOk: ST.lastOk || 0, lastBackup: ST.lastBackup || 0, err: ST.lastErr || '', busy: pushing || pulling || nightlyRunning, authLost: !!ST.authLost, online: typeof navigator === 'undefined' || navigator.onLine !== false }; },
    async syncNow() { const ok = await push(); return ok; },
    async backupNow() { await nightly(); return !ST.lastErr; },
    restoreFromCloud: () => pull(true),
  });
  return api;
}
