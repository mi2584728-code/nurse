/* شاشات الممرض: لوحة التحكم، الطلبات، الجدول، الزيارة، الأرباح، الملف، الأسعار، التغطية، المستندات. */
import { SERVICES, NURSES, ALL_AREAS, CATEGORIES, GOVERNORATES } from './data.js';
import { state, save, serviceOf, nurseOf, bookingById, advance, nurseAccept, nurseDecline, completeVisit, requestPayout, notify, log, STATUS, priceOf, nurseNet, nurseCompleted, nurseEarnedTotal, nursePayoutTotal, nurseBalance, nurseWeekNet, nurseVisitCount, nurseRating, nurseReviews, nurseAdjustmentsTotal } from './store.js';
import { icon, esc, money, num, arDigits, fmtDate, fmtTime, stars, avatar, emptyState, toast, openSheet, confirmSheet, plural, countAr } from './ui.js';
import { humanLeft } from './app.js';

const me = () => state.nurse;
const myVisits = () => state.bookings.filter(b => b.nurseId === 'me' && b.status !== 'cancelled');
const inbox = () => state.bookings.filter(b => b.status === 'searching');

export function nurseHome() {
  const n = me();
  const hasPrices = Object.values(n.pricing || {}).some(v => typeof v === 'number' && v > 0);
  const available = hasPrices && n.status === 'now';
  const today = myVisits().filter(b => new Date(b.at).toDateString() === new Date().toDateString());
  const pending = inbox().length;
  return `
  <div class="card card-pad-lg mb-2">
    <div class="row">
      ${avatar({ ...n, name: n.name, short: n.short, status: n.status === 'now' ? 'now' : '' }, 'avatar-lg')}
      <div class="grow"><div class="tiny">لوحة الممرض</div><h1 class="h2" data-t="nurse-title">${esc(n.name)}</h1>
        <div class="verified">${icon('badge')} ${n.approved ? 'موثّق' : 'قيد المراجعة'}</div></div>
    </div>
    <div class="row-between mt-2" style="background:var(--mint-50);padding:10px 12px;border-radius:14px">
      <div><div class="strong" style="font-size:13.5px">${!hasPrices ? 'لسه محددتش أسعارك' : available ? 'متاح لاستقبال الطلبات' : 'مش متاح دلوقتي'}</div>
        <div class="tiny">${!hasPrices ? 'مش هتظهر في البحث لحد ما تحدّد سعر خدمة واحدة على الأقل' : available ? 'الطلبات بتوصلك على طول' : 'مش هتوصلك طلبات جديدة'}</div></div>
      <button class="switch" role="switch" aria-checked="${available}" ${hasPrices ? '' : 'disabled aria-disabled="true"'} data-act="nurseStatus" data-t="nurse-status-switch" aria-label="حالة التوفر"></button>
    </div>
    ${!hasPrices ? `<a class="banner banner-warn mt-2" href="#/nurse/pricing" data-t="nurse-needs-prices" style="text-decoration:none">${icon('money')}<span>حدّد أسعارك الأول عشان تقدر تستقبل طلبات وتظهر للمرضى.</span></a>` : ''}
  </div>

  <div class="grid grid-2 mb-2">
    <div class="kpi"><div class="k">طلبات جديدة</div><div class="v" data-t="kpi-requests">${arDigits(pending)}</div><div class="d amber">${pending ? 'مستنية ردك' : 'مفيش طلبات'}</div></div>
    <div class="kpi"><div class="k">زيارات النهاردة</div><div class="v" data-t="kpi-today">${arDigits(today.length)}</div><div class="d">${today.length ? fmtTime(today[0].at) : 'مفيش زيارات'}</div></div>
    <div class="kpi"><div class="k">${nurseBalance() < 0 ? 'رصيد سالب' : 'رصيد متاح'}</div><div class="v" data-t="kpi-pending-money">${money(nurseBalance())}</div><div class="d ${nurseBalance() < 0 ? 'amber' : 'teal'}">${nurseBalance() < 0 ? 'مستحق بسبب استرجاع' : 'من زياراتك المكتملة'}</div></div>
    <div class="kpi"><div class="k">تقييمك</div><div class="v" data-t="nurse-rating">${nurseRating(n) ? num(nurseRating(n)) : '—'}</div><div class="d">${nurseRating(n) ? `${stars(nurseRating(n))} ${arDigits(nurseReviews(n))} تقييم` : 'من غير تقييم لسه'}</div></div>
  </div>

  ${weekSummary()}

  ${nextVisit()}

  ${activity()}

  <div class="row" style="gap:8px;flex-wrap:wrap">
    <a class="btn btn-primary btn-sm" href="#/nurse/requests" data-t="go-requests">${icon('bell')} الطلبات (${arDigits(pending)})</a>
    <a class="btn btn-outline btn-sm" href="#/nurse/schedule" data-t="go-schedule">${icon('calendar')} الجدول</a>
    <a class="btn btn-outline btn-sm" href="#/nurse/earnings" data-t="go-earnings">${icon('wallet')} الأرباح</a>
  </div>

  <div class="section-head"><h2>زيارات النهاردة</h2><a class="link-more" href="#/nurse/schedule">الجدول</a></div>
  <div class="stack">
    ${today.length ? today.map(b => visitCard(b)).join('') : `<div class="card"><div class="empty" style="padding:16px"><div class="ic">${icon('calendar')}</div><h3>مفيش زيارات النهاردة</h3><p>${pending ? 'في طلبات مستنية ردك.' : 'استقبل طلبات أو ظبط جدولك.'}</p></div></div>`}
  </div>

  <div class="section-head"><h2>ملفك</h2></div>
  <div class="card">
    ${[['#/nurse/profile', 'user', 'الملف الشخصي', 'الاسم، النبذة، الخبرة'],
       ['#/nurse/pricing', 'money', 'أسعار الخدمات', countAr(Object.keys(n.pricing).length, ['خدمة', 'خدمتين', 'خدمات', 'خدمة'])],
       ['#/nurse/coverage', 'pin', 'مناطق التغطية', `${countAr(n.areas.length, ['منطقة', 'منطقتين', 'مناطق', 'منطقة'])} · نطاق ${arDigits(n.radius)} كم`],
       ['#/nurse/docs', 'doc', 'المستندات والتوثيق', n.approved ? 'مكتمل' : 'ناقص خطوات']].map(([h, ic, t, s]) => `
      <a class="list-row" href="${h}" data-t="nurse-${ic}"><div class="ic">${icon(ic)}</div><div class="grow"><div class="strong" style="font-size:13.5px">${t}</div><div class="tiny">${s}</div></div>${icon('chevron', 'chev')}</a>`).join('')}
  </div>`;
}

