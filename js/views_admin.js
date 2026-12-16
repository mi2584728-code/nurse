/* لوحة الإدارة: نظرة عامة، الموافقات، الحجوزات، الشكاوى، المدفوعات، الكتالوج، العروض، التقارير. */
import { SERVICES, NURSES, ALL_AREAS, GOVERNORATES, CATEGORIES, PROMOS } from './data.js';
import { state, save, serviceOf, nurseOf, log, notify, quote, STATUS, nursesList, priceOf, serviceActive } from './store.js';
import { icon, esc, money, arDigits, fmtDate, fmtTime, stars, avatar, emptyState, toast, openSheet, closeSheet, countAr } from './ui.js';

/* الإيراد الصافي: المكتمل ناقص اللي اترجّع فعلًا للرصيد (الكاش ما اتحصّلش أصلًا فمش داخل) */
const revenueGross = () => state.bookings.filter(b => b.status === 'completed').reduce((s, b) => s + b.price.total, 0);
const refundedTotal = () => state.bookings.filter(b => b.refundedAt && b.refundToWallet).reduce((s, b) => s + (b.refundAmount || 0), 0);
const revenue = () => revenueGross() - refundedTotal();
/* العمولة اللي اتسجلت فعليًا على الحجوزات المكتملة اللي ما اترجعتش — مش إعادة حساب بنسبة النهاردة */
const commission = () => Math.round(state.bookings.filter(b => b.status === 'completed' && !b.refundedAt).reduce((s, b) => s + ((b.price && b.price.commission) || 0), 0));

export function adminHome() {
  const pendingAp = state.admin.approvals.filter(a => a.status === 'pending').length;
  const openDisputes = state.admin.disputes.filter(d => d.status === 'open').length;
  const pendingPayouts = state.admin.payouts.filter(p => p.status === 'pending');
  const active = state.bookings.filter(b => !['completed', 'cancelled'].includes(b.status)).length;
  return `
  <div class="row-between mb-2"><div><div class="tiny">لوحة الإدارة</div><h1 class="h1" data-t="admin-title">نظرة عامة</h1></div>
    <span class="badge badge-blue">نسخة تجريبية</span></div>

  <div class="grid grid-2 mb-2">
    <div class="kpi"><div class="k">إجمالي الحجوزات</div><div class="v" data-t="kpi-bookings">${arDigits(state.bookings.length)}</div><div class="d">${arDigits(active)} جارية</div></div>
    <div class="kpi"><div class="k">إيراد الزيارات المكتملة</div><div class="v" data-t="kpi-revenue">${money(revenue())}</div><div class="d teal">صافي بعد ${money(refundedTotal())} استرجاعات · محتسبة على الحجوزات = ${money(commission())} · النسبة الحالية ${arDigits(state.admin.commission)}٪</div></div>
    <div class="kpi"><div class="k">ممرضين على المنصة</div><div class="v">${arDigits(nursesList().length)}</div><div class="d">${arDigits(pendingAp)} طلب انضمام</div></div>
    <div class="kpi"><div class="k">شكاوى مفتوحة</div><div class="v" data-t="kpi-disputes">${arDigits(openDisputes)}</div><div class="d">${arDigits(pendingPayouts.length)} طلب صرف</div></div>
  </div>

  <div class="section-head"><h2>محتاج إجراء</h2></div>
  <div class="card">
    <a class="list-row" href="#/admin/approvals" data-t="go-approvals"><div class="ic">${icon('badge')}</div><div class="grow"><div class="strong" style="font-size:13.5px">موافقات الممرضين</div><div class="tiny">${arDigits(pendingAp)} طلب مستني مراجعة</div></div>${icon('chevron', 'chev')}</a>
    <a class="list-row" href="#/admin/disputes" data-t="go-disputes"><div class="ic">${icon('alert')}</div><div class="grow"><div class="strong" style="font-size:13.5px">الشكاوى</div><div class="tiny">${arDigits(openDisputes)} شكوى مفتوحة</div></div>${icon('chevron', 'chev')}</a>
    <a class="list-row" href="#/admin/payouts" data-t="go-payouts"><div class="ic">${icon('wallet')}</div><div class="grow"><div class="strong" style="font-size:13.5px">طلبات الصرف</div><div class="tiny">${arDigits(pendingPayouts.length)} طلب بقيمة ${money(pendingPayouts.reduce((s, p) => s + p.amount, 0))}</div></div>${icon('chevron', 'chev')}</a>
  </div>

  <div class="section-head"><h2>آخر الحجوزات</h2><a class="link-more" href="#/admin/bookings">الكل</a></div>
  <div class="card">
    ${state.bookings.slice(0, 5).map(b => `<div class="list-row"><div class="ic">${icon(CATEGORIES.find(c => c.id === serviceOf(b.serviceId).cat).icon)}</div>
      <div class="grow"><div class="strong" style="font-size:13px">${esc(serviceOf(b.serviceId).ar)}</div><div class="tiny">${esc(b.id)} · ${fmtTime(b.at)}</div></div>
      <div style="text-align:end"><div class="strong" style="font-size:13px">${money(b.price.total)}</div><span class="tiny">${STATUS[b.status].ar}</span></div></div>`).join('')}
  </div>`;
}

