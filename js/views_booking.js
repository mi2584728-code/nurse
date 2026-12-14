/* حجز الزيارة: اختيار الخدمة ← الموعد ← العنوان ← المريض ← الدفع والتأكيد. */
import { SERVICES, NURSES, ALL_AREAS, CATEGORIES, PROMOS } from './data.js';
import { state, serviceOf, nurseOf, areaOf, quote, newBooking, save, priceOf, activeServices, walletBalance } from './store.js';
import { icon, esc, money, num, arDigits, fmtDate, fmtTime, stars, avatar, toast, countAr } from './ui.js';

export const STEP_NAMES = ['الخدمة', 'الموعد', 'العنوان', 'المريض', 'الدفع'];

export function ensureDraft(serviceId) {
  if (!state.draft || (serviceId && state.draft.serviceId !== serviceId)) {
    state.draft = {
      serviceId: serviceId || '', nurseId: '', mode: 'now', at: null, slot: '',
      addressId: (state.addresses[0] || {}).id || '', newAddress: null,
      patient: { forSelf: true, name: state.user.name, age: 22, gender: 'm', notes: '', allergies: '' },
      payment: 'cash', promo: '', notes: '', prescription: null, terms: false, step: serviceId ? 1 : 0
    };
  }
  return state.draft;
}

export function booking(params, query) {
  const d = ensureDraft(params.id);
  if (query.nurse && d.nurseId !== query.nurse) { d.nurseId = query.nurse; save(); }
  const step = query.s !== undefined ? Math.max(0, Math.min(4, +query.s)) : (d.step || 0);
  d.step = step;
  save();
  const body = [stepService, stepTime, stepAddress, stepPatient, stepPay][step](d);
  return `
  <div class="row-between mb-2">
    <h1 class="h1">حجز زيارة</h1>
    <button class="icon-btn" data-act="exitBooking" aria-label="إغلاق">${icon('x')}</button>
  </div>
  <div class="steps mb-2" data-t="steps">
    ${STEP_NAMES.map((n, i) => `<div class="step ${i < step ? 'done' : i === step ? 'now' : ''}" data-t="step-${i}"><div class="step-bar"></div><span>${n}</span></div>`).join('')}
  </div>
  <div data-t="booking-body">${body}</div>`;
}

function stepService(d) {
  return `<div class="stack">
    <p class="sub">اختار الخدمة اللي محتاجها.</p>
    ${activeServices().map(s => `<button class="option-card" data-act="pickService" data-id="${s.id}" aria-pressed="${d.serviceId === s.id}" data-t="pick-${s.id}">
      <div class="svc-icon">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
      <div class="grow" style="text-align:start"><div class="strong">${esc(s.ar)}</div><div class="tiny">${arDigits(s.dur)} دقيقة · ${s.needsRx ? 'محتاج روشتة' : 'مش محتاج روشتة'}</div></div>
      <div class="price-tag">${money(priceOf(s.id))}</div>
      <div class="radio"></div></button>`).join('')}
    ${d.serviceId ? '' : '<p class="hint center mb-1">اختار خدمة الأول عشان تكمّل.</p>'}
    <button class="btn btn-primary btn-block mt-2" data-act="next" data-t="next-0">التالي</button>
  </div>`;
}