/* ملخص الأسبوع: كله محسوب من زيارات الممرض نفسها — مفيش أرقام ثابتة */
function weekSummary() {
  const since = Date.now() - 7 * 86400000;
  const done = state.bookings.filter(b => b.nurseId === 'me' && b.status === 'completed' && new Date(b.at).getTime() >= since);
  /* صافي كل زيارة من nurseNet: العمولة المسجلة على الحجز نفسها، مش نسبة النهاردة */
  const earned = done.reduce((t, b) => t + nurseNet(b), 0);
  const rated = done.filter(b => b.rating && b.rating.stars);
  const avg = rated.length ? rated.reduce((t, b) => t + b.rating.stars, 0) / rated.length : null;
  const people = new Set(done.map(b => b.patient.name)).size;
  const names = ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i));
    const n = done.filter(b => { const x = new Date(b.at); x.setHours(0, 0, 0, 0); return x.getTime() === d.getTime(); }).length;
    return { label: names[d.getDay()], n, today: i === 6 };
  });
  const max = Math.max(1, ...days.map(d => d.n));
  return `<div class="card mb-2" data-t="week-summary">
    <div class="row-between mb-2"><div><div class="tiny">آخر ٧ أيام</div><h2 class="h2">ملخص أسبوعك</h2></div>
      <a class="link-more" href="#/nurse/earnings" data-t="week-earnings-link">الأرباح</a></div>
    <div class="grid grid-3">
      <div class="kpi"><div class="k">زيارات مكتملة</div><div class="v" data-t="week-visits">${arDigits(done.length)}</div><div class="d">${done.length ? countAr(people, ['مريض', 'مريضين', 'مرضى', 'مريض']) : 'لسه مفيش'}</div></div>
      <div class="kpi"><div class="k">صافي الأرباح</div><div class="v" data-t="week-earned">${money(earned)}</div><div class="d teal">بعد العمولة</div></div>
      <div class="kpi"><div class="k">متوسط التقييم</div><div class="v" data-t="week-rating">${avg ? num(Math.round(avg * 10) / 10) : '—'}</div><div class="d">${rated.length ? countAr(rated.length, ['تقييم', 'تقييمين', 'تقييمات', 'تقييم']) : 'من غير تقييم'}</div></div>
    </div>
    ${done.length ? `<div class="wk-chart mt-2" data-t="week-chart" role="img" aria-label="زيارات آخر ٧ أيام">
      ${days.map(d => `<div class="wk-col"><div class="wk-bar-wrap"><span class="wk-bar${d.n ? '' : ' zero'}${d.today ? ' today' : ''}" style="height:${d.n ? Math.max(12, Math.round(d.n / max * 100)) : 4}%"></span></div>
        <span class="wk-lbl${d.today ? ' today' : ''}">${d.label}</span><span class="wk-n">${d.n ? arDigits(d.n) : ''}</span></div>`).join('')}
    </div>` : `<p class="tiny mt-2">لسه مفيش زيارات مكتملة الأسبوع ده — أول ما تخلّص زيارة هتلاقي أرقامها هنا.</p>`}
  </div>`;
}