export function adminApprovals() {
  const list = state.admin.approvals;
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">موافقات الممرضين</h1>
  <div class="stack" data-t="approvals-list">
    ${list.map(a => `<div class="card" data-t="approval-${a.id}">
      <div class="row-between"><div class="row"><div class="avatar" style="background:#0e7f78">${esc(a.name.replace(/^أ\.\s*/, '').slice(0, 2))}</div>
        <div><div class="strong">${esc(a.name)}</div><div class="tiny">${arDigits(a.exp)} سنة خبرة${a.areas.length ? ' · ' + a.areas.map(x => (ALL_AREAS.find(y => y.id === x) || {}).ar).join('، ') : ' · مناطق التغطية مش محددة'}</div>
          ${a.specialties && a.specialties.length ? `<div class="tiny">التخصصات: ${a.specialties.map(x => (SERVICES.find(y => y.id === x) || {}).ar || '').filter(Boolean).join('، ')}</div>` : '<div class="tiny">التخصصات مش محددة</div>'}</div></div>
        <span class="badge ${a.status === 'approved' ? 'badge-green' : a.status === 'rejected' ? 'badge-red' : 'badge-amber'}">${a.status === 'approved' ? 'مقبول' : a.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}</span></div>
      <div class="row wrap mt-2" style="gap:6px">
        ${Object.entries(a.docs).map(([k, v]) => `<span class="chip chip-sm ${v === 'uploaded' ? 'active' : ''}">${k === 'licence' ? 'كارنيه' : k === 'nationalId' ? 'رقم قومي' : 'شهادة'} ${v === 'uploaded' ? '✓' : '✗'}</span>`).join('')}
      </div>
      ${a.note ? `<p class="tiny mt-2">${esc(a.note)}</p>` : ''}
      ${a.reviewedAt ? `<p class="tiny mt-2" data-t="review-${a.id}">${a.status === 'approved' ? 'اتقبلت' : 'اترفضت'} بواسطة ${esc(a.reviewedBy || 'مسؤول الجودة')} · ${fmtDate(a.reviewedAt)} · المستندات وقت القرار: ${arDigits(Object.values(a.reviewedDocs || a.docs).filter(v => v === 'uploaded').length)} من ${arDigits(Object.keys(a.reviewedDocs || a.docs).length)}</p>` : ''}
      ${a.status === 'pending' ? `<div class="row mt-2" style="gap:8px">
        <button class="btn btn-outline btn-sm grow" data-act="rejectNurse" data-id="${a.id}" data-t="reject-${a.id}">رفض</button>
        <button class="btn btn-primary btn-sm grow" data-act="approveNurse" data-id="${a.id}" data-t="approve-${a.id}">موافقة</button></div>` : ''}
    </div>`).join('')}
  </div>`;
}

export function adminBookingsList() {
  const q = state.uiAdminQ || '';
  const st = state.uiAdminStatus || 'all';
  const sort = state.uiAdminSort || 'date';
  let list = state.bookings.filter(b => (st === 'all' || b.status === st) && (!q || (b.id + ' ' + b.patient.name + ' ' + serviceOf(b.serviceId).ar).includes(q)));
  list = [...list].sort((a, b) => sort === 'amount' ? b.price.total - a.price.total : new Date(b.at) - new Date(a.at));
  return list;
}

export function adminBookings() {
  const q = state.uiAdminQ || '';
  const st = state.uiAdminStatus || 'all';
  const sort = state.uiAdminSort || 'date';
  const list = adminBookingsList();
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">الحجوزات</h1>
  <div class="input-icon mb-2">${icon('search')}<input class="input" data-t="admin-search" placeholder="ابحث برقم الحجز أو اسم المريض" value="${esc(q)}" data-admin-q></div>
  <div class="chips mb-2">
    ${[['all', 'الكل'], ['searching', 'بندور'], ['accepted', 'مقبول'], ['inprogress', 'جارية'], ['completed', 'مكتملة'], ['cancelled', 'ملغاة']].map(([v, t]) => `<button class="chip chip-sm ${st === v ? 'active' : ''}" data-act="adminFilter" data-v="${v}" data-t="af-${v}">${t}</button>`).join('')}
  </div>
  <div class="row-between mb-2">
    <div class="chips">
      <button class="chip chip-sm ${sort === 'date' ? 'active' : ''}" data-act="adminSort" data-v="date" data-t="asort-date">الأحدث</button>
      <button class="chip chip-sm ${sort === 'amount' ? 'active' : ''}" data-act="adminSort" data-v="amount" data-t="asort-amount">الأعلى قيمة</button>
    </div>
    <button class="btn btn-outline btn-sm" data-act="exportCsv" data-t="export-filtered">${icon('download')} تصدير المعروض (${arDigits(list.length)})</button>
  </div>
  <div class="table-wrap">
    <table class="table" data-t="admin-bookings-table"><thead><tr><th>الحجز</th><th>الخدمة</th><th>المريض</th><th>الموعد</th><th>القيمة</th><th>الحالة</th></tr></thead>
    <tbody>
      ${list.length ? list.map(b => `<tr data-t="ab-${b.id}"><td class="mono">${esc(b.id)}</td><td>${esc(serviceOf(b.serviceId).ar)}</td><td>${esc(b.patient.name)}</td><td>${fmtDate(b.at)} ${fmtTime(b.at)}</td><td class="mono">${money(b.price.total)}</td><td><span class="badge badge-${b.status === 'completed' ? 'green' : b.status === 'cancelled' ? 'red' : 'amber'}">${STATUS[b.status].ar}</span></td></tr>`).join('') : `<tr><td colspan="6" class="tiny">مفيش نتائج</td></tr>`}
    </tbody></table>
  </div>
  <p class="tiny mt-2">${arDigits(list.length)} حجز معروض</p>`;
}

