// Google Drive সরাসরি ব্যাকআপ — OAuth ডিভাইস-কোড ফ্লো, স্কোপ drive.file (শুধু অ্যাপের নিজের ফাইল)
import { GCFG } from './gcfg.js';
import { openSheet, closeSheet, toast } from './ui.js';
import { esc } from './util.js';
const SC = 'https://www.googleapis.com/auth/drive.file', K = 'ah_gd', FOLDER = 'আমার হিসাব ব্যাকআপ', KEEP = 10;
const ld = () => { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } };
const sv = o => { try { o ? localStorage.setItem(K, JSON.stringify(o)) : localStorage.removeItem(K); } catch (e) {} };
export const gdReady = () => !!(GCFG.id && GCFG.secret);
export const gdOn = () => !!ld()?.rt;
export const gdExpired = () => { const s = ld(); return !!(s && !s.rt && s.expired); };
export const gdInfo = () => { const s = ld(); return s && s.rt ? { last: s.last || 0, email: s.email || '' } : null; };
const form = o => Object.entries(o).map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');
async function post(url, o) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form(o) });
  const j = await r.json().catch(() => ({})); j._ok = r.ok; return j;
}
async function token() {
  const s = ld(); if (!s?.rt) throw new Error('Drive সংযুক্ত নেই');
  if (s.at && s.exp > Date.now() + 60000) return s.at;
  const j = await post('https://oauth2.googleapis.com/token', { client_id: GCFG.id, client_secret: GCFG.secret, refresh_token: s.rt, grant_type: 'refresh_token' });
  if (!j._ok) { if (j.error === 'invalid_grant') { sv({ expired: 1, last: s.last || 0, fid: s.fid || '' }); throw new Error('Drive-এর অনুমতি মেয়াদোত্তীর্ণ — আবার সংযুক্ত করুন'); } throw new Error('টোকেন নবায়ন ব্যর্থ: ' + (j.error || '')); }
  s.at = j.access_token; s.exp = Date.now() + (j.expires_in || 3000) * 1000; sv(s); return s.at;
}
export function gdOff() { sv(null); }
// সংযোগ: কোড দেখায়, ব্যবহারকারী google.com/device-এ বসান, আমরা পোল করি
export function gdConnect(done) {
  if (!gdReady()) { toast('Drive ক্লায়েন্ট কনফিগার করা নেই'); return; }
  let stop = false;
  openSheet(`<h3>☁️ Google Drive সংযুক্ত করুন</h3><p class="msg" id="gdm">কোড আনা হচ্ছে…</p><div id="gdc"></div><button class="btn ghost" data-x>বন্ধ করুন</button>`, async sh => {
    const fin = () => { stop = true; };
    sh.querySelector('[data-x]').onclick = () => { fin(); closeSheet(); };
    document.getElementById('sheetRoot').querySelector('[data-close]').onclick = () => { fin(); closeSheet(); };
    const m = sh.querySelector('#gdm'), c = sh.querySelector('#gdc');
    try {
      const d = await post('https://oauth2.googleapis.com/device/code', { client_id: GCFG.id, scope: SC });
      if (!d._ok) throw new Error(d.error_description || d.error || 'কোড পাওয়া যায়নি');
      m.innerHTML = `১. নিচের লিংকে যান (বা ব্রাউজারে <b>google.com/device</b> খুলুন)<br>২. এই কোডটি বসান ও অনুমতি দিন:`;
      c.innerHTML = `<div class="gdcode" style="font:800 30px/1.4 monospace;letter-spacing:3px;text-align:center;margin:12px 0;user-select:all">${esc(d.user_code)}</div><a class="btn pri" style="display:block;text-align:center" href="${esc(d.verification_url || 'https://www.google.com/device')}" target="_blank" rel="noopener">google.com/device খুলুন</a><p class="sub" id="gdw" style="text-align:center">অনুমতির অপেক্ষায়…</p>`;
      let iv = (d.interval || 5) * 1000; const end = Date.now() + (d.expires_in || 600) * 1000;
      while (!stop && Date.now() < end) {
        await new Promise(r => setTimeout(r, iv)); if (stop) return;
        const t = await post('https://oauth2.googleapis.com/token', { client_id: GCFG.id, client_secret: GCFG.secret, device_code: d.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' });
        if (t._ok && t.refresh_token) { { const o = ld() || {}; sv({ rt: t.refresh_token, at: t.access_token, exp: Date.now() + (t.expires_in || 3000) * 1000, last: o.last || 0, fid: o.fid || '' }); } closeSheet(); toast('Google Drive সংযুক্ত হয়েছে ✓'); done && done(); return; }
        if (t.error === 'slow_down') iv += 5000; else if (t.error && t.error !== 'authorization_pending') throw new Error(t.error_description || t.error);
      }
      if (!stop) throw new Error('কোডের সময় শেষ — আবার চেষ্টা করুন');
    } catch (e) { m.textContent = 'ব্যর্থ: ' + (e.message || e) + (/fetch|Failed|network/i.test(String(e.message)) ? ' (ইন্টারনেট বা ব্রাউজার-নিষেধাজ্ঞা হতে পারে)' : ''); }
  });
}
async function api(path, opt = {}, at) {
  const r = await fetch('https://www.googleapis.com' + path, { ...opt, headers: { Authorization: 'Bearer ' + at, ...(opt.headers || {}) } });
  if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error('Drive ' + r.status + ' ' + t.slice(0, 120)); }
  return r.status === 204 ? null : r.json();
}
async function folder(at) {
  const s = ld();
  if (s.fid) { try { const f = await api('/drive/v3/files/' + s.fid + '?fields=id,trashed', {}, at); if (f && !f.trashed) return s.fid; } catch (e) {} }
  const f = await api('/drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) }, at);
  const s2 = ld(); s2.fid = f.id; sv(s2); return f.id;
}
export async function gdUpload(name, text) {
  const at = await token(), fid = await folder(at), bd = 'ahb' + Date.now();
  const body = `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [fid] })}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${bd}--`;
  await api('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body }, at);
  const s = ld(); s.last = Date.now(); sv(s);
  try { // পুরনো ব্যাকআপ ছাঁটাই — সর্বশেষ KEEP টি রাখা
    const l = await api('/drive/v3/files?' + form({ q: `'${fid}' in parents and trashed=false`, orderBy: 'createdTime desc', pageSize: 100, fields: 'files(id)' }), {}, at);
    for (const f of (l.files || []).slice(KEEP)) await api('/drive/v3/files/' + f.id, { method: 'DELETE' }, at);
  } catch (e) {}
  return true;
}
