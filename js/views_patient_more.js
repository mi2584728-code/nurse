/* شاشات المريض الثانوية: التقييم، الإيصال، التقرير، المساعدة، الإشعارات.
   ملف منفصل بيتحمّل عند الطلب — مش على مسار أول شاشة. */
import { SERVICES, NURSES, ALL_AREAS, CATEGORIES, FAQ, REVIEWS, REVIEW_TAGS, BRAND, PROMOS, CANCEL_FEE_PCT } from './data.js';
import { state, serviceOf, nurseOf, areaOf, quote, bookingById, STATUS, toggleFav, priceOf, serviceActive, activeServices, nursesList, walletBalance } from './store.js';
import { icon, esc, money, num, arDigits, fmtDate, fmtDateY, fmtTime, stars, avatar, emptyState, countAr, plural } from './ui.js';
import { humanLeft } from './app.js';
import { addressText, payName, vitalFlags, rel } from './views_patient.js';

const svcById = id => serviceOf(id);

export function rate(id) {
  const b = bookingById(id);
  if (!b) return emptyState('alert', 'الحجز مش موجود', '', '');
  const n = b.nurseId ? nurseOf(b.nurseId) : null;
  if (b.rating) {
    return `<div class="card card-pad-lg center"><div class="empty" style="padding:10px">
      <div class="ic">${icon('check')}</div><h3>شكرًا لتقييمك</h3>
      <p>قيّمت ${esc(n ? n.short : 'الزيارة')} بـ ${arDigits(b.rating.stars)} من ٥.</p></div>
      <a class="btn btn-outline btn-block mt-2" href="#/orders">رجوع للحجوزات</a></div>`;
  }
  const picked = state.uiRate || { stars: 0, tags: [] };
  return `
  <a class="btn-link mb-2" href="#/orders" style="display:inline-block">→ رجوع</a>
  <h1 class="h1 mb-2">قيّم الزيارة</h1>
  <div class="card">
    <div class="row">${n ? avatar(n) : ''}<div><div class="strong">${esc(n ? n.name : 'الممرض')}</div><div class="tiny">${esc(svcById(b.serviceId).ar)} · ${fmtDate(b.at)}</div></div></div>
    <div class="mt-3 center">
      <p class="sub mb-2">التقييم</p>
      <div class="row" style="justify-content:center;gap:6px" data-t="star-picker">
        ${[1, 2, 3, 4, 5].map(i => `<button data-act="star" data-v="${i}" aria-label="${i} نجوم" style="font-size:30px;line-height:1;color:${i <= picked.stars ? '#f0a92c' : 'var(--line)'}" data-t="star-${i}">★</button>`).join('')}
      </div>
      <p class="tiny mt-1" data-t="star-label">${picked.stars ? ['', 'سيء', 'مقبول', 'كويس', 'ممتاز', 'ممتاز جدًا'][picked.stars] : 'اختار تقييم'}</p>
    </div>
    <div class="divider"></div>
    <p class="label mb-1">إيه اللي عجبك؟</p>
    <div class="row wrap" style="gap:6px">
      ${REVIEW_TAGS.map(t => `<button class="chip chip-sm ${picked.tags.includes(t) ? 'active' : ''}" data-act="rtag" data-v="${esc(t)}" data-t="rtag-${esc(t)}">${esc(t)}</button>`).join('')}
    </div>
    <div class="field mt-2"><label class="label" for="rate-text">تعليق (اختياري)</label>
      <textarea class="textarea" id="rate-text" data-t="rate-text" placeholder="اكتب تجربتك مع الممرض…">${esc(picked.text || '')}</textarea></div>
    <div class="field"><label class="label">بقشيش للممرض (اختياري)</label>
      <div class="row wrap" style="gap:6px">
        ${[0, 10, 20, 50].map(v => `<button class="chip chip-sm ${picked.tip === v ? 'active' : ''}" data-act="tip" data-v="${v}" data-t="tip-${v}">${v === 0 ? 'بدون' : money(v)}</button>`).join('')}
      </div></div>
    <button class="btn btn-primary btn-block btn-lg" data-act="submitRate" data-id="${b.id}" data-t="submit-rate">إرسال التقييم</button>
  </div>`;
}