/* آخر التحديثات على شغل الممرض — كلها من تايم لاين الزيارات وطلبات الصرف */
function activity() {
  const LABEL = {
    created: 'حجز جديد', accepted: 'وافقت على حجز', enroute: 'اتحركت للمريض', arrived: 'وصلت العنوان',
    inprogress: 'بدأت الزيارة', completed: 'خلّصت زيارة', rescheduled: 'الموعد اتأجل', declined: 'اعتذرت عن طلب'
  };
  const items = [];
  myVisits().forEach(b => (b.timeline || []).forEach(t => {
    if (!LABEL[t.k]) return;
    items.push({ at: t.at, label: LABEL[t.k], sub: serviceOf(b.serviceId).ar + ' · ' + b.patient.name, href: '#/nurse/visit/' + b.id });
  }));
  (me().payouts || []).forEach(p => items.push({
    at: p.at, label: p.status === 'paid' ? 'طلب صرف اتحوّل' : 'طلب صرف تحت المراجعة',
    sub: money(p.amount), href: '#/nurse/earnings'
  }));
  const last = items.filter(x => x.at).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 4);
  if (!last.length) return '';
  return `<div class="section-head"><h2>آخر التحديثات</h2><a class="link-more" href="#/nurse/schedule">الجدول</a></div>
  <div class="card mb-2" data-t="nurse-activity">
    ${last.map((x, i) => `<a class="list-row" href="${x.href}" data-t="activity-${i}"><div class="ic">${icon('clock')}</div>
      <div class="grow"><div class="strong" style="font-size:13px">${esc(x.label)}</div><div class="tiny">${esc(x.sub)}</div></div>
      <div class="tiny" style="text-align:end">${fmtDate(x.at)}<br>${fmtTime(x.at)}</div></a>`).join('')}
  </div>`;
}

function nextVisit() {
  const up = myVisits()
    .filter(b => new Date(b.at).getTime() > Date.now() - 30 * 60000 && b.status !== 'completed')
    .sort((a, b) => new Date(a.at) - new Date(b.at))[0];
  if (!up) return '';
  const s = serviceOf(up.serviceId);
  const left = new Date(up.at).getTime() - Date.now();
  return `<div class="card mb-2" data-t="next-visit" style="border-color:var(--mint-100);background:linear-gradient(180deg,var(--mint-50),var(--card))">
    <div class="row-between"><div class="row"><div class="svc-icon">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
      <div><div class="tiny">زيارتك الجاية</div><div class="strong">${esc(s.ar)} · ${esc(up.patient.name)}</div>
      <div class="tiny">${fmtTime(up.at)} · ${esc((state.addresses.find(a => a.id === up.addressId) || {}).street || '')}</div></div></div>
      <span class="badge badge-green" data-countdown="${up.at}" data-t="countdown">${humanLeft(left)}</span></div>
    <a class="btn btn-primary btn-sm btn-block mt-2" href="#/nurse/visit/${up.id}" data-t="open-next-visit">افتح الزيارة</a>
  </div>`;
}

function visitCard(b) {
  const s = serviceOf(b.serviceId);
  return `<div class="card" data-t="visit-${b.id}">
    <div class="row-between"><div class="row"><div class="svc-icon">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
      <div><div class="strong">${esc(s.ar)}</div><div class="tiny">${fmtTime(b.at)} · ${esc(b.patient.name)}</div></div></div>
      <span class="badge badge-${STATUS[b.status].tone}">${STATUS[b.status].ar}</span></div>
    <div class="tiny mt-2">${icon('pin')} ${esc(b.addressId ? (state.addresses.find(a => a.id === b.addressId) || {}).street || 'العنوان' : 'العنوان')}</div>
    <div class="row mt-2" style="gap:8px">
      <a class="btn btn-ghost btn-sm" href="#/nurse/visit/${b.id}" data-t="open-visit-${b.id}">افتح الزيارة</a>
      <button class="btn btn-outline btn-sm" data-act="patientChat" data-id="${b.id}" data-t="msg-${b.id}">${icon('chat')} راسل المريض</button>
    </div></div>`;
}

