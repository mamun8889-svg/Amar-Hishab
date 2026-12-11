import { esc, num, toBn, MONTHS, pad, todayStr } from './util.js';
const root = () => document.getElementById('sheetRoot');
export function tickFx() { try { const d = document.createElement('div'); d.className = 'tickfx'; d.innerHTML = '<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/><path d="M15 27l8 8 15-17"/></svg>'; document.body.appendChild(d); setTimeout(() => d.remove(), 900); } catch (e) {} }
export function toast(msg, ms = 2800) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
export function closeSheet() { const r = root(); r.classList.remove('open'); setTimeout(() => { if (!r.classList.contains('open')) r.innerHTML = ''; }, 220); }
export function openSheet(html, mount) {
  const r = root();
  r.innerHTML = `<div class="scrim" data-close></div><div class="sheet" role="dialog" aria-modal="true"><i class="grab"></i>${html}</div>`;
  requestAnimationFrame(() => r.classList.add('open'));
  r.querySelector('[data-close]').onclick = closeSheet;
  if (mount) mount(r.querySelector('.sheet'));
}
const opt = (o, val) => { const v = o && o.v !== undefined ? o.v : o, l = o && o.l !== undefined ? o.l : o; return `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(l)}</option>`; };
const PAL = ['#ff5a1f', '#2f6fd6', '#141210', '#f0b400', '#e5484d', '#1d9d73', '#0fa3b1', '#a0522d', '#ff8a4c', '#8e44ad', '#d6336c', '#6f675c'];
const hue = s => { let x = 0; for (const ch of String(s)) x = (x * 31 + ch.codePointAt(0)) >>> 0; return PAL[x % PAL.length]; };
function fieldHtml(f, v) {
  const val = f.val ?? v[f.k] ?? ''; const id = 'f_' + f.k; const lab = f.label ? `<label for="${id}">${esc(f.label)}</label>` : '';
  if (f.type === 'note') return `<div class="fnote">${f.html}</div>`;
  if (f.type === 'mgrid') { const yr = +(v['_y' + f.k] || (val || todayStr()).slice(0, 4)), cm = todayStr().slice(0, 7), MS = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']; return `${lab}<input type="hidden" id="${id}" value="${esc(val)}"><div class="mgrid" data-mg="${f.k}" data-yr="${yr}"><div class="mgy"><button type="button" data-yd="-1" aria-label="আগের বছর">‹</button><b>${toBn(yr)}</b><button type="button" data-yd="1" aria-label="পরের বছর">›</button></div><div class="mgm">${MS.map((n, i) => { const mv = yr + '-' + pad(i + 1), mk = (f.marks || {})[mv]; return `<button type="button" data-mv="${mv}" class="${mv === val ? 'on' : ''}${mv === cm ? ' now' : ''}${mk ? ' ' + mk : ''}">${n}</button>`; }).join('')}</div></div>`; }
  if (f.type === 'cats') return `${lab}<input type="hidden" id="${id}" value="${esc(val)}"><div class="cgrid" data-cats>${f.options.filter(o => o.v !== '').map(o => `<button type="button" class="cg${o.v === val ? ' on' : ''}" data-cv="${esc(o.v)}"><span class="cic" style="background:${o.c || hue(o.v)}">${esc(o.e || [...String(o.l).trim()][0] || '•')}</span><span>${esc(o.l)}</span></button>`).join('')}</div>`;
  if (f.type === 'datep') return `${lab}<input type="hidden" id="${id}" value="${esc(val)}"><button type="button" class="dline" data-datep="${id}"><b>${val ? esc(dateText(val)) : 'ঠিক করা নেই'}</b><em>${val ? 'পরিবর্তন' : 'বাছুন'}</em></button>${f.opt && val ? `<button type="button" class="dclr" data-dclr="${id}">× তারিখ মুছুন</button>` : ''}`;
  if (f.type === 'photo') return `<div class="phf">${lab || '<label>বিলের ছবি</label>'}<input type="hidden" id="${id}" value="${esc(val)}"><div class="phw" data-photo="${id}" data-has="${f.has ? 1 : 0}"></div></div>`;
  if (f.type === 'fill') return `<div class="fillrow" data-fill="${esc(f.target)}">${f.options.map(e => `<button type="button"${/[\p{L}\p{N}]/u.test(String(Array.isArray(e) ? e[1] : e)) ? ' class="tx"' : ''} data-e="${esc(Array.isArray(e) ? e[0] : e)}">${esc(Array.isArray(e) ? e[1] : e)}</button>`).join('')}</div>`;
  if (f.type === 'swatch') return `${lab}<input type="hidden" id="${id}" value="${esc(val)}"><div class="swrow" data-sw>${f.options.map(c => `<button type="button" data-c="${c}" class="${c === val ? 'on' : ''}" style="background:${c}" aria-label="রং"></button>`).join('')}<label class="swc" title="নিজের পছন্দের রং">🎨<input type="color" value="${/^#[0-9a-f]{6}$/i.test(val) ? val : '#ff5a1f'}"></label></div>`;
  if (f.type === 'money' && f.big) return `<div class="amtf"><span>৳</span><input id="${id}" type="text" inputmode="decimal" autocomplete="off" placeholder="${esc(f.ph || '০')}" value="${esc(val)}" aria-label="${esc(f.label || '')}"></div><div class="qamt" data-qamt="${id}">${[100, 500, 1000, 5000].map(n => `<button type="button" data-n="${n}">+${n.toLocaleString('bn-BD')}</button>`).join('')}</div>`;
  if (f.type === 'seg') return `${lab}<div class="seg" data-seg="${f.k}">${f.options.map(o => `<button type="button" data-v="${esc(o.v)}" class="${o.v === val ? 'on' : ''}">${esc(o.l)}</button>`).join('')}</div>${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}`;
  if (f.type === 'select') return `${lab}<select id="${id}"${f.redraw ? ' data-rd' : ''}>${f.options.map(o => opt(o, val)).join('')}</select>`;
  if (f.type === 'textarea') return `${lab}<textarea id="${id}" rows="${f.rows || 4}" placeholder="${esc(f.ph || '')}">${esc(val)}</textarea>${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}`;
  if (f.type === 'time') return `${lab}<input id="${id}" type="time" value="${esc(val)}">`;
  if (f.type === 'date') return `${lab}<input id="${id}" type="date" value="${esc(val)}">`;
  const mode = f.type === 'money' ? 'decimal' : f.type === 'tel' ? 'tel' : 'text';
  return `${lab}<input id="${id}" class="${f.cls || ''}" type="${f.type === 'password' ? 'password' : 'text'}" inputmode="${mode}" autocomplete="${f.type === 'password' ? 'new-password' : 'off'}" autocapitalize="off" placeholder="${esc(f.ph || '')}" value="${esc(val)}">${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}`;
}
// fields: (vals)=>[{k,label,type,options,req,ph,hint}]
export function formSheet({ title, fields, values = {}, onSave, onDelete, delMsg = 'এই এন্ট্রি মুছে ফেলবেন? এটি ফেরানো যাবে না।', saveLabel = 'সংরক্ষণ করুন', zeroOk = false, advOpen = false, advLabel = 'আরও তথ্য (আইটেম, নোট, তারিখ, অ্যাকাউন্ট)', ctxTabs = null }) {
  let cur = { ...values };
  const collect = (sh, fs) => { const o = { ...cur }; fs.forEach(f => { if (f.type === 'seg' || f.type === 'fill' || f.type === 'note') return; const el = sh.querySelector('#f_' + f.k); if (el) o[f.k] = el.value; }); return o; };
  const draw = sh => {
    if (ctxTabs && !sh._ct) { sh._ct = 1; sh.addEventListener('click', e => { const b = e.target.closest('[data-ctab]'); if (!b || b.classList.contains('on')) return; closeSheet(); setTimeout(() => ctxTabs.pick(b.dataset.ctab), 80); }); }
    let fs = fields(cur); fs = [...fs.filter(f => !f.adv), ...fs.filter(f => f.adv)];
    sh.innerHTML = `<i class="grab"></i>${ctxTabs ? `<div class="ctxh" style="${ctxTabs.color ? `--fc:${esc(ctxTabs.color)}` : ''}"><span class="ctxi">${ctxTabs.icon || ''}</span><h3>${esc(ctxTabs.name)}</h3></div><div class="ctxt" role="tablist" style="--n:${ctxTabs.items.length};${ctxTabs.color ? `--fc:${esc(ctxTabs.color)}` : ''}">${ctxTabs.items.map(([v, l]) => `<button type="button" role="tab" data-ctab="${v}" class="${v === ctxTabs.cur ? 'on' : ''}">${l}</button>`).join('')}</div>` : `<h3>${esc(title)}</h3>`}<form novalidate>${(() => { let o = '', open = false; fs.forEach(f => { if (f.adv && !open) { o += `<details class="adv"${advOpen ? ' open' : ''}><summary>${esc(advLabel)}</summary>`; open = true; } if (!f.adv && open) { o += '</details>'; open = false; } o += fieldHtml(f, cur); }); return o + (open ? '</details>' : ''); })()}<p class="err" role="alert"></p><button class="btn pri" type="submit">${esc(saveLabel)}</button>${onDelete ? '<button class="btn ghost danger" type="button" data-del>মুছে ফেলুন</button>' : ''}<button class="btn ghost" type="button" data-close2>বাতিল</button></form>`;
    sh.querySelectorAll('[data-seg]').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; cur = collect(sh, fs); cur[g.dataset.seg] = b.dataset.v; draw(sh); });
    sh.querySelectorAll('[data-mg]').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; cur = collect(sh, fs); cur._noFocus = true; if (b.dataset.yd) cur['_y' + g.dataset.mg] = +g.dataset.yr + +b.dataset.yd; else if (b.dataset.mv) cur[g.dataset.mg] = b.dataset.mv; draw(sh); });
    sh.querySelectorAll('select[data-rd]').forEach(x => x.onchange = () => { cur = collect(sh, fs); draw(sh); });
    sh.querySelectorAll('[data-setf]').forEach(b => b.onclick = () => { cur = collect(sh, fs); cur._noFocus = true; cur[b.dataset.setf] = b.dataset.val; draw(sh); });
    sh.querySelectorAll('[data-cats]').forEach(g => g.onclick = e => { const b = e.target.closest('.cg'); if (!b) return; const inp = g.previousElementSibling; const was = b.classList.contains('on'); g.querySelectorAll('.cg').forEach(x => x.classList.remove('on')); if (!was) b.classList.add('on'); inp.value = was ? '' : b.dataset.cv; });
    sh.querySelectorAll('[data-datep]').forEach(b => b.onclick = () => { const inp = sh.querySelector('#' + b.dataset.datep); pickDate(inp.value || todayStr(), v => { inp.value = v; b.querySelector('b').textContent = dateText(v); b.querySelector('em').textContent = 'পরিবর্তন'; }); });
    sh.querySelectorAll('[data-dclr]').forEach(b => b.onclick = () => { const id = b.dataset.dclr, inp = sh.querySelector('#' + id), d = sh.querySelector('[data-datep="' + id + '"]'); inp.value = ''; d.querySelector('b').textContent = 'ঠিক করা নেই'; d.querySelector('em').textContent = 'বাছুন'; b.remove(); });
    sh.querySelectorAll('[data-photo]').forEach(box => initPhoto(box, sh.querySelector('#' + box.dataset.photo), fs.find(x => 'f_' + x.k === box.dataset.photo)));
    sh.querySelectorAll('[data-qamt]').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = sh.querySelector('#' + g.dataset.qamt); if (!t) return; const cur = parseFloat(String(t.value).replace(/[^\d.]/g, '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d))) || 0; t.value = String(cur + +b.dataset.n); t.dispatchEvent(new Event('input')); });
    sh.querySelectorAll('[data-fill]').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = sh.querySelector('#f_' + g.dataset.fill); if (t) { t.value = b.dataset.e; t.dispatchEvent(new Event('input')); } });
    sh.querySelectorAll('[data-sw]').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; g.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); g.previousElementSibling.value = b.dataset.c; });
    sh.querySelectorAll('[data-sw] .swc input').forEach(i => i.oninput = () => { const g = i.closest('[data-sw]'); g.querySelectorAll('button').forEach(x => x.classList.remove('on')); g.previousElementSibling.value = i.value; });
    sh.querySelector('[data-close2]').onclick = closeSheet;
    if (onDelete) sh.querySelector('[data-del]').onclick = async () => { if (await confirmSheet(delMsg, 'মুছে ফেলুন', true)) { try { await onDelete(); closeSheet(); } catch (e) { toast(e.message); } } };
    sh.querySelector('form').onsubmit = async ev => {
      ev.preventDefault(); const err = sh.querySelector('.err'); const o = collect(sh, fs); err.textContent = '';
      for (const f of fs) {
        if (f.type === 'seg' || f.type === 'fill' || f.type === 'note') continue;
        const raw = String(o[f.k] ?? '').trim();
        if (f.type === 'money') { const n = num(raw); if (raw === '' ? f.req : isNaN(n)) { err.textContent = `${f.label} সঠিকভাবে লিখুন`; return; } if (!isNaN(n) && (n < 0 || (n === 0 && !zeroOk && f.req))) { err.textContent = `${f.label} শূন্যের বেশি হতে হবে`; return; } o[f.k] = isNaN(n) ? 0 : n; }
        else { o[f.k] = raw; if (f.req && !raw) { err.textContent = `${f.label} দিন`; return; } }
      }
      const b = sh.querySelector('.btn.pri'); b.disabled = true; b.textContent = 'সংরক্ষণ হচ্ছে…';
      try { await onSave(o); closeSheet(); tickFx(); } catch (e) { err.textContent = e.message || 'সংরক্ষণ হয়নি'; b.disabled = false; b.textContent = saveLabel; }
    };
    const first = sh.querySelector('input:not([type=date]):not([type=hidden]),textarea'); if (first && !cur._noFocus && !values.id) first.focus({ preventScroll: true });
  };
  openSheet('', sh => draw(sh));
}
// ---------- বিলের ছবি ----------
export function compressImage(file, edge = 1280) { return new Promise((res, rej) => { const url = URL.createObjectURL(file), im = new Image(); im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('ছবিটি পড়া যায়নি')); }; im.onload = () => { URL.revokeObjectURL(url); let w = im.naturalWidth, h = im.naturalHeight, sc = Math.min(1, edge / Math.max(w, h)), out = ''; for (let i = 0; i < 5; i++) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc)); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); out = cv.toDataURL('image/jpeg', i < 2 ? .72 : .6); if (out.length < 420000) break; sc *= .78; } out.length < 700000 ? res(out) : rej(new Error('ছবিটি অনেক বড়')); }; im.src = url; }); }
export function viewPhoto(src, title = 'বিলের ছবি') { openSheet(`<h3>📎 ${esc(title)}</h3><img class="phbig" src="${src}" alt=""><button class="btn ghost wide" id="phx">বন্ধ করুন</button>`, sh => { sh.querySelector('#phx').onclick = closeSheet; }); }
function initPhoto(box, inp, f) {
  const pick = cap => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cap) i.setAttribute('capture', 'environment'); i.onchange = async () => { const fl = i.files && i.files[0]; if (!fl) return; box.innerHTML = '<div class="phl">ছবি প্রস্তুত হচ্ছে…</div>'; try { inp.value = await compressImage(fl); } catch (e) { toast(e.message); } render(); }; i.click(); };
  const render = async () => { const v = inp.value; let src = '';
    if (v.startsWith('data:')) src = v; else if (v === '' && box.dataset.has === '1' && f && f.load) { box.innerHTML = '<div class="phl">ছবি লোড হচ্ছে…</div>'; try { src = await f.load(); } catch (e) {} if (!src) box.dataset.has = '0'; }
    box.innerHTML = src ? `<img class="phi" src="${src}" alt=""><div class="phb"><button type="button" data-ph="gal">🖼 বদলান</button><button type="button" data-ph="del">🗑 সরান</button></div>` : `<div class="phb"><button type="button" data-ph="cam"><svg viewBox="0 0 24 24"><path d="M4 8h3l1.5-2h7L17 8h3v11H4zM12 17a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z"/></svg>ছবি তুলুন</button><button type="button" data-ph="gal"><svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01"/></svg>গ্যালারি থেকে</button></div>`;
    const im = box.querySelector('img'); if (im) im.onclick = () => viewPhoto(src);
    box.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { const a = b.dataset.ph; if (a === 'del') { inp.value = '__del'; box.dataset.has = '0'; render(); } else pick(a === 'cam'); }); };
  render(); }