function stepTime(d) {
  const s = serviceOf(d.serviceId);
  const slots = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00', '23:00'];
  const dayOffset = d.day || 0;
  /* المواعيد اللي عدّت النهاردة مبتتعرضش كمتاحة، وأقرب موعد بيتحسب من الساعة دلوقتي */
  const slotTime = (sl) => {
    const x = new Date();
    x.setDate(x.getDate() + dayOffset);
    const [h, m] = sl.split(':').map(Number);
    x.setHours(h, m, 0, 0);
    return x;
  };
  const available = slots.filter(sl => slotTime(sl).getTime() > Date.now() + 30 * 60000);
  const nextSlot = available[0];
  return `<div class="stack">
    <div class="card"><div class="row"><div class="svc-icon">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
      <div class="grow"><div class="strong">${esc(s.ar)}</div><div class="tiny">${arDigits(s.dur)} دقيقة · من ${money(priceOf(s.id))}</div></div></div></div>
    <p class="sub">الزيارة إمتى؟</p>
    <div class="grid grid-2">
      <button class="option-card" data-act="mode" data-v="now" aria-pressed="${d.mode === 'now'}" data-t="mode-now">
        <div class="radio"></div><div><div class="strong">دلوقتي</div><div class="tiny">أقرب ممرض متاح — خلال ساعة تقريبًا</div></div></button>
      <button class="option-card" data-act="mode" data-v="scheduled" aria-pressed="${d.mode === 'scheduled'}" data-t="mode-scheduled">
        <div class="radio"></div><div><div class="strong">أحدد ميعاد</div><div class="tiny">اختار اليوم والساعة اللي تناسبك</div></div></button>
    </div>
    ${d.mode === 'now' ? `<div class="banner banner-warn">${icon('clock')}<span>زيارة "دلوقتي" بيتضاف عليها ١٥٪ استعجال.</span></div>` : `
      <div class="field"><label class="label">اليوم</label>
        <div class="row" style="gap:6px">
          <button class="chip ${d.day === 0 || d.day === undefined ? 'active' : ''}" data-act="day" data-v="0" data-t="day-today">النهاردة</button>
          <button class="chip ${d.day === 1 ? 'active' : ''}" data-act="day" data-v="1" data-t="day-tomorrow">بكرة</button>
          <button class="chip ${d.day === 2 ? 'active' : ''}" data-act="day" data-v="2" data-t="day-after">بعد بكرة</button>
        </div></div>
      <div class="field"><label class="label">الساعة</label>
        <div class="row wrap" style="gap:6px">
          ${available.map(sl => `<button class="slot" data-act="slot" data-v="${sl}" aria-pressed="${d.slot === sl}" data-t="slot-${sl}">${arDigits(sl.replace(':00', ''))}:٠٠</button>`).join('')}
        </div>
        ${nextSlot ? `<p class="hint mt-1" data-t="next-slot">${d.day === 1 ? 'بكرة' : d.day === 2 ? 'بعد بكرة' : 'النهاردة'} · أقرب موعد متاح ${arDigits(nextSlot.replace(':00', ''))}:٠٠ · ${countAr(available.length, ['موعد متاح', 'موعدين متاحين', 'مواعيد متاحة', 'موعد متاح'])}</p>`
          : `<p class="hint red mt-1" data-t="no-slots">مفيش مواعيد فاضلة في اليوم ده — جرّب بكرة أو بعد بكرة.</p>`}
        ${slots.length - available.length ? `<p class="tiny mt-1" data-t="gone-note">${countAr(slots.length - available.length, ['موعد عدّى النهاردة', 'موعدين عدّوا النهاردة', 'مواعيد عدّت النهاردة', 'موعد عدّى النهاردة'])} — مش معروضة.</p>` : ''}
      </div>
      ${d.slot && (+d.slot.split(':')[0] >= 22 || +d.slot.split(':')[0] < 6) ? `<div class="banner banner-info">${icon('moon')}<span>الزيارة بالليل — زيادة ليلية ٢٥٪ من سعر الخدمة.</span></div>` : ''}`}
    <div class="row mt-2"><button class="btn btn-outline" data-act="back">رجوع</button>
      <button class="btn btn-primary grow" data-act="next" data-t="next-1">التالي</button></div>
    ${d.mode === 'now' || d.slot ? '' : '<p class="hint center mt-1">اختار ميعاد أو "دلوقتي" عشان تكمّل.</p>'}
  </div>`;
}

function stepAddress(d) {
  const addrs = state.addresses;
  return `<div class="stack">
    <p class="sub">العنوان اللي الممرض هيجي له.</p>
    ${addrs.map(a => {
      const area = ALL_AREAS.find(x => x.id === a.area);
      return `<button class="option-card" data-act="pickAddress" data-id="${a.id}" aria-pressed="${d.addressId === a.id}" data-t="addr-${a.id}">
        <div class="ic" style="width:38px;height:38px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('pin')}</div>
        <div class="grow" style="text-align:start"><div class="strong">${esc(a.label)} — ${esc(area ? area.ar : '')}</div>
        <div class="tiny">${esc(a.street)}${a.landmark ? ' · ' + esc(a.landmark) : ''}</div></div>
        <div class="radio"></div></button>`;
    }).join('')}
    <button class="btn btn-outline btn-block" data-act="newAddress" data-t="add-address">${icon('plus')} عنوان جديد</button>
    <div class="row mt-2"><button class="btn btn-outline" data-act="back">رجوع</button>
      <button class="btn btn-primary grow" data-act="next" data-t="next-2">التالي</button></div>
  </div>`;
}