export function adminDisputes() {
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <div class="row-between mb-2"><h1 class="h1">الشكاوى</h1>
    <button class="btn btn-outline btn-sm" data-act="exportDisputesCsv" data-t="export-disputes">${icon('download')} تصدير CSV</button></div>
  <div class="stack" data-t="disputes-list">
    ${state.admin.disputes.map(d => `<div class="card" data-t="dispute-${d.id}">
      <div class="row-between"><div class="strong">${esc(d.reason)}</div><span class="badge ${d.status === 'open' ? 'badge-amber' : 'badge-green'}">${d.status === 'open' ? 'مفتوحة' : 'محلولة'}</span></div>
      <p class="tiny mt-1">${esc(d.text)}</p>
      <div class="row-between mt-2"><span class="tiny">${esc(d.id)} · حجز ${esc(d.bookingId)} · ${fmtDate(d.at)}${d.demo ? ' · <span class="badge badge-gray" data-t="demo-chip">مثال</span>' : ''}</span><span class="strong">${money(d.amount)}</span></div>
      ${d.status === 'open' ? `<div class="row mt-2" style="gap:8px"><button class="btn btn-outline btn-sm grow" data-act="resolveDispute" data-id="${d.id}" data-v="reject" data-t="reject-dispute-${d.id}">رفض الشكوى</button>
        <button class="btn btn-primary btn-sm grow" data-act="resolveDispute" data-id="${d.id}" data-v="refund" data-t="resolve-${d.id}">استرجاع كامل</button></div>`
        : `<p class="tiny mt-2 teal" data-t="resolution-${d.id}">${esc(d.resolution || '')}</p>
           ${d.reviewedAt ? `<p class="tiny" data-t="review-${d.id}">راجعها ${esc(d.reviewedBy || 'مسؤول الجودة')} · ${fmtDate(d.reviewedAt)}</p>` : ''}`}
    </div>`).join('')}
  </div>`;
}

export function adminPayouts() {
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">طلبات الصرف</h1>
  <div class="stack" data-t="payouts-list">
    ${state.admin.payouts.map(p => `<div class="card" data-t="payout-${p.id}">
      <div class="row-between"><div><div class="strong">${esc(p.name)}</div><div class="tiny">${esc(p.id)} · ${fmtDate(p.at)}</div></div>
        <div style="text-align:end"><div class="strong">${money(p.amount)}</div><span class="badge ${p.status === 'paid' ? 'badge-green' : p.status === 'rejected' ? 'badge-red' : 'badge-amber'}">${p.status === 'paid' ? 'اتحول' : p.status === 'rejected' ? 'اتلغى' : 'مستني'}</span></div></div>
      ${p.status === 'rejected' && p.note ? `<p class="tiny mt-1 red">${esc(p.note)}</p>` : ''}
      ${p.status === 'pending' ? `<button class="btn btn-primary btn-sm btn-block mt-2" data-act="payPayout" data-id="${p.id}" data-t="pay-${p.id}">تأكيد التحويل</button>` : ''}
    </div>`).join('')}
  </div>`;
}