export function nurseRequests() {
  const list = inbox();
  return `
  <h1 class="h1 mb-2">طلبات جديدة</h1>
  ${!me().approved ? `<div class="banner banner-warn mb-2">${icon('alert')}<span>حسابك لسه تحت المراجعة. تقدر تجرّب الطلبات في النسخة التجريبية، لكن الاستقبال الحقيقي بيبدأ بعد الموافقة.</span></div>` : ''}
  <div class="stack" data-t="requests-list">
    ${list.length ? list.map(b => {
      const s = serviceOf(b.serviceId); const area = ALL_AREAS.find(a => a.id === (state.addresses.find(x => x.id === b.addressId) || {}).area);
      return `<div class="card" data-t="request-${b.id}">
        <div class="row-between"><div class="strong">${esc(s.ar)}</div><span class="badge badge-amber">${fmtTime(b.at)}</span></div>
        <div class="tiny mt-1">${esc(area ? area.ar : '')} · ${esc(b.patient.name)} · ${arDigits(b.patient.age)} سنة</div>
        ${b.patient.notes ? `<div class="pin-note mt-1">${icon('info')} ${esc(b.patient.notes)}</div>` : ''}
        <div class="row-between mt-2"><span class="price-tag">${money(b.price.total)}</span>
          <div class="row" style="gap:6px">
            <button class="btn btn-outline btn-sm" data-act="declineRequest" data-id="${b.id}" data-t="decline-${b.id}">اعتذر</button>
            <button class="btn btn-primary btn-sm" data-act="acceptRequest" data-id="${b.id}" data-t="accept-${b.id}">اقبل الطلب</button>
          </div></div></div>`;
    }).join('') : emptyState('bell', 'مفيش طلبات جديدة', 'الطلبات اللي في منطقتك هتظهر هنا.')}
  </div>`;
}

export function nurseSchedule() {
  const list = myVisits().sort((a, b) => new Date(a.at) - new Date(b.at));
  const groups = {};
  list.forEach(b => { const k = new Date(b.at).toDateString(); (groups[k] = groups[k] || []).push(b); });
  return `
  <h1 class="h1 mb-2">الجدول</h1>
  <div class="stack">
    ${Object.keys(groups).length ? Object.keys(groups).map(k => `
      <div><div class="label mb-1">${fmtDate(groups[k][0].at)}</div>
        <div class="stack">${groups[k].map(b => visitCard(b)).join('')}</div></div>`).join('')
      : emptyState('calendar', 'الجدول فاضي', 'لما تقبل طلبات هتظهر هنا.')}
  </div>`;
}

export function nurseVisit(id) {
  const b = bookingById(id);
  if (!b) return emptyState('alert', 'الزيارة مش موجودة', '', '');
  const s = serviceOf(b.serviceId);
  const v = b.vitals || {};
  const done = b.status === 'completed';
  return `
  <a class="btn-link mb-2" href="#/nurse/schedule" style="display:inline-block">→ الجدول</a>
  <div class="card mb-2">
    <div class="row-between"><div class="strong">${esc(s.ar)}</div><span class="badge badge-${STATUS[b.status].tone}" data-t="visit-status">${STATUS[b.status].ar}</span></div>
    <div class="tiny mt-1">${fmtDate(b.at)} · ${fmtTime(b.at)} · ${esc(b.patient.name)} · ${arDigits(b.patient.age)} سنة</div>
    <div class="tiny">${icon('pin')} ${esc((state.addresses.find(a => a.id === b.addressId) || {}).street || '')}</div>
    ${b.patient.allergies ? `<div class="banner banner-danger mt-2">${icon('alert')}<span>حساسية: ${esc(b.patient.allergies)}</span></div>` : ''}
    ${b.patient.notes ? `<div class="banner banner-info mt-2">${icon('info')}<span>${esc(b.patient.notes)}</span></div>` : ''}
    <div class="row-between mt-2"><span class="tiny">كود الزيارة</span><span class="strong mono">${arDigits(b.code)}</span></div>
  </div>
  <div class="card mb-2">
    <div class="strong mb-2">العلامات الحيوية</div>
    <div class="grid grid-2">
      <div class="field"><label class="label">الضغط (انقباضي)</label><input class="input" type="number" data-vital="bpSys" data-t="v-bpSys" value="${v.bpSys ?? ''}" ${done ? 'disabled' : ''}></div>
      <div class="field"><label class="label">الضغط (انبساطي)</label><input class="input" type="number" data-vital="bpDia" data-t="v-bpDia" value="${v.bpDia ?? ''}" ${done ? 'disabled' : ''}></div>
      <div class="field"><label class="label">النبض</label><input class="input" type="number" data-vital="pulse" data-t="v-pulse" value="${v.pulse ?? ''}" ${done ? 'disabled' : ''}></div>
      <div class="field"><label class="label">الحرارة</label><input class="input" type="number" step="0.1" data-vital="temp" data-t="v-temp" value="${v.temp ?? ''}" ${done ? 'disabled' : ''}></div>
      <div class="field"><label class="label">نسبة الأكسجين في الدم</label><input class="input" type="number" data-vital="spo2" data-t="v-spo2" value="${v.spo2 ?? ''}" ${done ? 'disabled' : ''}></div>
      <div class="field"><label class="label">السكر</label><input class="input" type="number" data-vital="glucose" data-t="v-glucose" value="${v.glucose ?? ''}" ${done ? 'disabled' : ''}></div>
    </div>
    <div class="field"><label class="label">ملاحظات الزيارة</label>
      <textarea class="textarea" data-t="v-notes" ${done ? 'disabled' : ''}>${esc(v.notes || b.report || '')}</textarea></div>
    ${done ? `<div class="banner banner-info">${icon('check')}<span>الزيارة مكتملة والتقرير محفوظ.</span></div>`
      : `${b.status === 'accepted' ? `<button class="btn btn-primary btn-block mb-1" data-act="nurseEnroute" data-id="${b.id}" data-t="nurse-enroute">${icon('pin')} أنا في الطريق للمريض</button>` : ''}
         <div class="row"><button class="btn btn-outline grow" data-act="visitProgress" data-id="${b.id}" data-t="visit-progress">تحديث الحالة</button>
         <button class="btn btn-primary grow" data-act="finishVisit" data-id="${b.id}" data-t="finish-visit">إنهاء الزيارة</button></div>`}
  </div>
  ${b.dispute ? `<div class="card mb-2" data-t="nurse-dispute"><div class="row-between"><div class="strong">شكوى على الزيارة</div>
    <span class="badge ${b.dispute.status === 'open' ? 'badge-amber' : 'badge-green'}">${b.dispute.status === 'open' ? 'قيد المراجعة' : 'محلولة'}</span></div>
    <p class="tiny mt-1">${b.dispute.status === 'open' ? 'المريض عمل شكوى وفريق الجودة بيراجعها — مش مطلوب منك قرار.' : esc(b.dispute.resolution || 'الشكوى اتحلت.')}</p></div>` : ''}
  ${b.chat && b.chat.length ? `<div class="card"><div class="strong mb-1">محادثة المريض</div>${b.chat.map(m => `<p class="tiny">${esc(m.text)}</p>`).join('')}</div>` : ''}`;
}