function stepPatient(d) {
  const p = d.patient;
  return `<div class="stack">
    <p class="sub">الزيارة لمين؟</p>
    <div class="grid grid-2">
      <button class="option-card" data-act="forSelf" data-v="1" aria-pressed="${p.forSelf}" data-t="for-self">
        <div class="radio"></div><div><div class="strong">لنفسي</div><div class="tiny">${esc(state.user.name)}</div></div></button>
      <button class="option-card" data-act="forSelf" data-v="0" aria-pressed="${!p.forSelf}" data-t="for-other">
        <div class="radio"></div><div><div class="strong">لشخص تاني</div><div class="tiny">من أفراد الأسرة أو غيرهم</div></div></button>
    </div>
    ${!p.forSelf && state.family.length ? `<div class="field"><label class="label">من أفراد الأسرة</label>
      <div class="row wrap" style="gap:6px">${state.family.map(f => `<button class="chip" data-act="pickFamily" data-id="${f.id}" data-t="family-${f.id}">${esc(f.name)} · ${arDigits(f.age)}</button>`).join('')}</div></div>` : ''}
    <div class="field"><label class="label" for="p-name">اسم المريض <span class="req">*</span></label>
      <input class="input" id="p-name" data-t="patient-name" value="${esc(p.name)}" placeholder="الاسم بالكامل" data-field="patient.name"></div>
    <div class="row" style="gap:10px">
      <div class="field grow"><label class="label" for="p-age">السن <span class="req">*</span></label>
        <input class="input" id="p-age" type="number" min="0" max="120" data-t="patient-age" value="${p.age ?? ''}" data-field="patient.age"></div>
      <div class="field grow"><label class="label" for="p-gender">النوع</label>
        <select class="select" id="p-gender" data-t="patient-gender" data-field="patient.gender">
          <option value="m" ${p.gender === 'm' ? 'selected' : ''}>ذكر</option>
          <option value="f" ${p.gender === 'f' ? 'selected' : ''}>أنثى</option>
        </select></div>
    </div>
    <div class="field"><label class="label" for="p-notes">ملاحظات للممرض</label>
      <textarea class="textarea" id="p-notes" data-t="patient-notes" placeholder="الحالة، الأدوية، أي حاجة الممرض لازم يعرفها" data-field="patient.notes">${esc(p.notes || '')}</textarea></div>
    <div class="field"><label class="label" for="p-allergy">حساسية من أدوية؟</label>
      <input class="input" id="p-allergy" data-t="patient-allergy" value="${esc(p.allergies || '')}" placeholder="لا / اسم الدواء" data-field="patient.allergies"></div>
    <div class="row mt-2"><button class="btn btn-outline" data-act="back">رجوع</button>
      <button class="btn btn-primary grow" data-act="next" data-t="next-3">التالي</button></div>
  </div>`;
}