export function adminCatalogue() {
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">الكتالوج والأسعار</h1>
  <div class="card mb-2">
    ${state.admin.services.map(s => {
      const svc = serviceOf(s.id);
      return `<div class="list-row" data-t="cat-${s.id}"><div class="ic">${icon(CATEGORIES.find(c => c.id === svc.cat).icon)}</div>
        <div class="grow"><div class="strong" style="font-size:13px">${esc(svc.ar)}</div><div class="tiny">${s.active ? 'ظاهرة للمرضى' : 'موقوفة — مش بتظهر للمرضى'}</div></div>
        <div class="price-field"><input class="input" style="width:84px;min-height:38px" type="number" inputmode="decimal" value="${s.price}" data-cat-price="${s.id}" data-t="catprice-${s.id}" aria-label="سعر ${esc(svc.ar)} بالجنيه"><span class="cur">ج.م</span></div>
        <button class="switch" role="switch" aria-checked="${s.active}" data-act="toggleService" data-id="${s.id}" data-t="toggle-${s.id}" aria-label="تفعيل ${esc(svc.ar)}"></button></div>`;
    }).join('')}
    <button class="btn btn-primary btn-block mt-2" data-act="saveCatalogue" data-t="save-catalogue">حفظ الأسعار</button>
    <p class="tiny center mt-1">السعر اللي بتحفظه هنا هو اللي المريض بيشوفه ويحجز بيه.</p>
  </div>`;
}

export function adminPromos() {
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">أكواد الخصم</h1>
  <div class="stack mb-2" data-t="promos-list">
    ${state.admin.promos.map(p => `<div class="card" data-t="promo-${p.code}">
      <div class="row-between"><div><div class="strong mono">${esc(p.code)}</div><div class="tiny">${esc(p.ar)}</div></div>
        <button class="switch" role="switch" aria-checked="${p.active}" data-act="togglePromo" data-id="${p.code}" data-t="promo-toggle-${p.code}" aria-label="تفعيل ${esc(p.code)}"></button></div>
      <div class="tiny mt-1">استخدامات: ${arDigits(p.uses)} · ${p.active ? 'شغال في الحجز' : 'موقوف'}</div>
    </div>`).join('')}
  </div>
  <div class="card">
    <div class="strong mb-2">كود جديد</div>
    <div class="field"><label class="label">الكود</label><input class="input" data-t="new-promo-code" placeholder="SUMMER20" data-promo="code"></div>
    <div class="field"><label class="label">نسبة الخصم ٪</label><input class="input" type="number" data-t="new-promo-value" value="10" data-promo="value"></div>
    <button class="btn btn-primary btn-block" data-act="addPromo" data-t="add-promo">إضافة</button>
  </div>`;
}