/* سجل شهري: الزيارات المكتملة مجمّعة بالشهر، وصافي كل شهر بعد العمولة */
function monthLog() {
  const netOf = nurseNet;
  const names = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const map = new Map();
  state.bookings.filter(b => b.nurseId === 'me' && b.status === 'completed').forEach(b => {
    const d = new Date(b.at);
    const key = d.getFullYear() + '-' + (d.getMonth() + 1);
    const cur = map.get(key) || { key, y: d.getFullYear(), m: d.getMonth(), n: 0, net: 0 };
    cur.n += 1; cur.net += netOf(b);
    map.set(key, cur);
  });
  return [...map.values()].sort((a, b) => (b.y * 12 + b.m) - (a.y * 12 + a.m)).slice(0, 6)
    .map(x => ({ ...x, label: names[x.m] + ' ' + arDigits(x.y) }));
}

export function nurseEarnings() {
  const n = me();
  const bal = nurseBalance();
  const paidOut = nursePayoutTotal(['paid']);
  const visits = nurseCompleted().sort((a, b) => new Date(b.at) - new Date(a.at));
  return `
  <h1 class="h1 mb-2">الأرباح</h1>
  <div class="card card-pad-lg mb-2">
    <div class="tiny">${bal < 0 ? 'رصيد سالب — مستحق على الحساب' : 'رصيد قابل للصرف'}</div>
    <div class="strong" style="font-size:30px${bal < 0 ? ';color:#b42318' : ''}" data-t="balance">${money(bal)}</div>
    ${bal < 0
      ? `<div class="tiny" data-t="negative-reason">عليك ${money(Math.abs(bal))} بسبب استرجاع زيارة — هيتخصموا من أرباحك الجاية.</div>`
      : `<div class="tiny">محسوب من زياراتك المكتملة بعد خصم عمولة المنصة${paidOut || nursePayoutTotal(['pending']) || nurseAdjustmentsTotal() ? '، ناقص طلبات الصرف والخصومات' : ''}</div>`}
    <button class="btn btn-primary btn-block mt-2" data-act="payout" data-t="request-payout" ${bal < 100 ? 'aria-disabled="true"' : ''}>طلب صرف</button>
    <p class="tiny center mt-1" data-t="payout-hint">${bal < 0
      ? 'مش هتقدر تطلب صرف لحد ما الرصيد يرجع فوق ١٠٠ ج.م من أرباح الزيارات الجاية.'
      : bal < 100
        ? 'مش هتقدر تطلب صرف دلوقتي: الرصيد أقل من الحد الأدنى ١٠٠ ج.م — بيزيد أول ما تخلّص زيارة.'
        : 'الحد الأدنى للصرف ١٠٠ ج.م — الطلب بيتحول للتحويل خلال ٣ أيام عمل.'}</p>
  </div>
  <div class="grid grid-2 mb-2">
    <div class="kpi"><div class="k">إجمالي اللي اتحوّل لك</div><div class="v" data-t="paid-total">${money(paidOut)}</div><div class="d">${(n.payouts || []).filter(p => p.status === 'paid').length ? countAr((n.payouts || []).filter(p => p.status === 'paid').length, ['تحويل واحد', 'تحويلين', 'تحويلات', 'تحويل']) : 'لسه مفيش تحويل'}</div></div>
    <div class="kpi"><div class="k">أرباح الأسبوع</div><div class="v" data-t="week-net">${money(nurseWeekNet())}</div><div class="d">آخر ٧ أيام</div></div>
  </div>
  <div class="section-head"><h2>طلبات الصرف</h2></div>
  <div class="card mb-2">
    ${n.payouts && n.payouts.length ? n.payouts.map(p => `<div class="list-row"><div class="ic">${icon('wallet')}</div>
      <div class="grow"><div class="strong" style="font-size:13px">${esc(p.id)}</div><div class="tiny">${fmtDate(p.at)}${p.status === 'rejected' && p.note ? ' · ' + esc(p.note) : ''}</div></div>
      <div style="text-align:end"><div class="strong">${money(p.amount)}</div><span class="badge ${p.status === 'paid' ? 'badge-green' : p.status === 'rejected' ? 'badge-red' : 'badge-amber'}">${p.status === 'paid' ? 'اتحول' : p.status === 'rejected' ? 'اتلغى' : 'تحت المراجعة'}</span></div></div>`).join('') : '<p class="tiny">مفيش طلبات صرف لسه — أول ما تطلب صرف هيظهر هنا.</p>'}
  </div>
  ${(n.adjustments || []).length ? `<div class="section-head"><h2>خصومات على الرصيد</h2></div>
  <div class="card mb-2" data-t="adjust-list">
    ${n.adjustments.map(a => `<div class="list-row"><div class="ic">${icon('money')}</div>
      <div class="grow"><div class="strong" style="font-size:13px">خصم بسبب استرجاع زيارة</div><div class="tiny">${esc(a.bookingId)} · ${fmtDate(a.at)}</div></div>
      <div class="strong" style="color:#b42318">${money(a.amount)}</div></div>`).join('')}
  </div>` : ''}
  <div class="section-head"><h2>الزيارات المكتملة</h2></div>
  <div class="card mb-2" data-t="earn-ledger">
    ${visits.length ? visits.slice(0, 8).map(b => `<div class="list-row"><div class="ic">${icon('money')}</div>
      <div class="grow"><div class="strong" style="font-size:13px">${esc(serviceOf(b.serviceId).ar)}${b.demo ? ' <span class="badge badge-gray" data-t="demo-chip">مثال</span>' : ''}</div><div class="tiny">${fmtDate(b.at)} · ${esc(b.patient.name)}</div></div>
      <div class="strong">${money(nurseNet(b))}</div></div>`).join('') : '<p class="tiny">لسه مفيش زيارات مكتملة — أول زيارة تخلّصها هتظهر هنا بصافيها.</p>'}
  </div>
  <div class="section-head"><h2>سجل شهري</h2><a class="link-more" href="#/nurse/schedule">الجدول</a></div>
  <div class="card" data-t="month-log">
    ${monthLog().length ? monthLog().map(m => `<div class="list-row" data-t="month-${m.key}"><div class="ic">${icon('calendar')}</div>
      <div class="grow"><div class="strong" style="font-size:13px">${m.label}</div><div class="tiny">${countAr(m.n, ['زيارة مكتملة', 'زيارتين مكتملتين', 'زيارات مكتملة', 'زيارة مكتملة'])}</div></div>
      <div class="strong">${money(m.net)}</div></div>`).join('') : '<p class="tiny">لسه مفيش زيارات مكتملة — أول زيارة تخلصها هتظهر هنا بالشهر.</p>'}
  </div>`;
}

