/* Nurse — التطبيق: الهيكل، التوجيه، والأحداث. */
import { BRAND, SERVICES, NURSES, ALL_AREAS, GOVERNORATES, CATEGORIES, PROMOS, CANCEL_FEE_PCT } from './data.js';
import * as S from './store.js';
import * as D from './draft.js';
import { icon, esc, money, arDigits, toast, openSheet, closeSheet, confirmSheet, fmtDate, fmtTime, plural, countAr } from './ui.js';
import * as P from './views_patient.js';
import * as LG from './views_login.js';
import { landing } from './views_landing.js';

let _N = null, _AD = null, _M = null, _A = null, _B = null, _T = null;
const nurseV = () => (_N || (_N = import('./views_nurse.js')));
const adminV = () => (_AD || (_AD = import('./views_admin.js')));
const moreV = () => (_M || (_M = import('./views_patient_more.js')));
const accV = () => (_A || (_A = import('./views_account.js')));
const bookV = () => (_B || (_B = import('./views_booking.js')));
const toolsV = () => (_T || (_T = import('./views_tools.js')));

const $ = (s, r = document) => r.querySelector(s);
const app = document.getElementById('app');
const state = S.state;

/* ---------- التوجيه ---------- */
function parseHash() {
  const raw = (location.hash || '#/').replace(/^#/, '');
  const [path, qs] = raw.split('?');
  const query = {};
  new URLSearchParams(qs || '').forEach((v, k) => { query[k] = v; });
  const parts = path.split('/').filter(Boolean);
  return { parts, query, path };
}

/* فتح رابط مباشر بجلسة مريض تجريبية: ?demo=patient#/tools */
if (new URLSearchParams(location.search).get('demo') === 'patient' && !S.session()) {
  S.setSession('patient', 'demo@nurse.local');
}

async function route() {
  const { parts, query } = parseHash();
  const p0 = parts[0] || '';
  let view = '';
  let nav = '';

  if (p0 === 'welcome') { view = landing(); nav = ''; }
  else if (p0 === 'login') { view = LG.login(state.uiLoginError || ''); nav = ''; }
  else if (!p0) { view = P.home(); nav = 'home'; }
  else if (p0 === 'services') { view = P.services(null, query); nav = 'services'; }
  else if (p0 === 'service') { view = P.serviceDetail(parts[1]); nav = 'services'; }
  else if (p0 === 'nurses') { view = P.nurses(null, query); nav = 'services'; }
  else if (p0 === 'book') { const B = await bookV(); view = B.booking({ id: parts[1] }, query); nav = 'services'; }
  else if (p0 === 'record') { view = P.record(parts.slice(1), query); nav = 'account'; }
  else if (p0 === 'orders') { view = P.orders(); nav = 'orders'; }
  else if (p0 === 'track') { view = P.track(parts[1]); nav = 'orders'; }
  else if (p0 === 'rate') { const M = await moreV(); view = M.rate(parts[1]); nav = 'orders'; }
  else if (p0 === 'receipt') { const M = await moreV(); view = M.receipt(parts[1]); nav = 'orders'; }
  else if (p0 === 'report') { const M = await moreV(); view = M.report(parts[1]); nav = 'orders'; }
  else if (p0 === 'tools') { const T = await toolsV(); view = T.tools(); nav = 'account'; setTimeout(() => { try { T.wireTools(); } catch (e) { } }, 0); }
  else if (p0 === 'help') { const M = await moreV(); view = M.help(); nav = 'account'; }
  else if (p0 === 'about') { const A = await accV(); view = A.about(); nav = 'account'; }
  else if (p0 === 'notifications') { const M = await moreV(); const sr = (S.session() || {}).role; view = M.notifications(sr === 'nurse' ? 'nurse' : sr === 'admin' ? 'admin' : 'patient'); nav = ''; }
  else if (p0 === 'account') {
    const A = await accV();
    const sub = parts[1] || '';
    view = sub === 'addresses' ? A.addresses() : sub === 'family' ? A.family() : sub === 'payments' ? A.payments()
      : sub === 'notifications' ? A.notifSettings() : sub === 'privacy' ? A.privacy() : A.account();
    nav = 'account';
  }
  else if (p0 === 'nurse-join') { const N = await nurseV(); view = N.joinForm(); nav = ''; }
  else if (p0 === 'nurse') {
    const N = await nurseV();
    const sub = parts[1] || '';
    if (!sub) { view = N.nurseHome(); nav = 'nurse'; }
    else if (sub === 'requests') { view = N.nurseRequests(); nav = 'nurse-req'; }
    else if (sub === 'schedule') { view = N.nurseSchedule(); nav = 'nurse'; }
    else if (sub === 'earnings') { view = N.nurseEarnings(); nav = 'nurse-money'; }
    else if (sub === 'profile') { view = N.nurseProfile(); nav = 'nurse-profile'; }
    else if (sub === 'pricing') { view = N.nursePricing(); nav = 'nurse-profile'; }
    else if (sub === 'coverage') { view = N.nurseCoverage(); nav = 'nurse-profile'; }
    else if (sub === 'docs') { view = N.nurseDocs(); nav = 'nurse-profile'; }
    else if (sub === 'disputes') { view = N.nurseDisputes(); nav = 'nurse-disputes'; }
    else if (sub === 'settings') { const A = await accV(); view = A.notifSettings('nurse'); nav = 'nurse-settings'; }
    else if (sub === 'visit') { view = N.nurseVisit(parts[2]); nav = 'nurse'; }
    else if (/^n\d+$/.test(sub)) { view = P.nurseProfile(sub); nav = 'services'; }
    else { view = N.nurseHome(); nav = 'nurse'; }
  }
  else if (p0 === 'admin') {
    const AD = await adminV();
    const sub = parts[1] || '';
    view = sub === 'approvals' ? AD.adminApprovals() : sub === 'bookings' ? AD.adminBookings()
      : sub === 'disputes' ? AD.adminDisputes() : sub === 'payouts' ? AD.adminPayouts()
      : sub === 'catalogue' ? AD.adminCatalogue() : sub === 'promos' ? AD.adminPromos()
      : sub === 'areas' ? AD.adminAreas() : sub === 'settings' ? AD.adminSettings()
      : sub === 'reports' ? AD.adminReports() : sub === 'audit' ? AD.adminAudit()
      : sub === 'notifications' ? (await accV()).notifSettings('admin') : AD.adminHome();
    nav = 'admin';
  }
  else if (/^n\d+$/.test(p0)) { view = P.nurseProfile(p0); nav = 'services'; }
  else { view = notFound(); nav = ''; }

  return { html: view, nav };
}

function notFound() {
  return `<div class="empty" style="padding-top:60px"><div class="ic">${icon('search')}</div><h3>الصفحة مش موجودة</h3>
    <p>الرابط ده مش متاح. ارجع للرئيسية.</p><a class="btn btn-primary btn-sm mt-2" href="#/">الرئيسية</a></div>`;
}

/* ---------- الهيكل ---------- */
const TABS = {
  patient: [['#/', 'home', 'الرئيسية'], ['#/services', 'grid', 'الخدمات'], ['#/orders', 'bag', 'حجوزاتي'], ['#/account', 'user', 'حسابي']],
  nurse: [['#/nurse', 'home', 'لوحتي'], ['#/nurse/requests', 'bell', 'الطلبات'], ['#/nurse/schedule', 'calendar', 'الجدول'], ['#/nurse/earnings', 'wallet', 'الأرباح'], ['#/nurse/profile', 'user', 'ملفي']],
  admin: [['#/admin', 'chart', 'نظرة'], ['#/admin/approvals', 'badge', 'موافقات'], ['#/admin/bookings', 'doc', 'حجوزات'], ['#/admin/settings', 'settings', 'إعدادات']]
};

function roleOf() {
  const { parts } = parseHash();
  if (parts[0] === 'admin') return 'admin';
  if (parts[0] === 'nurse' || parts[0] === 'nurse-join') return 'nurse';
  return 'patient';
}

function shell(navKey, body) {
  const p0shell = parseHash().parts[0] || '';
  const onLoginPage = ['login', 'welcome'].includes(p0shell);
  const isWelcome = p0shell === 'welcome';
  const area = ALL_AREAS.find(a => a.id === state.areaId) || ALL_AREAS[0];
  const unread = S.unreadCount();
  const role = roleOf();
  const tabs = TABS[role];
  const roleName = { patient: 'مريض', nurse: 'ممرض', admin: 'إدارة' }[role];
  return `
  ${state.ribbonHidden ? '' : `<div class="demo-ribbon" data-t="demo-ribbon"><span class="dot"></span><span class="rb-text"><b>نسخة عرض تجريبية</b> — الأسماء توضيحية، والأرقام محسوبة من سجلات تجريبية، ومفيش أي مدفوعات حقيقية.</span>${isWelcome ? '' : `<button class="ribbon-x" data-act="hideRibbon" aria-label="إخفاء التنبيه" data-t="ribbon-x">${icon('x')}</button>`}</div>`}
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="#/" aria-label="Nurse الرئيسية" data-t="brand">
        <span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13h4l2-6 3 11 2-5h5"/></svg></span>
        <span><span class="brand-name">Nurse</span><span class="brand-sub">تمريض منزلي</span></span>
      </a>
      <div class="topbar-spacer"></div>
      ${onLoginPage ? '' : `<button class="pill-btn area-pill" data-act="pickArea" data-t="area-btn">${icon('pin')} <span>${esc(area.ar)}</span></button>
      <a class="icon-btn" href="#/notifications" aria-label="الإشعارات" data-t="bell">${icon('bell')}${unread ? '<i class="badge-dot"></i>' : ''}</a>
      <button class="icon-btn theme-btn" data-act="theme" aria-label="تبديل المظهر" data-t="theme">${icon(state.theme === 'dark' ? 'sun' : 'moon')}</button>
      <button class="pill-btn role-btn" data-act="roleSheet" data-t="role-btn">${icon('user')} <span class="role">${roleName}</span></button>
      <button class="icon-btn menu-btn" data-act="menu" aria-label="القائمة" aria-expanded="false" data-t="menu-btn">${icon('menu')}</button>`}
    </div>
  </header>
  <main class="main" id="view" tabindex="-1">${body}</main>
  <nav class="tabbar" aria-label="التنقل">
    <div class="tabbar-inner">
      ${tabs.map(([href, ic, label]) => {
        const key = href === '#/' ? 'home' : href.replace('#/', '').split('/')[0] + (href.split('/')[2] ? '-' + href.split('/')[2] : '');
        const active = navKey === key || (navKey === 'orders' && href === '#/orders');
        return `<a class="tab" href="${href}" ${active ? 'aria-current="page"' : ''} data-t="tab-${ic}">${icon(ic)}<span>${label}</span>${ic === 'bell' && unread && role === 'patient' ? `<i class="count">${arDigits(unread)}</i>` : ''}</a>`;
      }).join('')}
    </div>
  </nav>`;
}

let seq = 0;
export async function render() {
  const my = ++seq;
  const { parts } = parseHash();
  const p0 = parts[0] || '';
  const onLogin = p0 === 'login';
  const onWelcome = p0 === 'welcome';
  if (!S.session() && !onLogin && !onWelcome) { location.replace('#/welcome'); return; }
  if (S.session() && onLogin && !state.uiLoggingOut) { /* يفضل في صفحة الدخول لحد ما يدوس */ }
  const { html, nav } = await route();
  if (my !== seq) return;
  app.innerHTML = shell(nav, html);
  if (onLogin || onWelcome) { const tb = document.querySelector('.tabbar'); if (tb) tb.remove(); }
  document.documentElement.setAttribute('data-theme', state.theme);
  document.body.dataset.role = roleOf();
  const v = document.getElementById('view');
  if (v && document.body.dataset.routed === '1') v.focus({ preventScroll: true });
  document.body.dataset.routed = '1';
}

let raf = null;
export function rerender() {
  if (raf) cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => { const y = window.scrollY; render(); window.scrollTo(0, y); });
}