export function receipt(id) {
  const b = bookingById(id);
  if (!b) return emptyState('alert', 'الحجز مش موجود', '', '');
  const s = svcById(b.serviceId); const n = b.nurseId ? nurseOf(b.nurseId) : null;
  return `
  <div class="row-between mb-2 no-print"><h1 class="h1">الإيصال</h1><button class="btn btn-outline btn-sm" data-act="print" data-t="print">${icon('print')} طباعة</button></div>
  <div class="card card-pad-lg" data-t="receipt">
    <div class="row-between">
      <div class="row"><div class="brand-mark">${icon('pulse', '')}</div><div><div class="strong">Nurse</div><div class="tiny">تمريض منزلي</div></div></div>
      <div class="tiny" style="text-align:end">إيصال رقم<br><b class="mono">${b.id}</b></div>
    </div>
    <div class="divider"></div>
    <div class="price-line"><span>التاريخ</span><b>${fmtDate(b.at)} · ${fmtTime(b.at)}</b></div>
    <div class="price-line"><span>الخدمة</span><b>${esc(s.ar)}</b></div>
    <div class="price-line"><span>الممرض</span><b>${esc(n ? n.name : '—')}</b></div>
    <div class="price-line"><span>المريض</span><b>${esc(b.patient.name)}</b></div>
    <div class="price-line"><span>العنوان</span><b style="max-width:58%;text-align:end">${esc(addressText(b.addressId))}</b></div>
    <div class="divider"></div>
    <div class="price-line"><span>سعر الخدمة</span><span>${money(b.price.base)}</span></div>
    ${b.price.areaFee ? `<div class="price-line"><span>فرق المنطقة</span><span>${money(b.price.areaFee)}</span></div>` : ''}
    ${b.price.nightFee ? `<div class="price-line"><span>زيادة الليل</span><span>${money(b.price.nightFee)}</span></div>` : ''}
    ${b.price.urgentFee ? `<div class="price-line"><span>استعجال</span><span>${money(b.price.urgentFee)}</span></div>` : ''}
    ${b.price.nurseAdj ? `<div class="price-line"><span>فرق خبرة الممرض</span><span>${money(b.price.nurseAdj)}</span></div>` : ''}
    ${b.price.discount ? `<div class="price-line discount"><span>خصم ${esc(b.promo || '')}</span><span>−${money(b.price.discount)}</span></div>` : ''}
    ${b.tip ? `<div class="price-line"><span>بقشيش</span><span>${money(b.tip)}</span></div>` : ''}
    <div class="price-line total"><span>الإجمالي</span><span data-t="receipt-total">${money(b.price.total)}</span></div>
    <div class="price-line"><span>طريقة الدفع</span><b>${payName(b.payment)}</b></div>
    ${(() => {
      if (b.status !== 'cancelled') return '';
      const fee = (b.timeline || []).find(x => x.k === 'fee');
      const refund = (b.timeline || []).find(x => x.k === 'refund');
      return `<div class="divider"></div>
      <div class="price-line"><span>حالة الحجز</span><b class="red" data-t="receipt-status">ملغي${b.cancelReason ? ' — ' + esc(b.cancelReason) : ''}</b></div>
      ${fee ? `<div class="price-line"><span>خصم إلغاء ${arDigits(CANCEL_FEE_PCT)}٪</span><span data-t="receipt-fee">−${money(fee.amount)}</span></div>` : ''}
      ${refund ? `<div class="price-line"><span>اترجّع لرصيد Nurse</span><span data-t="receipt-refund">${money(refund.amount)}</span></div>` : ''}
      ${(fee || refund) ? '' : '<p class="tiny mt-1">مفيش مبلغ مدفوع على الحجز ده، فمفيش استرجاع.</p>'}`;
    })()}
    <p class="tiny mt-3">إيصال من نسخة عرض تجريبية — مش مستند ضريبي ومفيش أي مبلغ حقيقي اتحصل.</p>
  </div>
  ${disputeBlock(b)}`;
}