/* شكاوى الزيارات: الممرضة بتشوف الشكوى ونتيجتها — القرار عند الأدمن */
export function nurseDisputes() {
  const mine = (state.admin.disputes || []).filter(d => {
    const b = bookingById(d.bookingId);
    return b && b.nurseId === 'me';
  }).sort((a, b) => new Date(b.at) - new Date(a.at));
  const open = mine.filter(d => d.status === 'open').length;
  return `
  <a class="btn-link mb-2" href="#/nurse" style="display:inline-block">→ لوحتي</a>
  <h1 class="h1 mb-2">شكاوى الزيارات</h1>
  <div class="card mb-2"><div class="row-between"><div><div class="tiny">شكاوى على زياراتك</div>
    <div class="strong" style="font-size:22px" data-t="disputes-count">${countAr(mine.length, ['شكوى', 'شكوتين', 'شكاوى', 'شكوى'])}</div></div>
    <span class="badge ${open ? 'badge-amber' : 'badge-green'}">${open ? countAr(open, ['شكوى قيد المراجعة', 'شكوتين قيد المراجعة', 'شكاوى قيد المراجعة', 'شكوى قيد المراجعة']) : 'مفيش شكاوى مفتوحة'}</span></div>
    <p class="tiny mt-1">المراجعة والقرار عند فريق الجودة. انت بتشوف الشكوى ونتيجتها بس.</p></div>
  <div class="stack" data-t="nurse-disputes">
    ${mine.length ? mine.map(d => {
      const b = bookingById(d.bookingId);
      return `<div class="card" data-t="nd-${d.id}">
        <div class="row-between"><div class="strong">${esc(d.reason)}</div>
          <span class="badge ${d.status === 'open' ? 'badge-amber' : 'badge-green'}">${d.status === 'open' ? 'قيد المراجعة' : 'محلولة'}</span></div>
        <div class="tiny mt-1">${esc(d.id)} · حجز ${esc(d.bookingId)} · ${fmtDate(d.at)}${d.demo ? ' · <span class="badge badge-gray">مثال</span>' : ''}</div>
        ${d.text ? `<p class="tiny mt-1">${esc(d.text)}</p>` : ''}
        ${b ? `<a class="btn btn-outline btn-sm mt-2" href="#/nurse/visit/${b.id}" data-t="nd-open-${d.id}">افتح الزيارة</a>` : ''}
        ${d.status === 'open' ? '' : `<p class="tiny mt-1 teal" data-t="nd-res-${d.id}">${esc(d.resolution || '')}</p>`}
      </div>`;
    }).join('') : emptyState('badge', 'مفيش شكاوى على زياراتك', 'لو مريض عمل شكوى على زيارة، هتلاقيها هنا بنتيجتها.', '#/nurse')}
  </div>`;
}