export function adminAreas() {
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">مناطق الخدمة</h1>
  ${GOVERNORATES.map(g => `<div class="card mb-2"><div class="label mb-1">${esc(g.ar)}</div>
    <div class="row wrap" style="gap:6px">${g.areas.map(a => `<button class="chip chip-sm ${state.admin.areasActive[a.id] ? 'active' : ''}" data-act="toggleServiceArea" data-id="${a.id}" data-t="area-toggle-${a.id}">${esc(a.ar)}</button>`).join('')}</div></div>`).join('')}
  <p class="tiny">المنطقة الموقوفة بتتشال من اختيار المنطقة للمريض ومن فورم العنوان الجديد.</p>`;
}

export function adminSettings() {
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">إعدادات المنصة</h1>
  <div class="card mb-2">
    <div class="field"><label class="label" for="comm">عمولة المنصة (٪)</label>
      <input class="input" id="comm" type="number" min="0" max="50" value="${state.admin.commission}" data-t="commission-input" data-admin="commission"></div>
    <button class="btn btn-primary btn-block" data-act="saveCommission" data-t="save-commission">حفظ العمولة</button>
  </div>
  <div class="card">
    <div class="strong mb-1">أدوات</div>
    <a class="list-row" href="#/admin/reports" data-t="go-reports"><div class="ic">${icon('chart')}</div><div class="grow"><div class="strong" style="font-size:13px">التقارير</div><div class="tiny">حجوزات، إيراد، خدمات</div></div>${icon('chevron', 'chev')}</a>
    <a class="list-row" href="#/admin/audit" data-t="go-audit"><div class="ic">${icon('history')}</div><div class="grow"><div class="strong" style="font-size:13px">سجل العمليات</div><div class="tiny">${arDigits(state.admin.audit.length)} عملية</div></div>${icon('chevron', 'chev')}</a>
    <div class="list-row"><div class="ic">${icon('download')}</div><div class="grow"><div class="strong" style="font-size:13px">تصدير الحجوزات CSV</div><div class="tiny">كل الحجوزات بملف</div></div>
      <button class="btn btn-outline btn-sm" data-act="exportCsv" data-t="export-csv">تصدير</button></div>
  </div>`;
}

