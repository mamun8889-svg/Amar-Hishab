import { esc, starSvg } from './util.js';
import { DEFAULT_LOGO } from './logo.js';
export const DASH = [['chart', 'খাত অনুযায়ী চার্ট'], ['loan', 'ঋণ ও ধারের সারাংশ'], ['funds', 'ফান্ড ও ম্যানেজমেন্ট']];
export const ACCENTS = ['#ff5a1f', '#e5484d', '#d6336c', '#8e44ad', '#2f6fd6', '#0fa3b1', '#1d9d73', '#f0b400', '#a0522d', '#141210'];
export const DEF = { name: 'আমার হিসাব', uname: '', logo: '', accent: '', cInc: '', cExp: '', cLoan: '', cSav: '', fs: 1, balMode: 'month', debtF: [], hidF: [], mend: true, card: 'soft', bg: 'warm', dash: DASH.map(([id]) => ({ id, on: true })) };
export const P = { ...DEF };
const KEY = 'ah_prefs';
export function normalize(o) {
  const r = { ...DEF, ...(o || {}) }; const seen = new Set(); const d = [];
  (Array.isArray(r.dash) ? r.dash : []).forEach(x => { if (x && DASH.some(y => y[0] === x.id) && !seen.has(x.id)) { seen.add(x.id); d.push({ id: x.id, on: x.on !== false }); } });
  DASH.forEach(([id]) => { if (!seen.has(id)) d.push({ id, on: true }); });
  r.debtF = Array.isArray(r.debtF) ? r.debtF.map(String) : []; r.hidF = Array.isArray(r.hidF) ? r.hidF.map(String) : []; r.dash = d; r.fs = +r.fs || 1; r.balMode = r.balMode === 'cum' ? 'cum' : 'month'; r.mend = r.mend !== false; return r;
}
export function setPrefs(o) { Object.keys(P).forEach(k => delete P[k]); Object.assign(P, normalize(o)); }
export function loadLocal() { try { setPrefs(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { setPrefs({}); } }
export function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
const mix = c => `color-mix(in srgb,${c} 86%,#000)`;
export function applyPrefs() {
  const r = document.documentElement, s = r.style, set = (k, v) => v ? s.setProperty(k, v) : s.removeProperty(k);
  set('--acc', P.accent); set('--acc2', P.accent && mix(P.accent)); set('--gold', P.accent);
  set('--inc', P.cInc); set('--exp', P.cExp); set('--loan', P.cLoan); set('--sav', P.cSav);
  set('--zoom', P.fs !== 1 ? String(P.fs) : ''); r.dataset.card = P.card; r.dataset.bg = P.bg;
  document.title = P.name || DEF.name;
  const sp = document.querySelector('.splash'); if (sp) sp.innerHTML = logo(84);
}
export const appName = () => P.name || DEF.name;
export const logo = (n = 40) => (P.logo || DEFAULT_LOGO) ? `<img class="lg" src="${esc(P.logo || DEFAULT_LOGO)}" width="${n}" height="${n}" alt="">` : `<span class="lg" style="width:${n}px;height:${n}px">${starSvg(n, 'var(--acc)')}</span>`;
export const brandHtml = (size = 34) => `${logo(size)}<span class="bn">${esc(appName())}</span>`;