/* الشكوى: على زيارة ليها سجل بس (مكتملة أو ملغية)، وواحدة لكل زيارة */
function disputeBlock(b) {
  if (b.status !== 'completed' && b.status !== 'cancelled') return '';
  const d = (state.admin.disputes || []).find(x => x.bookingId === b.id);
  if (d) {
    const open = d.status === 'open';
    return `<div class="card mt-2" data-t="dispute-box">
      <div class="row-between"><div class="strong">${open ? 'شكوتك تحت المراجعة' : 'نتيجة الشكوى'}</div>
        <span class="badge ${open ? 'badge-amber' : 'badge-green'}">${open ? 'قيد المراجعة' : 'محلولة'}</span></div>
      <p class="tiny mt-1">${esc(d.reason)}${d.text ? ' — ' + esc(d.text) : ''}</p>
      ${open ? '<p class="tiny mt-1">فريق الجودة بيراجع الشكوى وهنبعتلك النتيجة.</p>' : `<p class="tiny mt-1 teal" data-t="dispute-result">${esc(d.resolution || '')}</p>`}
    </div>`;
  }
  return `<div class="card mt-2" data-t="dispute-box">
    <div class="strong">عندك مشكلة في الزيارة دي؟</div>
    <p class="tiny mt-1">تقدر تعمل شكوى على الزيارة، وفريق الجودة بيراجعها ويرد عليك.</p>
    <button class="btn btn-outline btn-block mt-2" data-act="openDispute" data-id="${b.id}" data-t="open-dispute">تقديم شكوى</button>
  </div>`;
}