export function nurseProfile() {
  const n = me();
  return `
  <h1 class="h1 mb-2">الملف الشخصي</h1>
  <div class="card">
    <div class="row mb-2">${avatar({ ...n, status: 'now' }, 'avatar-lg')}
      <div><div class="strong">${esc(n.name)}</div><div class="tiny">${countAr(nurseVisitCount(n), ['زيارة', 'زيارتين', 'زيارات', 'زيارة'])}</div></div></div>
    <div class="field"><label class="label" for="n-name">الاسم كما يظهر للمرضى</label>
      <input class="input" id="n-name" data-t="nurse-name-input" value="${esc(n.name)}" data-nurse="name"></div>
    <div class="field"><label class="label" for="n-exp">سنين الخبرة</label>
      <input class="input" id="n-exp" type="number" data-t="nurse-exp-input" value="${n.exp}" data-nurse="exp"></div>
    <div class="field"><label class="label" for="n-bio">نبذة</label>
      <textarea class="textarea" id="n-bio" data-t="nurse-bio-input" data-nurse="bio">${esc(n.bio)}</textarea></div>
    <div class="field"><label class="label" for="n-radius">نطاق التغطية (كم)</label>
      <input class="input" id="n-radius" type="number" min="1" max="40" data-t="nurse-radius-input" value="${n.radius}" data-nurse="radius"></div>
    <div class="row-between" style="padding:8px 0"><div><div class="strong" style="font-size:13.5px">متاح في الليل</div><div class="tiny">زيارات بين ١٠ مساءً و٦ صباحًا</div></div>
      <button class="switch" role="switch" aria-checked="${n.night}" data-act="nurseNight" data-t="nurse-night-switch" aria-label="متاح بالليل"></button></div>
    <button class="btn btn-primary btn-block mt-2" data-act="saveNurseProfile" data-t="save-nurse-profile">حفظ</button>
  </div>`;
}

export function nursePricing() {
  const n = me();
  return `
  <h1 class="h1 mb-2">أسعار الخدمات</h1>
  <p class="sub mb-2">حدد سعرك لكل خدمة. المنصة بتاخد عمولة ${arDigits(state.admin.commission)}٪ من كل زيارة.</p>
  <div class="card">
    ${Object.keys(n.pricing).map(id => {
      const s = serviceOf(id);
      return `<div class="list-row"><div class="ic">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
        <div class="grow"><div class="strong" style="font-size:13px">${esc(s.ar)}</div><div class="tiny">السعر المعروض للمرضى ${money(priceOf(id))}</div></div>
        <input class="input" style="width:100px;min-height:40px" type="number" value="${n.pricing[id]}" data-price="${id}" data-t="price-${id}"></div>`;
    }).join('')}
    <button class="btn btn-primary btn-block mt-2" data-act="savePrices" data-t="save-prices">حفظ الأسعار</button>
  </div>`;
}