/* ---------- مساعدات التنقل ---------- */
function go(path, query) {
  const qs = query ? Object.entries(query).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&') : '';
  const target = '#' + path + (qs ? '?' + qs : '');
  if (location.hash === target) rerender(); else location.hash = target;
}
const curQuery = () => parseHash().query;

function setQ(k, v) {
  const q = { ...curQuery() };
  if (v === '' || v == null) delete q[k]; else q[k] = v;
  return q;
}

function download(name, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- الأفعال ---------- */
const ACT = {
  theme() { state.theme = state.theme === 'dark' ? 'light' : 'dark'; S.save(); render(); },
  async pickArea() {
    const A = await accV();
    openSheet({ title: 'اختار منطقتك', body: A.areaPicker(), testid: 'area-sheet' });
  },
  setArea(el) {
    state.areaId = el.dataset.id; S.save(); closeSheet();
    toast('تم تغيير المنطقة إلى ' + (ALL_AREAS.find(a => a.id === el.dataset.id) || {}).ar, 'ok');
    render();
  },
  roleLogin(el) {
    const r = LG.LOGIN_ROLES.find(x => x.id === el.dataset.id);
    if (!r) return;
    const em = $('[data-t="login-email"]'), pw = $('[data-t="login-password"]');
    if (em) em.value = r.email;
    if (pw) pw.value = r.pass;
    el.setAttribute('aria-busy', 'true');
    setTimeout(() => {
      S.setSession(r.id, r.email);
      state.uiLoginError = '';
      state.uiLoggingOut = false;
      S.save();
      toast('أهلًا بيك — ' + r.ar, 'ok');
      location.hash = LG.homeFor(r.id);
      if (location.hash === LG.homeFor(r.id)) render();
    }, 700);
  },
  loginSubmit() {
    const em = ($('[data-t="login-email"]') || {}).value || '';
    const pw = ($('[data-t="login-password"]') || {}).value || '';
    const r = LG.LOGIN_ROLES.find(x => x.email === em.trim().toLowerCase() && x.pass === pw);
    if (!r) { state.uiLoginError = 'الإيميل أو الباسورد غلط. استخدم أحد الأزرار التجريبية تحت.'; render(); return; }
    S.setSession(r.id, r.email); state.uiLoginError = ''; S.save();
    toast('أهلًا بيك — ' + r.ar, 'ok');
    location.hash = LG.homeFor(r.id);
  },
  logout() {
    S.clearSession(); state.uiLoggingOut = true; S.save();
    closeSheet(); toast('تم تسجيل الخروج');
    location.hash = '#/login';
    if (location.hash === '#/login') render();
  },
  roleSheet() {
    openSheet({
      title: 'جرّب المنصة من أي دور',
      body: `<div class="stack">
        <button class="option-card" data-act="setRole" data-v="patient" data-t="role-patient"><div class="ic" style="width:38px;height:38px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('user')}</div><div class="grow" style="text-align:start"><div class="strong">مريض / أسرة</div><div class="tiny">حجز زيارة وتتبّعها وتقييمها</div></div></button>
        <button class="option-card" data-act="setRole" data-v="nurse" data-t="role-nurse"><div class="ic" style="width:38px;height:38px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('briefcase')}</div><div class="grow" style="text-align:start"><div class="strong">ممرض</div><div class="tiny">الطلبات، الزيارات، الأرباح، المستندات</div></div></button>
        <button class="option-card" data-act="setRole" data-v="admin" data-t="role-admin"><div class="ic" style="width:38px;height:38px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('chart')}</div><div class="grow" style="text-align:start"><div class="strong">إدارة المنصة</div><div class="tiny">الموافقات، الحجوزات، الشكاوى، المدفوعات</div></div></button>
        <div class="divider"></div>
        <a class="btn btn-outline btn-block" href="#/login" data-act="gotoLogin" data-t="goto-login">صفحة الدخول والأدوار</a>
        <button class="btn btn-ghost btn-block mt-1" data-act="logout" data-t="logout">تسجيل الخروج</button>
        <p class="tiny mt-1">التنقل بين الأدوار موجود في النسخة التجريبية عشان تشوف المنصة من كل ناحية.</p></div>`
    });
  },
  gotoLogin() { closeSheet(); location.hash = '#/login'; },
  setRole(el) { closeSheet(); location.hash = el.dataset.v === 'nurse' ? '#/nurse' : el.dataset.v === 'admin' ? '#/admin' : '#/'; },

  hideRibbon() { state.ribbonHidden = true; S.save(); render(); },
  menu() {
    const role = roleOf();
    const area = ALL_AREAS.find(a => a.id === state.areaId) || ALL_AREAS[0];
    const link = (href, ic, t, sub = '') => `<a class="menu-item" href="${href}" data-close-sheet data-t="menu-${ic}"><span class="ic">${icon(ic)}</span><span class="grow"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${icon('chevron', 'chev')}</a>`;
    const patientLinks = [
      link('#/', 'home', 'الرئيسية'), link('#/services', 'grid', 'كل الخدمات'),
      link('#/nurses', 'users', 'الممرضين'), link('#/orders', 'bag', 'حجوزاتي'),
      link('#/notifications', 'bell', 'الإشعارات', S.unreadCount() ? S.unreadCount() + ' غير مقروء' : ''),
      link('#/account', 'user', 'حسابي'), link('#/account/addresses', 'pin', 'عناويني'),
      link('#/account/family', 'users', 'أفراد الأسرة'), link('#/help', 'info', 'المساعدة'),
      link('#/tools', 'grid', 'أدوات المريض'), link('#/about', 'doc', 'عن Nurse'), link('#/nurse-join', 'briefcase', 'انضم كممرض')
    ];
    const nurseLinks = [link('#/nurse', 'home', 'لوحتي'), link('#/nurse/requests', 'bag', 'الطلبات'), link('#/nurse/schedule', 'calendar', 'الجدول'), link('#/nurse/earnings', 'wallet', 'الأرباح'), link('#/nurse/profile', 'user', 'ملفي'), link('#/nurse/docs', 'doc', 'المستندات'), link('#/nurse/disputes', 'badge', 'الشكاوى'), link('#/nurse/settings', 'bell', 'إشعاراتي'), link('#/help', 'info', 'المساعدة')];
    const adminLinks = [link('#/admin', 'chart', 'نظرة عامة'), link('#/admin/approvals', 'badge', 'الموافقات'), link('#/admin/bookings', 'doc', 'الحجوزات'), link('#/admin/disputes', 'alert', 'الشكاوى'), link('#/admin/payouts', 'wallet', 'المدفوعات'), link('#/admin/catalogue', 'grid', 'الكتالوج'), link('#/admin/promos', 'sparkle', 'أكواد الخصم'), link('#/admin/areas', 'pin', 'المناطق'), link('#/admin/settings', 'settings', 'الإعدادات'), link('#/admin/reports', 'chart', 'التقارير'), link('#/admin/audit', 'history', 'سجل العمليات'), link('#/admin/notifications', 'bell', 'إشعاراتي')];
    const links = role === 'admin' ? adminLinks : role === 'nurse' ? nurseLinks : patientLinks;
    openSheet({
      title: 'القائمة', testid: 'menu-sheet',
      body: `<div class="menu-grid">${links.join('')}</div>
        <div class="divider"></div>
        <div class="menu-grid">
          <button class="menu-item" data-act="theme" data-t="menu-theme"><span class="ic">${icon(state.theme === 'dark' ? 'sun' : 'moon')}</span><span class="grow"><b>المظهر</b><small>${state.theme === 'dark' ? 'داكن' : 'فاتح'}</small></span></button>
          <button class="menu-item" data-act="pickArea" data-t="menu-area"><span class="ic">${icon('pin')}</span><span class="grow"><b>منطقتي</b><small>${esc(area.ar)}</small></span></button>
          <button class="menu-item" data-act="support" data-t="menu-support"><span class="ic">${icon('chat')}</span><span class="grow"><b>كلّم الدعم</b><small>${esc(BRAND.supportHours)}</small></span></button>
        </div>
        <div class="divider"></div>
        <div class="row" style="gap:8px">
          <button class="btn btn-outline grow btn-sm" data-act="roleSheet" data-t="menu-roles">${icon('user')} غيّر الدور</button>
          <button class="btn btn-outline grow btn-sm" data-act="logout" data-t="menu-logout">${icon('logout')} خروج</button>
        </div>
        <p class="tiny center mt-2">نسخة عرض تجريبية — البيانات محفوظة في متصفحك بس.</p>`
    });
  },
  support() {
    const sp = state.support || [];
    openSheet({
      title: 'كلّم الدعم', testid: 'support-sheet',
      body: `<p class="tiny mb-2">${esc(BRAND.supportHours)}. اكتب رسالتك وفريق الدعم هيتواصل معاك على ${esc(state.user.phone)}. النسخة دي تجريبية — الرسالة بتتحفظ في حسابك.</p>
        <div class="chat-box" data-t="support-thread">${sp.slice(0, 5).reverse().map(m => `<div class="msg me">${esc(m.text)}<span class="t">${fmtTime(m.at)}</span></div>`).join('') || '<p class="tiny">مفيش رسائل سابقة.</p>'}</div>
        <div class="field mt-2"><label class="label" for="sp-text">رسالتك</label>
          <textarea class="textarea" id="sp-text" data-t="support-text" placeholder="اكتب المشكلة أو السؤال…"></textarea></div>
        <button class="btn btn-primary btn-block" data-act="sendSupport" data-t="send-support">إرسال للدعم</button>`
    });
  },
  sendSupport() {
    const el = $('[data-t="support-text"]');
    const text = (el && el.value || '').trim();
    if (text.length < 5) return toast('اكتب رسالتك الأول', 'err');
    S.supportMessage(text);
    closeSheet(); toast('وصلت رسالتك للدعم', 'ok'); render();
  },
  emergency() {
    openSheet({
      title: 'حالة طارئة', testid: 'emergency-sheet',
      body: `<div class="banner banner-danger mb-2">${icon('alert')}<span>لو في ألم صدر، ضيق نفس شديد، فقدان وعي، أو نزيف مش متحكم فيه — اتصل بالطوارئ فورًا. الحجز المنزلي للحالات المستقرة بس.</span></div>
        <div class="stack">
          <a class="list-row" href="tel:123"><div class="ic" style="background:#fdeceb;color:var(--red)">${icon('phone')}</div><div class="grow" style="text-align:start"><div class="strong">الإسعاف</div><div class="tiny">١٢٣</div></div></a>
          <a class="list-row" href="tel:180"><div class="ic">${icon('phone')}</div><div class="grow" style="text-align:start"><div class="strong">المطافئ</div><div class="tiny">١٨٠</div></div></a>
          <a class="list-row" href="tel:122"><div class="ic">${icon('phone')}</div><div class="grow" style="text-align:start"><div class="strong">الشرطة</div><div class="tiny">١٢٢</div></div></a>
        </div>`
    });
  },
  notifyMe(el) {
    const s = S.serviceOf(el.dataset.id);
    S.notify('هنبلغك أول ما ' + s.ar + ' ترجع', 'الخدمة متوقفة مؤقتًا. سجلنا طلبك وهنبعتلك إشعار أول ما تتاح.', 'info', '#/services');
    toast('سجلنا طلبك — هنبلغك', 'ok');
  },
  notifFilter(el) { state.uiNotifUnread = el.dataset.v === 'unread'; S.save(); rerender(); },
  ordersSvc(el) { state.uiOrdersSvc = el.dataset.v || ''; S.save(); rerender(); },
  markReadOne(el) { S.markReadOne(el.dataset.id); rerender(); toast('اتعلّم كمقروء'); },
  openNotif(el) {
    S.markReadOne(el.dataset.id);
    const href = el.dataset.href;
    if (href) location.hash = href; else rerender();
  },
  reschedule(el) {
    const b = S.bookingById(el.dataset.id); if (!b) return;
    state.uiResched = { id: b.id, day: 0, slot: '' };
    openSheet({ title: 'تأجيل الموعد', testid: 'resched-sheet', body: reschedBody() });
  },
  reschedDay(el) { state.uiResched.day = +el.dataset.v; openSheet({ title: 'تأجيل الموعد', testid: 'resched-sheet', body: reschedBody() }); },
  reschedSlot(el) { state.uiResched.slot = el.dataset.v; openSheet({ title: 'تأجيل الموعد', testid: 'resched-sheet', body: reschedBody() }); },
  saveResched() {
    const r = state.uiResched || {}; const b = S.bookingById(r.id);
    if (!b) return closeSheet();
    if (!r.slot) return toast('اختار الساعة الأول', 'err');
    const at = slotISO(r.day || 0, r.slot);
    if (new Date(at).getTime() - Date.now() < 3600e3) return toast('لازم الموعد الجديد يكون بعد ساعة على الأقل من دلوقتي', 'err');
    const label = fmtDate(at) + ' · ' + fmtTime(at);
    const q = S.rescheduleBooking(b.id, at, label);
    state.uiResched = null;
    closeSheet();
    toast('تم التأجيل — ' + label + ' · ' + money(q.total), 'ok');
    render();
  },
  printRecord() { try { window.print(); } catch (e) {} },
  quickChat(el) {
    const input = $('[data-t="chat-input"]');
    if (!input) return;
    input.value = el.dataset.text || '';
    const send = $('[data-act="sendChat"]');
    if (send) send.click();
  },
  quick(el) {
    const map = { now: '', night: 'night', checks: 'checks', postop: 'postop' };
    go('/services', map[el.dataset.q] ? { cat: map[el.dataset.q] } : {});
  },
  filter(el) { go('/services', setQ(el.dataset.k, el.dataset.v)); },
  clearFilters() { go('/services', {}); },
  nfilter(el) { go('/nurses', setQ(el.dataset.k, el.dataset.v)); },
  fav(el) { const on = S.toggleFav(el.dataset.id); toast(on ? 'اتحفظ في المفضلة' : 'اتشال من المفضلة', 'ok'); rerender(); },
  ordersTab(el) { state.uiOrdersTab = el.dataset.v; S.save(); rerender(); },

  advance(el) { S.advance(el.dataset.id); toast('تم تحديث حالة الزيارة', 'ok'); rerender(); },
  cancel(el) {
    const id = el.dataset.id;
    openSheet({
      title: 'إلغاء الحجز', testid: 'cancel-sheet',
      body: cancelBody(id)
    });
  },
  cancelReason(el) { state.uiCancel = { id: el.dataset.id, reason: el.dataset.v }; openSheet({ title: 'إلغاء الحجز', testid: 'cancel-sheet', body: cancelBody(el.dataset.id) }); },
  confirmCancel() {
    const c = state.uiCancel || {};
    if (!c.id || !c.reason) return;
    S.cancelBooking(c.id, c.reason); state.uiCancel = null; closeSheet();
    toast('تم إلغاء الحجز', 'ok'); location.hash = '#/orders';
  },
  rebook(el) {
    const b = S.bookingById(el.dataset.id); if (!b) return;
    state.draft = {
      serviceId: b.serviceId, nurseId: b.nurseId || '', mode: 'scheduled', at: null, slot: '',
      addressId: b.addressId, newAddress: null,
      patient: { ...(b.patient || {}) },
      payment: b.payment || 'cash', promo: b.promo || '', notes: b.notes || '', prescription: null,
      terms: false, step: 1
    };
    S.save();
    location.hash = '#/book/' + b.serviceId;
    if (location.hash === '#/book/' + b.serviceId) render();
    toast('نفس الخدمة والعنوان والمريض — اختار الموعد بس', 'ok');
  },
  copyCode(el) {
    const code = el.dataset.code;
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => toast('تم نسخ الكود', 'ok')).catch(() => toast('الكود: ' + code));
    else toast('الكود: ' + code);
  },
  chat(el) {
    const b = S.bookingById(el.dataset.id); if (!b) return;
    const n = b.nurseId ? S.nurseOf(b.nurseId) : null;
    const msgs = b.chat || [];
    openSheet({
      title: 'محادثة ' + (n ? n.short : 'الممرض'), testid: 'chat-sheet',
      body: `<div class="chat-box" data-t="chat-box">${msgs.map(m => `<div class="msg ${m.by === 'me' ? 'me' : 'them'}">${esc(m.text)}<span class="t">${fmtTime(m.at)}</span></div>`).join('') || '<p class="tiny">ابدأ المحادثة بسؤال بسيط.</p>'}</div>
        <div class="chips mt-2">${['أنا في الطريق', 'وصلت الباب', 'الجرس مش شغال', 'ممكن نتأخر ١٠ دقايق'].map((t, i) => `<button class="chip chip-sm" data-act="quickChat" data-text="${esc(t)}" data-t="quick-${i}">${esc(t)}</button>`).join('')}</div>
        <div class="input-group mt-2"><input class="input" data-t="chat-input" placeholder="اكتب رسالة…"><button class="btn btn-primary" data-act="sendChat" data-id="${b.id}" data-t="send-chat">إرسال</button></div>
        <p class="tiny mt-1">ردود الممرض في النسخة التجريبية تلقائية للعرض.</p>`
    });
  },
  sendChat(el) {
    const input = $('[data-t="chat-input"]'); const text = (input.value || '').trim(); if (!text) return;
    const b = S.bookingById(el.dataset.id); if (!b) return;
    b.chat = b.chat || []; b.chat.push({ by: 'me', text, at: new Date().toISOString() });
    const reply = ['تمام، أنا في الطريق.', 'وصلت، هدق الجرس.', 'تحت أمرك، أي حاجة تانية؟'][Math.floor(Math.random() * 3)];
    b.chat.push({ by: 'nurse', text: reply, at: new Date().toISOString() });
    S.save(); closeSheet(); ACT.chat(el); toast('تم إرسال الرسالة', 'ok');
  },

  patientChat(el) {
    const b = S.bookingById(el.dataset.id); if (!b) return;
    const msgs = b.chat || [];
    openSheet({
      title: 'محادثة ' + (b.patient.name || 'المريض'), testid: 'chat-sheet',
      body: `<div class="chat-box" data-t="chat-box">${msgs.map(m => `<div class="msg ${m.by === 'me' ? 'them' : 'me'}">${esc(m.text)}<span class="t">${fmtTime(m.at)}</span></div>`).join('') || '<p class="tiny">ابدأ المحادثة بسؤال بسيط.</p>'}</div>
        <div class="chips mt-2">${['وصلت في الميعاد', 'المريض جاهز', 'محتاج تأجيل ١٥ دقيقة'].map((t, i) => `<button class="chip chip-sm" data-act="quickChat" data-text="${esc(t)}" data-t="quick-${i}">${esc(t)}</button>`).join('')}</div>
        <div class="input-group mt-2"><input class="input" data-t="chat-input" placeholder="اكتب رسالة…"><button class="btn btn-primary" data-act="sendChat" data-id="${b.id}" data-t="send-chat">إرسال</button></div>
        <p class="tiny mt-1">ردود المريض في النسخة التجريبية تلقائية للعرض.</p>`
    });
  },
  star(el) { state.uiRate = state.uiRate || { stars: 0, tags: [] }; state.uiRate.stars = +el.dataset.v; rerender(); },
  rtag(el) {
    state.uiRate = state.uiRate || { stars: 0, tags: [] };
    const t = el.dataset.v; const i = state.uiRate.tags.indexOf(t);
    if (i >= 0) state.uiRate.tags.splice(i, 1); else state.uiRate.tags.push(t);
    rerender();
  },
  tip(el) { state.uiRate = state.uiRate || { stars: 0, tags: [] }; state.uiRate.tip = +el.dataset.v; rerender(); },
  submitRate(el) {
    const r = state.uiRate || {};
    if (!r.stars) return toast('اختار عدد النجوم الأول', 'err');
    const text = ($('[data-t="rate-text"]') || {}).value || '';
    S.rateBooking(el.dataset.id, { stars: r.stars, tags: r.tags || [], text, tip: r.tip || 0 });
    state.uiRate = null;
    toast('شكرًا لتقييمك', 'ok');
    location.hash = '#/receipt/' + el.dataset.id;
  },

  /* الحجز */
  pickService(el) { const d = D.ensureDraft(); d.serviceId = el.dataset.id; d.step = 1; S.save(); rerender(); },
  mode(el) {
    const d = D.ensureDraft();
    d.mode = el.dataset.v;
    if (d.mode === 'now') d.slot = '';
    /* بنختار أقرب موعد متاح تلقائيًا عشان «التالي» يبقى جاهز فعلًا */
    if (d.mode === 'scheduled' && !d.slot) {
      const day = d.day || 0;
      const next = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00', '23:00'].find(sl => {
        const x = new Date(); x.setDate(x.getDate() + day);
        const [h, m] = sl.split(':').map(Number); x.setHours(h, m, 0, 0);
        return x.getTime() > Date.now() + 30 * 60000;
      });
      if (next) d.slot = next;
    }
    S.save(); rerender();
  },
  day(el) { const d = D.ensureDraft(); d.day = +el.dataset.v; S.save(); rerender(); },
  slotGone() { toast('الموعد ده عدّى — اختار موعد تاني', 'err'); },
  slot(el) { const d = D.ensureDraft(); d.slot = el.dataset.v; S.save(); rerender(); },
  pickAddress(el) { const d = D.ensureDraft(); d.addressId = el.dataset.id; S.save(); rerender(); },
  newAddress() { openAddressForm(); },
  editAddress(el) { openAddressForm(el.dataset.id); },
  delAddress(el) { confirmSheet({ title: 'حذف العنوان', text: 'هيتحذف العنوان من حسابك.', danger: true, okText: 'حذف', onOk() { S.removeAddress(el.dataset.id); rerender(); toast('اتحذف', 'ok'); } }); },
  newFamily() { openFamilyForm(); },
  delFamily(el) { S.removeFamily(el.dataset.id); rerender(); toast('اتحذف', 'ok'); },
  forSelf(el) {
    const d = D.ensureDraft(); d.patient.forSelf = el.dataset.v === '1';
    if (d.patient.forSelf) { d.patient.name = state.user.name; d.patient.age = 22; }
    S.save(); rerender();
  },
  pickFamily(el) {
    const f = state.family.find(x => x.id === el.dataset.id); if (!f) return;
    const d = D.ensureDraft(); d.patient.name = f.name; d.patient.age = f.age; d.patient.gender = f.gender; d.patient.notes = f.notes || '';
    S.save(); rerender(); toast('تم اختيار ' + f.name, 'ok');
  },
  next(el) {
    const d = D.ensureDraft();
    const step = d.step || 0;
    if (step === 0 && !d.serviceId) return toast('اختار الخدمة الأول', 'err');
    if (step === 1 && d.mode === 'scheduled' && !d.slot) return toast('اختار ميعاد', 'err');
    if (step === 2 && !d.addressId) return toast('اختار العنوان', 'err');
    if (step === 3) {
      const nameEl = $('[data-t="patient-name"]'); const ageEl = $('[data-t="patient-age"]');
      const name = nameEl ? nameEl.value.trim() : d.patient.name;
      const age = ageEl ? ageEl.value : d.patient.age;
      if (!name) { nameEl.setAttribute('aria-invalid', 'true'); return toast('اكتب اسم المريض', 'err'); }
      if (age === '' || age === null || +age < 0 || +age > 120) return toast('اكتب سن صحيح', 'err');
      d.patient.name = name; d.patient.age = +age;
    }
    d.step = Math.min(4, step + 1); S.save(); rerender();
  },
  back() { const d = D.ensureDraft(); d.step = Math.max(0, (d.step || 0) - 1); S.save(); rerender(); },
  pay(el) { const d = D.ensureDraft(); d.payment = el.dataset.v; S.save(); rerender(); },
  payLocked() { toast('الدفع بالبطاقة مش متاح دلوقتي — هيتفعّل قريبًا', 'err'); },
  applyPromo() {
    const d = D.ensureDraft(); const el = $('[data-t="promo-input"]');
    d.promo = (el.value || '').trim().toUpperCase(); S.save();
    const q = S.quote({ serviceId: d.serviceId, areaId: (state.addresses.find(a => a.id === d.addressId) || {}).area || state.areaId, mode: d.mode, at: new Date().toISOString(), promo: d.promo });
    toast(q.discount ? 'الخصم اتطبق: ' + money(q.discount) : 'الكود مش صالح', q.discount ? 'ok' : 'err');
    rerender();
  },
  confirmBooking() {
    const d = D.ensureDraft();
    if (!d.terms) return toast('لازم توافق على الشروط الأول', 'err');
    if (!d.serviceId) return toast('اختار الخدمة الأول', 'err');
    const at = d.mode === 'now' ? new Date().toISOString() : D.slotDate(d);
    const areaId = (state.addresses.find(a => a.id === d.addressId) || {}).area || state.areaId;
    if (!S.areaActive(areaId)) return toast('المنطقة دي متوقفة مؤقتًا — اختار عنوان في منطقة تانية', 'err');
    const q = S.quote({ serviceId: d.serviceId, nurseId: d.nurseId, areaId, mode: d.mode, at, promo: d.promo });
    if (d.payment === 'card' || d.payment === 'wallet') return toast('الطريقة دي مش متاحة دلوقتي — اختار كاش عند الزيارة أو رصيد Nurse', 'err');
    if (d.payment === 'vcash' && S.walletBalance() < q.total) return toast('الرصيد مش كافي — اختار طريقة دفع تانية', 'err');
    if (d.payment === 'vcash') S.addWallet(-q.total, 'خصم حجز ' + S.serviceOf(d.serviceId).ar);
    const b = S.newBooking({ ...d, at, patient: d.patient, price: q });
    state.draft = null; S.save();
    toast('تم الحجز — كود الزيارة ' + arDigits(b.code), 'ok');
    location.hash = '#/track/' + b.id;
  },
  exitBooking() { state.draft = null; S.save(); location.hash = '#/'; },

  /* الحساب */
  editProfile() {
    openSheet({
      title: 'تعديل البيانات', testid: 'profile-sheet',
      body: `<div class="field"><label class="label">الاسم</label><input class="input" data-t="profile-name" value="${esc(state.user.name)}" data-user="name"></div>
        <div class="field"><label class="label">الموبايل</label><input class="input" data-t="profile-phone" value="${esc(state.user.phone)}" data-user="phone"></div>
        <button class="btn btn-primary btn-block" data-act="saveProfile" data-t="save-profile">حفظ</button>`
    });
  },
  saveProfile() {
    state.user.name = ($('[data-t="profile-name"]') || {}).value || state.user.name;
    state.user.phone = ($('[data-t="profile-phone"]') || {}).value || state.user.phone;
    S.save(); closeSheet(); toast('تم الحفظ', 'ok'); render();
  },
  setting(el) {
    const k = el.dataset.k;
    const st = S.settingsFor(roleOf()); /* كل دور بيعدّل إعداداته هو */
    st[k] = !st[k]; S.save();
    el.setAttribute('aria-checked', String(st[k]));
    toast(st[k] ? 'اتفعّل' : 'اتوقف');
  },
  exportData() {
    download('nurse-data.json', JSON.stringify(state, null, 2));
    toast('تم تصدير البيانات', 'ok');
  },
  resetDemo() {
    confirmSheet({ title: 'إعادة الضبط', text: 'هترجع كل البيانات للحالة التجريبية الأصلية. متأكد؟', danger: true, okText: 'إعادة الضبط', onOk() { S.reset(); } });
  },
  markRead() { S.markAllRead((S.session() || {}).role || 'patient'); rerender(); toast('تم التعليم كمقروء', 'ok'); },
  print() { window.print(); },
  shareService(el) {
    const s = S.serviceOf(el.dataset.id);
    const url = location.href;
    if (navigator.share) navigator.share({ title: 'Nurse — ' + s.ar, url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('تم نسخ الرابط', 'ok')).catch(() => toast('الرابط: ' + url));
    else toast('الرابط: ' + url);
  },

  /* الممرض */
  nurseStatus() {
    const n = state.nurse;
    if (!Object.values(n.pricing || {}).some(v => typeof v === 'number' && v > 0)) return toast('حدّد سعر خدمة واحدة على الأقل الأول', 'err');
    n.status = n.status === 'now' ? 'busy' : 'now'; S.save(); rerender(); toast(n.status === 'now' ? 'انت متاح دلوقتي' : 'انت مش متاح', 'ok'); },
  nurseNight(el) { state.nurse.night = !state.nurse.night; S.save(); el.setAttribute('aria-checked', String(state.nurse.night)); },
  acceptRequest(el) { S.nurseAccept(el.dataset.id); toast('تم قبول الطلب', 'ok'); rerender(); },
  declineRequest(el) { S.nurseDecline(el.dataset.id); toast('تم الاعتذار عن الطلب'); rerender(); },
  visitProgress(el) { S.advance(el.dataset.id); toast('تم تحديث الحالة', 'ok'); rerender(); },
  nurseEnroute(el) {
    const b = S.bookingById(el.dataset.id); if (!b) return;
    if (b.status === 'accepted') S.advance(b.id);
    S.save();
    toast('المريض اتعلم إنك في الطريق', 'ok'); rerender();
  },
  finishVisit(el) {
    const vitals = {};
    document.querySelectorAll('[data-vital]').forEach(i => { if (i.value !== '') vitals[i.dataset.vital] = +i.value; });
    const notes = ($('[data-t="v-notes"]') || {}).value || '';
    if (!vitals.bpSys && !vitals.pulse) return toast('سجّل القياسات قبل إنهاء الزيارة', 'err');
    vitals.notes = notes;
    S.completeVisit(el.dataset.id, vitals, notes || 'تمت الزيارة.');
    toast('تم إنهاء الزيارة وحفظ التقرير', 'ok'); rerender();
  },
  payout() {
    if (!S.requestPayout()) return toast('الحد الأدنى للصرف ١٠٠ ج.م', 'err');
    toast('تم إرسال طلب الصرف', 'ok'); rerender();
  },
  saveNurseProfile() {
    const n = state.nurse;
    n.name = ($('[data-t="nurse-name-input"]') || {}).value || n.name;
    n.exp = +($('[data-t="nurse-exp-input"]') || {}).value || n.exp;
    n.bio = ($('[data-t="nurse-bio-input"]') || {}).value || n.bio;
    n.radius = +($('[data-t="nurse-radius-input"]') || {}).value || n.radius;
    S.save(); toast('تم حفظ الملف', 'ok'); rerender();
  },
  savePrices() {
    document.querySelectorAll('[data-price]').forEach(i => { state.nurse.pricing[i.dataset.price] = +i.value || 0; });
    S.save(); toast('تم حفظ الأسعار', 'ok');
  },
  toggleArea(el) { const a = state.nurse.areas; const i = a.indexOf(el.dataset.id); if (i >= 0) a.splice(i, 1); else a.push(el.dataset.id); el.classList.toggle('active'); el.setAttribute('aria-pressed', String(i < 0)); S.save(); },
  saveCoverage() { S.save(); toast('تم حفظ مناطق التغطية', 'ok'); },
  uploadDoc(el) { state.nurse.docs[el.dataset.k] = 'uploaded'; S.save(); toast('تم رفع المستند (تجريبي)', 'ok'); rerender(); },
  submitDocs() {
    const docs = state.nurse.docs;
    if (!['licence', 'nationalId', 'degree', 'selfie'].every(k => docs[k] === 'uploaded')) return toast('ارفع كل المستندات الأول', 'err');
    if (state.admin.approvals.some(x => x.name === state.nurse.name && x.status === 'pending')) return toast('طلبك تحت المراجعة بالفعل', 'err');
    state.nurse.approved = false;
    state.admin.approvals.unshift({ id: 'AP-' + (304 + state.admin.approvals.length), name: state.nurse.name, exp: state.nurse.exp, specialties: state.nurse.specialties, areas: state.nurse.areas, at: new Date().toISOString(), status: 'pending', docs: { ...state.nurse.docs }, note: 'طلب توثيق من الممرض.' });
    S.log('طلب توثيق جديد من ' + state.nurse.name, 'الممرض');
    S.save(); toast('تم إرسال المستندات للمراجعة', 'ok'); rerender();
  },
  joinSpec(el) { el.classList.toggle('active'); el.setAttribute('aria-pressed', el.classList.contains('active')); },
  joinArea(el) { el.classList.toggle('active'); el.setAttribute('aria-pressed', el.classList.contains('active')); },
  submitJoin() {
    const name = ($('[data-t="join-name"]') || {}).value || '';
    const phone = ($('[data-t="join-phone"]') || {}).value || '';
    if (!name.trim() || !phone.trim()) return toast('اكتب الاسم والموبايل', 'err');
    const specs = [...document.querySelectorAll('[data-act="joinSpec"].active')].map(x => x.dataset.id);
    const areas = [...document.querySelectorAll('[data-act="joinArea"].active')].map(x => x.dataset.id);
    const exp = Math.max(0, Math.min(50, Math.round(+($('[data-t="join-exp"]') || {}).value || 0)));
    state.admin.approvals.unshift({ id: 'AP-' + (304 + state.admin.approvals.length), name, phone, exp, specialties: specs, areas, at: new Date().toISOString(), status: 'pending', docs: { licence: 'missing', nationalId: 'missing', degree: 'missing' }, note: 'طلب انضمام جديد — موبايل ' + phone });
    S.log('طلب انضمام جديد من ' + name, 'النظام');
    S.save();
    openSheet({ title: 'تم إرسال طلبك', testid: 'join-done', body: `<div class="center"><div class="empty" style="padding:10px"><div class="ic">${icon('check')}</div><h3>وصلنا طلبك</h3><p>فريق الجودة هيراجع بياناتك ويتواصل معاك على ${esc(phone)}.</p></div><a class="btn btn-primary btn-block mt-2" href="#/nurse">افتح لوحة الممرض</a></div>` });
  },

  /* الإدارة */
  approveNurse(el) {
    const a = state.admin.approvals.find(x => x.id === el.dataset.id); if (!a) return;
    a.status = 'approved';
    /* سجل القرار: مين قرر، امتى، وإيه المستندات اللي كانت مرفوعة ساعتها */
    a.reviewedBy = state.admin.reviewer || 'مسؤول الجودة';
    a.reviewedAt = new Date().toISOString();
    a.reviewedDocs = { ...a.docs };
    /* الموافقة لازم توصل لحساب الممرضة نفسها — مش تتسجل عند الأدمن بس */
    if (a.name === state.nurse.name) {
      state.nurse.approved = true;
      S.notify('تم توثيق حسابك', 'فريق الجودة قبل مستنداتك — حسابك بقى موثّق وتقدر تستقبل طلبات.', 'approval', '#/nurse/docs', 'nurse');
    }
    S.log('تم اعتماد الممرض ' + a.name); S.save(); toast('تم اعتماد الممرض', 'ok'); rerender();
  },
  rejectNurse(el) {
    const a = state.admin.approvals.find(x => x.id === el.dataset.id); if (!a) return;
    a.status = 'rejected';
    a.reviewedBy = state.admin.reviewer || 'مسؤول الجودة';
    a.reviewedAt = new Date().toISOString();
    a.reviewedDocs = { ...a.docs };
    if (a.name === state.nurse.name) {
      state.nurse.approved = false;
      S.notify('طلب التوثيق اترفض', 'راجع مستنداتك وابعت الطلب تاني من صفحة المستندات.', 'approval', '#/nurse/docs', 'nurse');
    }
    S.log('تم رفض طلب ' + a.name); S.save(); toast('تم الرفض'); rerender();
  },
  adminFilter(el) { state.uiAdminStatus = el.dataset.v; S.save(); rerender(); },
  adminSort(el) { state.uiAdminSort = el.dataset.v; S.save(); rerender(); },
  openDispute(el) {
    const id = el.dataset.id;
    const REASONS = ['الممرض اتأخر', 'المبلغ مختلف', 'الخدمة ناقصة', 'سلوك غير مناسب', 'حاجة تانية'];
    state.uiDispute = { bookingId: id, reason: REASONS[0] };
    openSheet({
      title: 'تقديم شكوى',
      testid: 'dispute-sheet',
      body: `<div class="stack">
        <div class="tiny">اختار سبب الشكوى</div>
        <div class="row wrap" style="gap:6px" data-t="dispute-reasons">
          ${REASONS.map((r, i) => `<button class="chip chip-sm${i === 0 ? ' active' : ''}" aria-pressed="${i === 0}" data-act="disputeReason" data-v="${esc(r)}" data-t="dreason-${i}">${esc(r)}</button>`).join('')}
        </div>
        <div class="field"><label class="label" for="d-text">تفاصيل إضافية (اختياري)</label>
          <textarea class="textarea" id="d-text" data-t="dispute-text" placeholder="اكتب اللي حصل"></textarea></div>
        <p class="tiny">فريق الجودة بيراجع الشكوى وهنبعتلك النتيجة. الشكوى على زيارة ليها سجل بس، وواحدة لكل زيارة.</p>
        <button class="btn btn-primary btn-block" data-act="submitDispute" data-id="${id}" data-t="submit-dispute">إرسال الشكوى</button>
      </div>`
    });
  },
  disputeReason(el) {
    if (!state.uiDispute) return;
    state.uiDispute.reason = el.dataset.v;
    /* اختيار واحد بس بيبان مختار: الحالة على الشيب نفسه، والتركيز بيروح عليه */
    document.querySelectorAll('[data-act="disputeReason"]').forEach(b => {
      const on = b === el;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    el.focus();
  },
  submitDispute(el) {
    if (!state.uiDispute) return;
    const text = ($('[data-t="dispute-text"]') || {}).value || '';
    const res = S.fileDispute(el.dataset.id, state.uiDispute.reason, String(text).trim());
    closeSheet();
    if (!res.ok) {
      toast(res.why === 'exists' ? 'فيه شكوى مسجلة على الزيارة دي بالفعل — شكوى واحدة لكل زيارة' : 'مش قادر أسجّل الشكوى على الزيارة دي', 'err');
      return rerender();
    }
    rerender(); toast('وصلت شكوتك — فريق الجودة هيراجعها', 'ok');
  },
  resolveDispute(el) {
    const d = state.admin.disputes.find(x => x.id === el.dataset.id); if (!d) return;
    const decision = el.dataset.v === 'refund' ? 'refund' : 'reject';
    const res = S.resolveDispute(d.id, decision, state.admin.reviewer || 'مسؤول الجودة');
    if (!res.ok) {
      toast(res.why === 'already' ? 'المبلغ اترجّع قبل كده — مفيش استرجاع تاني' : 'مش قادر أنفّذ القرار', 'err');
      rerender(); return;
    }
    S.log(`تم حل الشكوى ${d.id}: ${d.resolution}`); S.save();
    toast(decision === 'refund' ? 'اترجّع المبلغ لرصيد المريض' : 'الشكوى اترفضت', 'ok'); rerender();
  },
  payPayout(el) {
    const res = S.approvePayout(el.dataset.id, state.admin.reviewer || 'الإدارة');
    if (!res.ok) { toast(res.why === 'insufficient' ? 'الرصيد مش كافي بعد استرجاع — الطلب اتلغى' : 'مش قادر أنفّذ التحويل', 'err'); rerender(); return; }
    toast('تم تأكيد التحويل', 'ok'); rerender();
  },
  toggleService(el) {
    const s = state.admin.services.find(x => x.id === el.dataset.id); if (!s) return;
    s.active = !s.active; S.save(); el.setAttribute('aria-checked', String(s.active)); toast(s.active ? 'اتفعّلت' : 'اتوقفت');
  },
  saveCatalogue() {
    document.querySelectorAll('[data-cat-price]').forEach(i => { const s = state.admin.services.find(x => x.id === i.dataset.catPrice); if (s) s.price = +i.value; });
    S.log('تم تحديث أسعار الكتالوج'); S.save(); toast('تم الحفظ', 'ok');
  },
  togglePromo(el) {
    const p = state.admin.promos.find(x => x.code === el.dataset.id); if (!p) return;
    p.active = !p.active; S.save(); el.setAttribute('aria-checked', String(p.active));
  },
  addPromo() {
    const code = (($('[data-t="new-promo-code"]') || {}).value || '').trim().toUpperCase();
    const value = +(($('[data-t="new-promo-value"]') || {}).value || 0);
    if (!code || !value) return toast('اكتب الكود والقيمة', 'err');
    if (state.admin.promos.some(p => p.code === code)) return toast('الكود موجود بالفعل', 'err');
    state.admin.promos.push({ code, type: 'pct', value, ar: `خصم ${arDigits(value)}٪ على أي حجز`, active: true, uses: 0 });
    S.log('تم إضافة كود خصم ' + code); S.save(); toast('تم إضافة الكود', 'ok'); rerender();
  },
  toggleServiceArea(el) {
    const id = el.dataset.id; state.admin.areasActive[id] = !state.admin.areasActive[id];
    el.classList.toggle('active'); el.setAttribute('aria-pressed', String(state.admin.areasActive[id]));
    S.save(); toast(state.admin.areasActive[id] ? 'المنطقة اتفعّلت' : 'المنطقة اتوقفت');
  },
  saveCommission() {
    const v = +($('[data-t="commission-input"]') || {}).value || 0;
    if (v < 0 || v > 50) return toast('العمولة بين ٠ و٥٠٪', 'err');
    state.admin.commission = v; S.log('تم تعديل العمولة إلى ' + v + '٪'); S.save(); toast('تم الحفظ', 'ok'); rerender();
  },
  exportDisputesCsv() {
    const rows = [['id', 'booking', 'reason', 'text', 'amount', 'status', 'resolution', 'reviewedBy', 'reviewedAt']];
    (state.admin.disputes || []).forEach(d => rows.push([d.id, d.bookingId, d.reason, d.text || '', d.amount, d.status, d.resolution || '', d.reviewedBy || '', d.reviewedAt || '']));
    const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    download('nurse-disputes.csv', csv, 'text/csv');
    toast('تم تصدير ' + arDigits(rows.length - 1) + ' شكوى', 'ok');
  },
  async exportCsv() {
    const AD = await adminV();
    const rows = [['id', 'service', 'patient', 'date', 'total', 'status']];
    AD.adminBookingsList().forEach(b => rows.push([b.id, S.serviceOf(b.serviceId).ar, b.patient.name, new Date(b.at).toISOString(), b.price.total, b.status]));
    const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    download('nurse-bookings.csv', csv, 'text/csv');
    toast('تم تصدير ' + AD.adminBookingsList().length + ' حجز', 'ok');
  }
};

export function humanLeft(ms) {
  if (ms <= 0) return 'الموعد عدّى';
  const m = Math.round(ms / 60000);
  const mins = (n) => plural(n, ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة']);
  if (m < 60) return 'بعد ' + arDigits(m) + ' ' + mins(m);
  const h = Math.floor(m / 60);
  const r = m % 60;
  const hours = plural(h, ['ساعة', 'ساعتين', 'ساعات', 'ساعة']);
  return 'بعد ' + arDigits(h) + ' ' + hours + (r ? ' و' + arDigits(r) + ' ' + mins(r) : '');
}

/* ---------- النماذج المساعدة ---------- */
function slotISO(day, slot) {
  const d = new Date();
  d.setDate(d.getDate() + (day || 0));
  const [h, m] = String(slot || '10:00').split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}
function cancelBody(id) {
  const c = state.uiCancel || {};
  const picked = c.id === id ? c.reason : '';
  const bk = S.bookingById(id);
  const info = bk ? S.cancelFeeInfo(bk) : { paid: 0, fee: 0, refund: 0, moved: false };
  const moneyLine = !info.paid ? 'الدفع كاش عند الزيارة — مفيش مبلغ مدفوع، فمفيش استرجاع.'
    : info.fee ? `هيترجع لك ${money(info.refund)} على رصيد Nurse (خصم ${arDigits(CANCEL_FEE_PCT)}٪ = ${money(info.fee)} لأن الممرض قبل الحجز).`
    : `هيترجع لك المبلغ كامل ${money(info.refund)} على رصيد Nurse.`;
  return `<p class="tiny mb-2">اختار سبب الإلغاء، وبعدها هيتأكد قبل ما الحجز يتلغي.</p>
    <div class="card card-flat mb-2" data-t="cancel-money"><div class="row-between"><span class="tiny">اللي هيحصل للفلوس</span></div><p class="tiny" style="color:var(--ink)">${moneyLine}</p></div>
    <div class="stack">${['غيّرت رأيي', 'المريض دخل المستشفى', 'لقيت ممرض تاني', 'الموعد مش مناسب', 'سبب تاني'].map((r, i) => `<button class="option-card" data-act="cancelReason" data-id="${id}" data-v="${r}" data-t="cancel-reason-${i}" aria-pressed="${picked === r}"><div class="radio"${picked === r ? ' style="background:var(--teal-700)"' : ''}></div><div class="grow" style="text-align:start">${r}</div></button>`).join('')}</div>
    ${picked ? `<div class="card card-flat mt-2" data-t="cancel-confirm-card"><div class="row-between"><span class="tiny">السبب</span><b>${picked}</b></div>
      <button class="btn btn-danger btn-block mt-2" data-act="confirmCancel" data-t="confirm-cancel">أكد الإلغاء</button></div>` : ''}`;
}
function reschedBody() {
  const r = state.uiResched || {};
  const b = S.bookingById(r.id);
  if (!b) return '<p class="tiny">الحجز مش موجود.</p>';
  const allSlots = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00', '23:00'];
  const dayOff = r.day || 0;
  const slots = allSlots.filter(sl => new Date(slotISO(dayOff, sl)).getTime() > Date.now() + 3600e3);
  const at = r.slot ? slotISO(r.day || 0, r.slot) : b.at;
  const addr = state.addresses.find(a => a.id === b.addressId);
  const q = S.quote({ serviceId: b.serviceId, nurseId: b.nurseId, areaId: addr ? addr.area : state.areaId, mode: b.mode, at, promo: b.promo });
  const diff = q.total - b.price.total;
  return `<p class="tiny mb-2">الموعد الحالي: ${fmtDate(b.at)} · ${fmtTime(b.at)}</p>
    <div class="field"><label class="label">اليوم الجديد</label>
      <div class="row wrap" style="gap:6px">
        ${['النهاردة', 'بكرة', 'بعد بكرة'].map((t, i) => `<button class="chip ${(r.day || 0) === i ? 'active' : ''}" data-act="reschedDay" data-v="${i}" data-t="rday-${i}">${t}</button>`).join('')}
      </div></div>
    <div class="field"><label class="label">الساعة</label>
      <div class="row wrap" style="gap:6px">
        ${slots.length ? slots.map(sl => `<button class="slot" data-act="reschedSlot" data-v="${sl}" aria-pressed="${r.slot === sl}" data-t="rslot-${sl}">${arDigits(sl.replace(':00', ''))}:٠٠</button>`).join('') : `<p class="tiny" data-t="rday-empty">مفيش مواعيد فاضلة في اليوم ده — جرّب بكرة.</p>`}
      </div></div>
    <div class="card card-flat" style="background:var(--mint-50);border-color:var(--mint-100)">
      <div class="price-line"><span>الإجمالي بعد التأجيل</span><b data-t="resched-total">${money(q.total)}</b></div>
      ${diff ? `<div class="tiny">${diff > 0 ? 'بيزيد' : 'بيقل'} ${money(Math.abs(diff))}${q.nightFee ? ' (زيادة ليلية)' : ''}</div>` : '<div class="tiny">السعر مش هيتغير.</div>'}
    </div>
    <button class="btn btn-primary btn-block mt-2" data-act="saveResched" data-t="save-resched">تأكيد التأجيل</button>`;
}
function openAddressForm(id) {
  const a = state.addresses.find(x => x.id === id) || { label: '', gov: 'alex', area: state.areaId, street: '', landmark: '', notes: '' };
  openSheet({
    title: id ? 'تعديل العنوان' : 'عنوان جديد', testid: 'address-sheet',
    body: `<div class="field"><label class="label">اسم العنوان</label><input class="input" data-t="addr-label" value="${esc(a.label)}" placeholder="البيت / الشغل" data-addr="label"></div>
      <div class="field"><label class="label">المنطقة</label><select class="select" data-t="addr-area" data-addr="area">
        ${S.activeGovernorates().map(g => `<optgroup label="${esc(g.ar)}">${g.areas.map(x => `<option value="${x.id}" ${a.area === x.id ? 'selected' : ''}>${esc(x.ar)}</option>`).join('')}</optgroup>`).join('')}
      </select></div>
      <div class="field"><label class="label">العنوان بالتفصيل</label><textarea class="textarea" data-t="addr-street" data-addr="street" placeholder="شارع، عمارة، دور، شقة">${esc(a.street)}</textarea></div>
      <div class="field"><label class="label">علامة مميزة</label><input class="input" data-t="addr-landmark" value="${esc(a.landmark || '')}" data-addr="landmark" placeholder="جنب صيدلية…"></div>
      <div class="field"><label class="label">ملاحظات للممرض</label><input class="input" data-t="addr-notes" value="${esc(a.notes || '')}" data-addr="notes"></div>
      <button class="btn btn-primary btn-block" data-act="saveAddress" data-id="${id || ''}" data-t="save-address">حفظ العنوان</button>`
  });
}
function openFamilyForm() {
  openSheet({
    title: 'فرد جديد', testid: 'family-sheet',
    body: `<div class="field"><label class="label">الاسم</label><input class="input" data-t="fam-name" data-fam="name"></div>
      <div class="field"><label class="label">العلاقة</label><input class="input" data-t="fam-relation" data-fam="relation" placeholder="الوالدة، ابني…"></div>
      <div class="field"><label class="label">السن</label><input class="input" type="number" data-t="fam-age" data-fam="age"></div>
      <div class="field"><label class="label">ملاحظات طبية</label><textarea class="textarea" data-t="fam-notes" data-fam="notes"></textarea></div>
      <button class="btn btn-primary btn-block" data-act="saveFamily" data-t="save-family">حفظ</button>`
  });
}
ACT.saveAddress = function (el) {
  const get = k => (($(`[data-addr="${k}"]`) || {}).value || '').trim();
  const label = get('label') || 'عنوان';
  const street = get('street');
  if (!street) return toast('اكتب تفاصيل العنوان', 'err');
  const payload = { label, gov: 'alex', area: get('area'), street, landmark: get('landmark'), notes: get('notes') };
  if (el.dataset.id) {
    const a = state.addresses.find(x => x.id === el.dataset.id);
    Object.assign(a, payload);
  } else {
    const id = S.addAddress(payload);
    if (state.draft) { state.draft.addressId = id; }
  }
  S.save(); closeSheet(); toast('تم حفظ العنوان', 'ok'); render();
};
ACT.saveFamily = function () {
  const get = k => (($(`[data-fam="${k}"]`) || {}).value || '').trim();
  if (!get('name')) return toast('اكتب الاسم', 'err');
  S.addFamily({ name: get('name'), relation: get('relation') || 'قريب', age: +get('age') || 0, gender: 'f', notes: get('notes') });
  closeSheet(); toast('تم الحفظ', 'ok'); render();
};

/* ---------- الأحداث ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACT[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(el, e);
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-form]');
  if (!form) return;
  e.preventDefault();
  if (form.dataset.form === 'login') { ACT.loginSubmit(); return; }
  if (form.dataset.form === 'search') {
    const q = (form.querySelector('input[name="q"]') || {}).value || '';
    go('/services', q ? { q } : {});
  }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.matches('[data-field]')) {
    const d = D.ensureDraft();
    const [k1, k2] = t.dataset.field.split('.');
    if (k2) d[k1][k2] = t.type === 'number' ? +t.value : t.value;
    else d[k1] = t.type === 'checkbox' ? t.checked : t.value;
    S.save();
  } else if (t.matches('[data-admin-q]')) {
    state.uiAdminQ = t.value; S.save();
    clearTimeout(window.__aq); window.__aq = setTimeout(() => { const y = window.scrollY; render(); window.scrollTo(0, y); const inp = $('[data-t="admin-search"]'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }, 200);
  } else if (t.matches('[data-notif-q]')) {
    state.uiNotifQ = t.value; S.save();
    clearTimeout(window.__nq); window.__nq = setTimeout(() => {
      const y = window.scrollY; render(); window.scrollTo(0, y);
      const inp = $('[data-t="notif-search"]');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }, 220);
  } else if (t.matches('[data-rx]')) {
    const f = t.files && t.files[0];
    const d = D.ensureDraft();
    if (f) { d.prescription = { name: f.name, size: f.size }; S.save(); const lab = $('[data-t="rx-name"]'); if (lab) lab.textContent = 'مرفق: ' + f.name; toast('تم إرفاق الملف', 'ok'); }
  }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('[data-field="terms"]')) { const d = D.ensureDraft(); d.terms = t.checked; S.save(); rerender(); }
});

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

/* تشغيل عناصر role=button بالكيبورد */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const el = e.target.closest && e.target.closest('[role="button"][data-act]');
  if (!el) return;
  e.preventDefault();
  const fn = ACT[el.dataset.act];
  if (fn) fn(el, e);
});

/* عدّاد الزيارة القادمة: بيحدّث النص كل ٢٠ ثانية من غير إعادة رسم */
setInterval(() => {
  document.querySelectorAll('[data-countdown]').forEach(el => {
    const left = new Date(el.dataset.countdown).getTime() - Date.now();
    if (isNaN(left)) return;
    el.textContent = humanLeft(left);
  });
}, 20000);

/* أدوات للتجربة والاختبار الآلي */
window.__nurse = {
  state, S,
  reset() { S.reset(); },
  setRole(r) { location.hash = r === 'nurse' ? '#/nurse' : r === 'admin' ? '#/admin' : '#/'; },
  seedBooking(o = {}) {
    const b = S.newBooking({
      serviceId: o.serviceId || 'im-injection', nurseId: o.nurseId || 'n1', mode: o.mode || 'scheduled',
      at: o.at || new Date(Date.now() + 3600e3).toISOString(), addressId: o.addressId || 'a1',
      patient: o.patient || { forSelf: true, name: state.user.name, age: 22, gender: 'm', notes: '', allergies: '' },
      payment: o.payment || 'cash', promo: o.promo || null, notes: '', prescription: null
    });
    return b;
  }
};

/* ممرضة من غير أسعار مينفعش تبقى «متاحة» — بنظبط الحالة على اللي بيتعرض */
if (state.nurse && !Object.values(state.nurse.pricing || {}).some(v => typeof v === 'number' && v > 0) && state.nurse.status === 'now') {
  state.nurse.status = 'busy';
  S.save();
}

/* تذكير الزيارات القريبة: مرة عند الفتح وكل دقيقة بعد كده */
S.runReminders();
S.runMissed();
S.runRatingPrompts();
setInterval(() => { if (S.runReminders() || S.runMissed() || S.runRatingPrompts()) rerender(); }, 60000);

render();