export function report(id) {
  const b = bookingById(id);
  if (!b) return emptyState('alert', 'التقرير مش موجود', '', '');
  const v = b.vitals || {};
  const n = b.nurseId ? nurseOf(b.nurseId) : null;
  return `
  <a class="btn-link mb-2 no-print" href="#/orders" style="display:inline-block">→ حجوزاتي</a>
  <div class="row-between mb-2 no-print"><h1 class="h1">تقرير الزيارة</h1>
    <button class="btn btn-outline btn-sm" data-act="print" data-t="print-report">${icon('print')} طباعة / PDF</button></div>
  <div class="print-head">
    <div class="row-between">
      <div><div class="ph-brand">Nurse</div><div class="tiny">تمريض منزلي — تقرير زيارة</div></div>
      <div class="tiny" style="text-align:end">رقم الحجز <b class="mono">${esc(b.id)}</b><br>${fmtDateY(b.at)} · ${fmtTime(b.at)}</div>
    </div>
    <div class="ph-line"></div>
  </div>
  <div class="card mb-2" data-t="report-card">
    <div class="row-between"><div><div class="strong">${esc(svcById(b.serviceId).ar)}</div><div class="tiny">${fmtDateY(b.at)} · ${fmtTime(b.at)}</div></div>
      <span class="badge badge-green">مكتملة</span></div>
    <div class="divider"></div>
    <div class="row-between"><span class="tiny">الممرض</span><b>${esc(n ? n.name : '—')}</b></div>
    <div class="row-between"><span class="tiny">المريض</span><b>${esc(b.patient.name)}</b></div>
  </div>
  <div class="card mb-2"><div class="strong mb-2">العلامات الحيوية</div>
    <div class="vitals-grid">
      ${[['الضغط', v.bpSys ? arDigits(v.bpSys) + '/' + arDigits(v.bpDia) : '—'], ['النبض', v.pulse ? arDigits(v.pulse) : '—'], ['الحرارة', v.temp ? num(v.temp) : '—'], ['الأكسجين', v.spo2 ? arDigits(v.spo2) + '٪' : '—'], ['السكر', v.glucose ? arDigits(v.glucose) : '—']].map(([k, val]) => `<div class="kpi"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('')}
    </div></div>
  <div class="card"><div class="strong mb-1">ملاحظات الممرض</div><p class="tiny" data-t="report-text">${esc(b.report || 'مفيش ملاحظات مسجلة.')}</p></div>
  <div class="card mb-2" data-t="report-flags">
    <div class="strong mb-1">التوصيات</div>
    ${(() => { const f = vitalFlags(v); return f.length
      ? `<div class="banner banner-warn mb-2">${icon('alert')}<span>${f.join(' · ')} — يفضل متابعة الطبيب المعالج.</span></div>
         <p class="tiny">كمّل الأدوية في مواعيدها، وسجّل القياسات يوميًا لحد الزيارة الجاية.</p>`
      : `<p class="tiny">كل القياسات في المدى الطبيعي. كمّل الأدوية في مواعيدها، واطلب زيارة تانية لو ظهرت أي أعراض جديدة.</p>`; })()}
  </div>
  <div class="card" data-t="report-next">
    <div class="strong mb-1">الزيارة القادمة</div>
    ${(() => {
      const up = state.bookings.filter(x => x.id !== b.id && !['completed', 'cancelled'].includes(x.status) && new Date(x.at).getTime() > Date.now())
        .sort((a2, b2) => new Date(a2.at) - new Date(b2.at))[0];
      return up ? `<div class="row-between"><span class="tiny">${esc(svcById(up.serviceId).ar)}</span><b>${fmtDateY(up.at)} · ${fmtTime(up.at)}</b></div>`
        : `<p class="tiny">مفيش زيارة قادمة محجوزة. <a class="btn-link" href="#/services">احجز زيارة</a></p>`;
    })()}
  </div>
  <div class="sign-row">
    <div class="sign-box"><span>توقيع الممرض</span><b>${esc(n ? n.name : '—')}</b></div>
    <div class="sign-box"><span>توقيع المريض / ولي الأمر</span><b class="sign-line"></b></div>
  </div>
  <p class="tiny mt-2">${icon('lock')} التقرير بيظهر لصاحب الحجز بس في النسخة التجريبية.</p>
  <div class="print-foot" data-t="print-foot">تقرير زيارة إلكتروني — Nurse · رقم الحجز ${esc(b.id)} · ${fmtDateY(b.at)}</div>`;
}

/* الملف الطبي: كل الزيارات والقياسات لمريض واحد من حجوزاته الحقيقية */
export function help() {
  return `
  <h1 class="h1 mb-2">المساعدة والأسئلة</h1>
  <div class="banner banner-danger mb-2">${icon('alert')}<span><b>حالة طارئة؟</b> اتصل بـ ١٢٣ فورًا. المنصة مش بديل عن الطبيب المعالج ولا عن الطوارئ.</span></div>
  <div class="card mb-2" data-t="help-pricing">
    <div class="strong mb-1">السعر بيتحدد إزاي</div>
    <p class="tiny">سعر الخدمة + فرق المنطقة + زيادة الليل (١٠م–٦ص) + زيادة الاستعجال لو حجزت "دلوقتي". الإجمالي بيظهر قبل التأكيد ومفيش أي مبلغ بيتضاف بعد الزيارة.</p>
  </div>
  <div class="card mb-2" data-t="help-cancel">
    <div class="strong mb-1">سياسة الإلغاء</div>
    <p class="tiny">لو ألغيت قبل ما أي ممرض يقبل الحجز، المبلغ اللي دفعته من رصيد Nurse بيرجع لك كامل — حتى لو الميعاد عدّى ومحدش قبل. لو الممرض قبل الحجز أو اتحرك، بيتخصم ${arDigits(CANCEL_FEE_PCT)}٪ وبيرجع لك ${arDigits(100 - CANCEL_FEE_PCT)}٪. الحجز بالكاش مش بيتأثر، والرقم بيظهر لك قبل تأكيد الإلغاء.</p>
  </div>
  <div class="card">
    ${FAQ.map((f, i) => `<details style="padding:8px 0;border-bottom:1px solid var(--line-2)" data-t="faq-${i}"><summary style="font-weight:600;cursor:pointer">${esc(f.q)}</summary><p class="tiny mt-1">${esc(f.a)}</p></details>`).join('')}
  </div>
  <div class="section-head"><h2>كلّمنا</h2></div>
  <div class="card">
    <button class="list-row" data-act="support" data-t="help-support"><div class="ic">${icon('chat')}</div>
      <div class="grow" style="text-align:start"><div class="strong" style="font-size:13.5px">كلّم الدعم</div>
      <div class="tiny">${esc(BRAND.supportHours)} · اكتب رسالتك وهنرد عليك</div></div>${icon('chevron', 'chev')}</button>
    <button class="list-row" data-act="emergency" data-t="help-emergency"><div class="ic" style="background:#fdeceb;color:var(--red)">${icon('alert')}</div>
      <div class="grow" style="text-align:start"><div class="strong" style="font-size:13.5px">حالة طارئة</div>
      <div class="tiny">أرقام الطوارئ وإسعاف الإسكندرية</div></div>${icon('chevron', 'chev')}</button>
  </div>`;
}

export function notifications(role = 'patient') {
  const q = (state.uiNotifQ || '').trim();
  const onlyUnread = state.uiNotifUnread === true;
  const me = role || 'patient';
  /* العدّاد والقائمة من نفس الاستعلام: كل اللي بيخص الدور ده */
  const mine = state.notifications.filter(n => (n.to || 'patient') === me);
  const unreadMine = mine.filter(n => !n.read).length;
  const list = mine.filter(n => (!onlyUnread || !n.read) && (!q || (n.title + ' ' + n.body).includes(q)));
  return `
  <div class="row-between mb-2"><h1 class="h1">الإشعارات</h1><button class="btn-link" data-act="markRead" data-t="mark-read">علّم الكل كمقروء</button></div>
  <div class="input-icon mb-2">${icon('search')}
    <input class="input" data-notif-q value="${esc(q)}" placeholder="ابحث في الإشعارات" aria-label="بحث في الإشعارات" data-t="notif-search">
  </div>
  <div class="chips mb-2">
    <button class="chip chip-sm ${onlyUnread ? '' : 'active'}" data-act="notifFilter" data-v="all" data-t="nf-all">الكل</button>
    <button class="chip chip-sm ${onlyUnread ? 'active' : ''}" data-act="notifFilter" data-v="unread" data-t="nf-unread">غير مقروء (${arDigits(unreadMine)})</button>
  </div>
  <div class="stack" data-t="notif-list">
    ${list.length ? list.map(n => {
      const inner = `<div class="row-between"><div class="row" style="gap:8px"><span class="n-dot ${esc(n.read ? 'read' : '')}"></span><div class="strong" style="font-size:13.5px">${esc(n.title)}</div></div><span class="tiny">${rel(n.at)}</span></div>
      <p class="tiny mt-1">${esc(n.body)}</p>
      ${n.muted ? `<p class="tiny mt-1" data-t="notif-muted">${icon('bell')} القناة دي متوقفة من إعداداتك (${esc(n.channel === 'email' ? 'إيميل' : n.channel === 'push' ? 'إشعارات المتصفح' : n.channel === 'marketing' ? 'عروض' : n.channel || '')}) — الإشعار متسجل هنا بس.</p>` : ''}
      <div class="row-between mt-1">
        ${n.link ? '<span class="btn-link">افتح</span>' : '<span></span>'}
        ${n.read ? '<span class="tiny">مقروء</span>' : `<button class="btn btn-ghost btn-sm" data-act="markReadOne" data-id="${n.id}" data-t="read-${n.id}">علّم كمقروء</button>`}
      </div>`;
      return `<div class="card notif ${n.read ? '' : 'unread'}" data-t="notif" data-act="openNotif" data-id="${n.id}" data-href="${esc(n.link || '')}" role="button" tabindex="0">${inner}</div>`;
    }).join('') : emptyState('bell', 'مفيش إشعارات', 'هنبلغك أول ما يبقى في حاجة.')}
  </div>`;
}