export function confirmSheet(msg, ok = 'হ্যাঁ', danger = false) {
  return new Promise(res => {
    openSheet(`<h3>নিশ্চিত করুন</h3><p class="msg">${esc(msg)}</p><button class="btn ${danger ? 'danger-fill' : 'pri'}" data-ok>${esc(ok)}</button><button class="btn ghost" data-no>বাতিল</button>`, sh => {
      sh.querySelector('[data-ok]').onclick = () => { res(true); closeSheet(); };
      sh.querySelector('[data-no]').onclick = () => { res(false); closeSheet(); };
      document.getElementById('sheetRoot').querySelector('[data-close]').onclick = () => { res(false); closeSheet(); };
    });
  });
}
export function menuSheet(title, items) {
  openSheet(`<h3>${esc(title)}</h3>${items.map((it, i) => `<button class="btn ghost menu" data-i="${i}">${esc(it.l)}</button>`).join('')}`, sh => sh.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { closeSheet(); items[b.dataset.i].f(); }));
}

const WDN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const WDS = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র'];
const parseD = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
const dow = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
export function dateText(s) {
  const p = parseD(s); if (!p) return 'তারিখ বাছুন';
  const t = s === todayStr();
  return (t ? 'আজ · ' : '') + WDN[dow(p.y, p.m, p.d)] + ', ' + toBn(p.d) + ' ' + MONTHS[p.m - 1] + ' ' + toBn(p.y);
}
export function pickDate(cur, cb) {
  const p0 = parseD(cur) || parseD(todayStr()); let vy = p0.y, vm = p0.m, sel = cur && parseD(cur) ? cur : todayStr(), mode = 'days', yb = p0.y - 5;
  const w = document.createElement('div'); w.className = 'calwrap'; document.body.appendChild(w);
  const close = () => w.remove();
  const draw = () => {
    let body = '';
    if (mode === 'days') {
      const first = (dow(vy, vm, 1) + 1) % 7, n = new Date(Date.UTC(vy, vm, 0)).getUTCDate(); const td = todayStr();
      let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
      for (let d = 1; d <= n; d++) { const ds = `${vy}-${pad(vm)}-${pad(d)}`; cells += `<button type="button" data-d="${ds}" class="${ds === sel ? 'on' : ds === td ? 'td' : ''}">${toBn(d)}</button>`; }
      body = `<div class="wd">${WDS.map(x => `<span>${x}</span>`).join('')}</div><div class="dg">${cells}</div>`;
    } else if (mode === 'months') body = `<div class="gr">${MONTHS.map((m, i) => `<button type="button" data-m="${i + 1}" class="${i + 1 === vm ? 'on' : ''}">${m}</button>`).join('')}</div>`;
    else body = `<div class="gr">${Array.from({ length: 12 }, (_, i) => yb + i).map(y => `<button type="button" data-y="${y}" class="${y === vy ? 'on' : ''}">${toBn(y)}</button>`).join('')}</div>`;
    const title = mode === 'days' ? MONTHS[vm - 1] + ' ' + toBn(vy) + ' ▾' : mode === 'months' ? toBn(vy) + ' ▾' : toBn(yb) + ' – ' + toBn(yb + 11);
    w.innerHTML = `<div class="calscrim"></div><div class="cal" role="dialog" aria-label="তারিখ বাছুন"><p class="sel">${esc(dateText(sel))}</p><div class="ch"><button type="button" class="ct" data-t>${title}</button><button type="button" class="cn" data-n="-1" aria-label="আগে">‹</button><button type="button" class="cn" data-n="1" aria-label="পরে">›</button></div>${body}<div class="cf"><button type="button" data-today>আজ</button><i></i><button type="button" data-x>বাতিল</button><button type="button" data-ok>ঠিক আছে</button></div></div>`;
  };
  w.onclick = e => {
    const b = e.target.closest('button');
    if (e.target.classList.contains('calscrim')) return close();
    if (!b) return;
    if (b.dataset.d) { sel = b.dataset.d; return draw(); }
    if (b.dataset.m) { vm = +b.dataset.m; mode = 'days'; return draw(); }
    if (b.dataset.y) { vy = +b.dataset.y; mode = 'months'; return draw(); }
    if (b.dataset.n !== undefined) { const n = +b.dataset.n; if (mode === 'days') { vm += n; if (vm > 12) { vm = 1; vy++; } if (vm < 1) { vm = 12; vy--; } } else if (mode === 'months') vy += n; else yb += 12 * n; return draw(); }
    if (b.hasAttribute('data-t')) { mode = mode === 'days' ? 'months' : mode === 'months' ? 'years' : 'days'; if (mode === 'years') yb = vy - 5; return draw(); }
    if (b.hasAttribute('data-today')) { sel = todayStr(); const p = parseD(sel); vy = p.y; vm = p.m; mode = 'days'; return draw(); }
    if (b.hasAttribute('data-x')) return close();
    if (b.hasAttribute('data-ok')) { close(); cb(sel); }
  };
  draw();
}