export function nurseCoverage() {
  const n = me();
  return `
  <h1 class="h1 mb-2">مناطق التغطية</h1>
  <p class="sub mb-2">اختار المناطق اللي تقدر توصلها في الوقت.</p>
  ${GOVERNORATES.map(g => `<div class="card mb-2"><div class="label mb-1">${esc(g.ar)}</div>
    <div class="row wrap" style="gap:6px">${g.areas.map(a => `<button class="chip chip-sm ${n.areas.includes(a.id) ? 'active' : ''}" data-act="toggleArea" data-id="${a.id}" data-t="cov-${a.id}">${esc(a.ar)}</button>`).join('')}</div></div>`).join('')}
  <button class="btn btn-primary btn-block" data-act="saveCoverage" data-t="save-coverage">حفظ المناطق</button>`;
}

export function nurseDocs() {
  const n = me();
  const items = [['licence', 'كارنيه التمريض', 'صورة الكارنيه سارية'], ['nationalId', 'بطاقة الرقم القومي', 'وش وضهر'], ['degree', 'شهادة التخرج', 'بكالوريوس أو دبلوم تمريض'], ['selfie', 'صورة شخصية', 'صورة واضحة للوجه']];
  const allOk = items.every(([k]) => n.docs[k] === 'uploaded');
  return `
  <h1 class="h1 mb-2">المستندات والتوثيق</h1>
  <div class="banner ${n.approved ? 'banner-info' : 'banner-warn'} mb-2">${icon(n.approved ? 'check' : 'alert')}
    <span>${n.approved ? 'حسابك موثّق ومقبول على المنصة.' : 'حسابك قيد المراجعة — فريق الجودة بيراجع المستندات قبل تفعيل الحساب.'}</span></div>
  <div class="card">
    ${items.map(([k, t, sub]) => `<div class="list-row"><div class="ic">${icon('doc')}</div>
      <div class="grow"><div class="strong" style="font-size:13px">${t}</div><div class="tiny">${sub}</div></div>
      ${n.docs[k] === 'uploaded' ? '<span class="badge badge-green">مرفوع</span>' : `<button class="btn btn-outline btn-sm" data-act="uploadDoc" data-k="${k}" data-t="upload-${k}">ارفع</button>`}</div>`).join('')}
    <div class="banner banner-info mt-2">${icon('lock')}<span>المستندات بتتراجع من فريق الجودة، ورقم الترخيص مش بيتعرض للعامة.</span></div>
    <button class="btn btn-primary btn-block mt-2" data-act="submitDocs" data-t="submit-docs" ${allOk ? '' : 'aria-disabled="true"'}>إرسال للمراجعة</button>
  </div>`;
}

export function joinForm() {
  return `
  <h1 class="h1 mb-1">انضم كممرض</h1>
  <p class="sub mb-2">سجّل بياناتك، وفريق الجودة هيراجع المستندات ويتواصل معاك.</p>
  <div class="card">
    <div class="field"><label class="label" for="j-name">الاسم <span class="req">*</span></label>
      <input class="input" id="j-name" data-t="join-name" placeholder="الاسم بالكامل" data-join="name"></div>
    <div class="field"><label class="label" for="j-phone">الموبايل <span class="req">*</span></label>
      <input class="input" id="j-phone" type="tel" data-t="join-phone" placeholder="01xxxxxxxxx" data-join="phone"></div>
    <div class="field"><label class="label" for="j-exp">سنين الخبرة</label>
      <input class="input" id="j-exp" type="number" min="0" max="50" data-t="join-exp" value="3" data-join="exp"></div>
    <div class="field"><label class="label">التخصصات</label>
      <div class="row wrap" style="gap:6px">${SERVICES.slice(0, 8).map(s => `<button class="chip chip-sm" data-act="joinSpec" data-id="${s.id}" data-t="jspec-${s.id}">${esc(s.ar)}</button>`).join('')}</div></div>
    <div class="field"><label class="label">مناطق التغطية</label>
      <div class="row wrap" style="gap:6px">${ALL_AREAS.slice(0, 10).map(a => `<button class="chip chip-sm" data-act="joinArea" data-id="${a.id}" data-t="jarea-${a.id}">${esc(a.ar)}</button>`).join('')}</div></div>
    <div class="banner banner-info">${icon('info')}<span>رقم الترخيص بيتطلب بعد المراجعة الأولية في نسخة الإنتاج. النسخة التجريبية مش بتطلب أرقام حقيقية.</span></div>
    <button class="btn btn-primary btn-block mt-2" data-act="submitJoin" data-t="submit-join">إرسال الطلب</button>
  </div>`;
}
