/* أدوات الواجهة: أيقونات، إشعارات، نوافذ، تنسيق أرقام وتواريخ. */

const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M17 11a3.5 3.5 0 1 0 0-7"/><path d="M18 21c0-2.5 1-4.2 4-4.6"/>',
  bell: '<path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 3h16z"/><path d="M10 22h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  star: '<path d="m12 3 2.7 5.7 6.3.9-4.6 4.4 1.1 6.2-5.5-3-5.5 3 1.1-6.2L3 9.6l6.3-.9z"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  syringe: '<path d="m14 4 6 6M17 7l-9 9-4 1 1-4 9-9"/><path d="m8 13 3 3"/>',
  iv: '<path d="M9 3h6v4H9z"/><path d="M12 7v5"/><path d="M8 12h8l-1 8H9z"/>',
  bandage: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="1.6"/>',
  heart: '<path d="M12 20s-8-4.6-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.4-8 10-8 10z"/>',
  elder: '<circle cx="12" cy="6" r="3"/><path d="M9 21v-5l-2-4 3-2h4l3 2-2 4v5"/>',
  pulse: '<path d="M2 12h4l2-6 4 12 3-8 2 2h5"/>',
  moon: '<path d="M20 14a8 8 0 1 1-9-9 7 7 0 0 0 9 9z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  pin: '<path d="M12 22s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>',
  phone: '<path d="M6 3h4l2 5-2.5 1.5a12 12 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
  wallet: '<path d="M3 7h15a3 3 0 0 1 3 3v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7V6a2 2 0 0 1 2-2h11"/><circle cx="17" cy="13" r="1.2"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="m14 6 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  arrow: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
  sort: '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 9v5M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 17h12v4H6z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.5 10.5 7-4M8.5 13.5l7 4"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12h18"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  money: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.7c0 2.6-5 1.4-5 3.8 0 1.1 1 1.8 2.5 1.8s2.5-.5 2.5-1.5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V5a3 3 0 0 1 6 0v3"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>',
  badge: '<circle cx="12" cy="9" r="6"/><path d="m9 14-2 7 5-2 5 2-2-7"/>',
  flask: '<path d="M9 3h6M10 3v6L5 19a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-10V3"/><path d="M7.5 15h9"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  truck: '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 6.2A9.7 9.7 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3 3.6M6.2 7.8A17 17 0 0 0 2 12s3.5 6 10 6a9.8 9.8 0 0 0 3.4-.6"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  map: '<path d="M9 3 3 5v16l6-2 6 2 6-2V3l-6 2z"/><path d="M9 3v16M15 5v16"/>'
};

export function icon(name, cls = '') {
  const p = P[name] || P.info;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const nf = new Intl.NumberFormat('ar-EG');
/* تنسيق أرقام عربي بخط اليد — مش معتمد على ICU، فأرقامه عربية دايمًا */
function arFormat(v, decimals = 0) {
  const x = Number(v);
  if (!isFinite(x)) return '—';
  const neg = x < 0 ? '−' : ''; /* إشارة سالبة واحدة في كل الموقع */
  const fixed = Math.abs(x).toFixed(decimals);
  const [intPart, fracPart] = fixed.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return arDigits(neg + grouped) + (fracPart ? '٫' + arDigits(fracPart) : '');
}
export function money(n) { return `${arFormat(Math.round(n))} ج.م`; }
export function num(n) {
  const x = Number(n);
  const dec = Number.isInteger(x) ? 0 : (String(Math.abs(x)).split('.')[1] || '').length;
  return arFormat(x, Math.min(dec, 3));
}
export function arDigits(s) { return String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); }

/* جمع عربي صح: ١ مفرد، ٢ مثنى، ٣–١٠ جمع، ١١+ مفرد */
export function plural(n, [one, two, few, many]) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return few;
  return many;
}
/* عدّ عربي: ١ = الرقم + المفرد («١ تحويل»)، ٢ = المثنى لوحده («تحويلين»)، ٣+ = الرقم + الجمع */
export function countAr(n, forms) {
  if (n === 2) return plural(n, forms);
  const word = n === 1 ? plural(n, forms).replace(/\s+(واحد|واحدة)$/, '') : plural(n, forms);
  return arDigits(n) + ' ' + word;
}

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export function fmtDateY(d) {
  const x = new Date(d);
  return `${DAYS[x.getDay()]} ${arDigits(x.getDate())} ${MONTHS[x.getMonth()]} ${arDigits(x.getFullYear())}`;
}
export function fmtDate(d) {
  const x = new Date(d);
  return `${DAYS[x.getDay()]} ${arDigits(x.getDate())} ${MONTHS[x.getMonth()]}`;
}
export function fmtTime(d) {
  const x = new Date(d);
  let h = x.getHours(); const m = x.getMinutes();
  const ap = h < 12 ? 'ص' : 'م';
  h = h % 12 || 12;
  return `${arDigits(h)}:${arDigits(String(m).padStart(2, '0'))} ${ap}`;
}
export function fmtDateTime(d) { return `${fmtDate(d)} · ${fmtTime(d)}`; }
/* الوقت النسبي: دالة واحدة لكل الشاشات — ٠ النهاردة/الآن، ١ من/امبارح، ٢ مثنى، ٣–١٠ جمع، ١١+ مفرد منصوب */
const REL_UNITS = {
  minute: ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'],
  hour: ['ساعة', 'ساعتين', 'ساعات', 'ساعة'],
  day: ['يوم', 'يومين', 'أيام', 'يومًا']
};
export function relTime(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 60000;
  if (!isFinite(diff) || diff < 1) return 'الآن';
  const say = (n, unit) => {
    const f = REL_UNITS[unit];
    if (n <= 1) return unit === 'day' ? 'امبارح' : 'من ' + f[0];
    if (n === 2) return 'قبل ' + f[1];
    if (n <= 10) return 'قبل ' + arDigits(n) + ' ' + f[2];
    return 'قبل ' + arDigits(n) + ' ' + f[3];
  };
  if (diff < 60) return say(Math.round(diff), 'minute');
  if (diff < 1440) return say(Math.round(diff / 60), 'hour');
  return say(Math.round(diff / 1440), 'day');
}
export function dayKey(d) { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }

export function toast(msg, kind = '') {
  const root = document.getElementById('toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `${icon(kind === 'err' ? 'alert' : kind === 'ok' ? 'check' : 'info')}<span>${esc(msg)}</span>`;
  el.setAttribute('data-t', 'toast');
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; }, 2600);
  setTimeout(() => el.remove(), 3000);
}

export function openSheet({ title = '', body = '', footer = '', onMount, wide = false, testid = 'sheet' }) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="overlay" data-overlay><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" data-t="${testid}">
    <div class="sheet-handle"></div>
    <div class="sheet-head"><h3 class="h2">${esc(title)}</h3><button class="icon-btn" data-close-sheet aria-label="إغلاق">${icon('x')}</button></div>
    <div class="sheet-body">${body}</div>${footer ? `<div class="sheet-foot mt-2">${footer}</div>` : ''}
  </div></div>`;
  const overlay = root.firstElementChild;
  overlay.addEventListener('click', e => { if (e.target.closest('[data-close-sheet]') || e.target === overlay) closeSheet(); });
  document.body.style.overflow = 'hidden';
  if (onMount) onMount(overlay);
  /* التركيز: أول عنصر جوه النافذة، وEsc بيقفل، والرجوع للزرار اللي فتحها */
  lastFocus = document.activeElement;
  const sheetEl = overlay.querySelector('.sheet');
  if (sheetEl && !sheetEl.hasAttribute('tabindex')) sheetEl.setAttribute('tabindex', '-1');
  const first = overlay.querySelector('.sheet-body button:not([disabled]), .sheet-body a[href], .sheet-body input, .sheet-body select, .sheet-body textarea')
    || overlay.querySelector('.sheet-body [tabindex]:not([tabindex="-1"])')
    || sheetEl;
  if (first) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) {} }, 30);
  return overlay;
}
let lastFocus = null;
export function closeSheet() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  document.body.style.overflow = '';
  if (lastFocus && document.contains(lastFocus)) {
    try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  lastFocus = null;
}

export function confirmSheet({ title, text, okText = 'تأكيد', danger = false, onOk }) {
  openSheet({
    title, body: `<p class="sub" style="font-size:13.5px">${text}</p>`,
    footer: `<div class="row"><button class="btn ${danger ? 'btn-danger' : 'btn-primary'} grow" data-confirm-ok>${esc(okText)}</button>
      <button class="btn btn-outline" data-close-sheet>إلغاء</button></div>`,
    onMount(ov) {
      ov.querySelector('[data-confirm-ok]').addEventListener('click', () => { closeSheet(); onOk && onOk(); });
    }
  });
}

const STAR_PATH = 'm12 3 2.7 5.7 6.3.9-4.6 4.4 1.1 6.2-5.5-3-5.5 3 1.1-6.2L3 9.6l6.3-.9z';
export function stars(n, size = 13) {
  /* النجمة الأخيرة بتتملى بنسبة التقييم الفعلي (٤٫٩ = ٤ نجوم و٩٠٪ من الخامسة) */
  let out = '<span class="stars" aria-label="' + num(n) + ' من ٥">';
  for (let i = 1; i <= 5; i++) {
    const fill = Math.max(0, Math.min(1, n - (i - 1)));
    const pct = Math.round(fill * 100);
    out += `<span class="star" style="width:${size}px;height:${size}px">`
      + `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6"><path d="${STAR_PATH}"/></svg>`
      + (pct > 0 ? `<svg class="star-fill" viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" stroke="currentColor" stroke-width="1.6" style="clip-path:inset(0 ${100 - pct}% 0 0)"><path d="${STAR_PATH}"/></svg>` : '')
      + '</span>';
  }
  return out + '</span>';
}

export function avatar(nurse, size = '') {
  const initials = nurse.short ? nurse.short.slice(0, 2) : nurse.name.slice(0, 2);
  return `<div class="avatar ${size}" style="background:linear-gradient(140deg,${nurse.color},${shade(nurse.color, -22)})" aria-hidden="true">${esc(initials)}${nurse.status === 'now' ? '<i class="online"></i>' : ''}</div>`;
}
function shade(hex, pct) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + pct));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + pct));
  const b = Math.max(0, Math.min(255, (n & 255) + pct));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export function emptyState(ic, title, text, action = '') {
  return `<div class="empty"><div class="ic">${icon(ic)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
}