function stepPay(d) {
  const areaId = (state.addresses.find(a => a.id === d.addressId) || {}).area || state.areaId;
  const at = d.mode === 'now' ? new Date().toISOString() : slotDate(d);
  const q = quote({ serviceId: d.serviceId, nurseId: d.nurseId, areaId, mode: d.mode, at, promo: d.promo });
  const s = serviceOf(d.serviceId);
  return `<div class="stack">
    <div class="card">
      <div class="row-between"><div class="strong">${esc(s.ar)}</div><span class="badge badge-gray">${arDigits(s.dur)} دقيقة</span></div>
      <div class="tiny mt-1">${d.mode === 'now' ? 'دلوقتي — أقرب ممرض متاح' : fmtDate(at) + ' · ' + fmtTime(at)}</div>
      <div class="tiny">${esc((state.addresses.find(a => a.id === d.addressId) || {}).street || '')}</div>
    </div>
    <div class="field"><label class="label" for="promo">كود خصم</label>
      <div class="input-group"><input class="input" id="promo" data-t="promo-input" value="${esc(d.promo)}" placeholder="NURSE10" data-field="promo">
        <button class="btn btn-ghost" data-act="applyPromo" data-t="apply-promo">تطبيق</button></div>
      ${d.promo && q.discount ? `<p class="hint teal">${icon('check')} الخصم اتطبق: -${money(q.discount)}</p>` : d.promo ? `<p class="hint red">الكود مش صالح أو الحد الأدنى مش متحقق</p>` : `<p class="hint">أكواد متاحة: ${PROMOS.map(p => p.code).join(' · ')}</p>`}</div>
    <div class="card">
      <div class="strong mb-1">طريقة الدفع</div>
      ${[['cash', 'cash', 'كاش عند الزيارة', 'تدفع للممرض بعد ما تخلص الزيارة', false],
         ['wallet', 'wallet', 'محفظة إلكترونية', 'فودافون كاش / إنستاباي — مش متاحة دلوقتي', true],
         ['card', 'card', 'بطاقة بنكية', 'مش متاحة دلوقتي — هتتفعّل في نسخة الإنتاج', true],
         ['vcash', 'money', 'رصيد Nurse', `رصيدك المتاح ${money(walletBalance())}`, false]].map(([v, ic, t, sub, locked]) => `
        <button class="option-card mb-1${locked ? ' is-locked' : ''}" data-act="${locked ? 'payLocked' : 'pay'}" data-v="${v}" aria-pressed="${d.payment === v}" aria-disabled="${locked}" data-t="pay-${v}">
          <div class="ic" style="width:36px;height:36px;border-radius:11px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon(ic)}</div>
          <div class="grow" style="text-align:start"><div class="strong" style="font-size:13.5px">${t}</div><div class="tiny">${sub}</div></div>
          ${locked ? '<span class="badge badge-gray">قريبًا</span>' : '<div class="radio"></div>'}</button>`).join('')}
    </div>
    <div class="field"><label class="label" for="bnotes">ملاحظات على الحجز</label>
      <textarea class="textarea" id="bnotes" data-t="booking-notes" placeholder="أي تفاصيل تساعد الممرض" data-field="notes">${esc(d.notes || '')}</textarea></div>
    <div class="field"><label class="label">روشتة أو تقرير (اختياري)</label>
      <label class="file-drop" data-t="rx-drop">${icon('upload')} اضغط لاختيار صورة أو PDF
        <input type="file" accept="image/*,.pdf" hidden data-rx data-t="rx-input"></label>
      <div class="tiny mt-1" data-t="rx-name">${d.prescription ? 'مرفق: ' + esc(d.prescription.name) : 'مفيش مرفق'}</div></div>
    <div class="card">
      <div class="price-line"><span>سعر الخدمة</span><span>${money(q.base)}</span></div>
      ${q.areaFee ? `<div class="price-line"><span>فرق المنطقة</span><span>${money(q.areaFee)}</span></div>` : ''}
      ${q.urgentFee ? `<div class="price-line"><span>استعجال</span><span>${money(q.urgentFee)}</span></div>` : ''}
      ${q.nightFee ? `<div class="price-line"><span>زيادة ليلية</span><span>${money(q.nightFee)}</span></div>` : ''}
      ${q.discount ? `<div class="price-line discount"><span>خصم</span><span>- ${money(q.discount)}</span></div>` : ''}
      <div class="price-line total"><span>الإجمالي</span><span data-t="pay-total">${money(q.total)}</span></div>
    </div>
    <label class="checkline"><input type="checkbox" data-t="terms" ${d.terms ? 'checked' : ''} data-field="terms">
      <span class="tiny">أوافق على شروط الخدمة وسياسة الإلغاء، وأكدت إن الحالة مستقرة ومش حالة طوارئ.</span></label>
    <div class="row"><button class="btn btn-outline" data-act="back">رجوع</button>
      <button class="btn btn-primary grow btn-lg" data-act="confirmBooking" data-t="confirm-booking">تأكيد الحجز · ${money(q.total)}</button></div>
    ${d.terms ? '' : '<p class="hint center mt-1">وافق على الشروط عشان تأكد الحجز.</p>'}
    <p class="tiny center">${icon('lock')} نسخة تجريبية: مفيش أي مبلغ حقيقي بيتحصل.</p>
  </div>`;
}

export function slotDate(d) {
  const base = new Date();
  base.setDate(base.getDate() + (d.day || 0));
  const [h, m] = (d.slot || '10:00').split(':').map(Number);
  base.setHours(h, m, 0, 0);
  return base.toISOString();
}