export function adminReports() {
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const counts = days.map(d => state.bookings.filter(b => new Date(b.at).toDateString() === d.toDateString()).length);
  const max = Math.max(1, ...counts);
  const byService = SERVICES.map(s => ({ s, n: state.bookings.filter(b => b.serviceId === s.id).length })).filter(x => x.n).sort((a, b) => b.n - a.n);
  const byArea = {};
  state.bookings.forEach(b => { const a = (state.addresses.find(x => x.id === b.addressId) || {}).area || 'غير محدد'; byArea[a] = (byArea[a] || 0) + 1; });
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">التقارير</h1>
  <div class="grid grid-2 mb-2">
    <div class="kpi"><div class="k">إيراد مكتمل (صافي)</div><div class="v" data-t="rep-revenue">${money(revenue())}</div><div class="d">الإجمالي ${money(revenueGross())} − استرجاعات ${money(refundedTotal())}</div></div>
    <div class="kpi"><div class="k">عمولة المنصة</div><div class="v" data-t="rep-commission">${money(commission())}</div><div class="d">بدون الزيارات اللي اترجعت</div></div>
    <div class="kpi"><div class="k">متوسط قيمة الحجز</div><div class="v">${money(state.bookings.length ? revenue() / Math.max(1, state.bookings.filter(b => b.status === 'completed').length) : 0)}</div></div>
    <div class="kpi"><div class="k">نسبة الإلغاء</div><div class="v">${arDigits(Math.round(100 * state.bookings.filter(b => b.status === 'cancelled').length / Math.max(1, state.bookings.length)))}٪</div></div>
  </div>
  <div class="card mb-2"><div class="strong mb-2">حجوزات آخر ٧ أيام</div>
    <div class="bar-chart" data-t="bar-chart">
      ${days.map((d, i) => `<div class="bar" style="height:${Math.round(counts[i] / max * 100)}%" title="${counts[i]}"><span>${arDigits(d.getDate())}</span></div>`).join('')}
    </div><div style="height:18px"></div></div>
  <div class="card mb-2" data-t="refund-summary"><div class="strong mb-2">الاسترجاعات</div>
    ${(() => {
      const refunded = state.bookings.filter(b => b.refundedAt);
      const total = refunded.reduce((t, b) => t + (b.refundAmount || 0), 0);
      const openD = (state.admin.disputes || []).filter(d => d.status === 'open').length;
      return `<div class="row-between" style="padding:6px 0"><span class="tiny">زيارات اترجعت</span><span class="badge badge-gray">${countAr(refunded.length, ['زيارة', 'زيارتين', 'زيارات', 'زيارة'])}</span></div>
      <div class="row-between" style="padding:6px 0"><span class="tiny">إجمالي المبالغ المرتجعة</span><span class="badge badge-gray">${money(total)}</span></div>
      <div class="row-between" style="padding:6px 0"><span class="tiny">شكاوى مفتوحة</span><span class="badge badge-gray">${countAr(openD, ['شكوى', 'شكوتين', 'شكاوى', 'شكوى'])}</span></div>
      <p class="tiny mt-1">كل رقم هنا محسوب من الزيارات اللي عليها استرجاع، مش رقم محفوظ.</p>`;
    })()}
  </div>
  <div class="card mb-2"><div class="strong mb-2">أكثر الخدمات</div>
    ${byService.map(({ s, n }) => `<div class="row-between" style="padding:6px 0"><span class="tiny">${esc(s.ar)}</span><span class="badge badge-gray">${arDigits(n)}</span></div>`).join('')}
  </div>
  <div class="card"><div class="strong mb-2">الحجوزات حسب المنطقة</div>
    ${Object.entries(byArea).map(([a, n]) => `<div class="row-between" style="padding:6px 0"><span class="tiny">${esc((ALL_AREAS.find(x => x.id === a) || {}).ar || a)}</span><span class="badge badge-gray">${arDigits(n)}</span></div>`).join('')}
  </div>`;
}

export function adminAudit() {
  return `
  <a class="btn-link mb-2" href="#/admin" style="display:inline-block">→ الإدارة</a>
  <h1 class="h1 mb-2">سجل العمليات</h1>
  <div class="card">
    ${state.admin.audit.map(a => `<div class="list-row"><div class="ic">${icon('history')}</div>
      <div class="grow"><div style="font-size:13px">${esc(a.what)}</div><div class="tiny">${esc(a.who)} · ${fmtDate(a.at)} ${fmtTime(a.at)}</div></div></div>`).join('')}
  </div>`;
}
