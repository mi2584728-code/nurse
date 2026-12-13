/* صفحة الدخول: أزرار أدوار تملّي بيانات ديمو وتدخّل فعليًا. */
import { icon, esc } from './ui.js';
import { storageOk } from './store.js';

export const LOGIN_ROLES = [
  { id: 'patient', ar: 'مريض / أسرة', email: 'patient@nurse.demo', pass: 'demo1234', icon: 'user',
    perms: 'يحجز زيارة منزلية، يتابع وصول الممرض، يقيّم الزيارة، ويشوف التقرير والإيصال.' },
  { id: 'nurse', ar: 'ممرض', email: 'nurse@nurse.demo', pass: 'demo1234', icon: 'briefcase',
    perms: 'يستقبل الطلبات، يسجّل العلامات الحيوية، ينهي الزيارة، ويتابع أرباحه وطلبات الصرف.' },
  { id: 'admin', ar: 'إدارة المنصة', email: 'admin@nurse.demo', pass: 'demo1234', icon: 'chart',
    perms: 'يعتمد الممرضين، يدير الحجوزات والشكاوى والمدفوعات، ويشوف التقارير وسجل العمليات.' }
];

export function homeFor(role) {
  return role === 'nurse' ? '#/nurse' : role === 'admin' ? '#/admin' : '#/';
}

export function login(error = '') {
  return `
  <div class="login-wrap">
    <div class="card card-pad-lg" data-t="login-card">
      <div class="row mb-2">
        <span class="brand-mark" style="width:42px;height:42px;border-radius:13px">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13h4l2-6 3 11 2-5h5"/></svg>
        </span>
        <div><div class="brand-name" style="font-size:22px">Nurse</div><div class="tiny">تمريض منزلي — تسجيل الدخول</div></div>
      </div>
      <h1 class="h1 mb-1">أهلًا بيك</h1>
      <p class="sub mb-2">ادخل بالإيميل والباسورد، أو دوس على دور تجريبي ويدخّلك على طول.</p>
      <form data-form="login" data-t="login-form">
        <div class="field"><label class="label" for="login-email">الإيميل</label>
          <input class="input" id="login-email" type="email" data-t="login-email" placeholder="name@nurse.demo" autocomplete="username"></div>
        <div class="field"><label class="label" for="login-password">الباسورد</label>
          <input class="input" id="login-password" type="password" data-t="login-password" placeholder="••••••••" autocomplete="current-password"></div>
        ${error ? `<div class="banner banner-danger mb-2">${icon('alert')}<span>${esc(error)}</span></div>` : ''}
        <button class="btn btn-primary btn-block btn-lg" type="submit" data-t="login-submit">دخول</button>
        ${storageOk ? '' : `<p class="tiny mt-1" data-t="storage-note">متصفحك بيمنع حفظ البيانات، فكل حاجة هتبدأ من الأول لما تقفل الصفحة.</p>`}
      </form>
      <div class="row mt-3" style="gap:8px"><span class="divider grow" style="margin:0"></span><span class="tiny">أو ادخل كدور تجريبي</span><span class="divider grow" style="margin:0"></span></div>
      <div class="stack mt-2" data-t="login-roles">
        ${LOGIN_ROLES.map(r => `
          <button class="option-card" data-act="roleLogin" data-id="${r.id}" data-t="login-${r.id}">
            <div class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon(r.icon)}</div>
            <div class="grow" style="text-align:start">
              <div class="strong">${esc(r.ar)}</div>
              <div class="tiny">${esc(r.perms)}</div>
              <div class="tiny mono mt-1" style="color:var(--teal-700)">${esc(r.email)} · ${esc(r.pass)}</div>
            </div>
            <span class="badge">دخول</span>
          </button>`).join('')}
      </div>
      <div class="banner banner-info mt-3">${icon('lock')}<span>الحسابات دي ديمو للعرض بس — بيانات وهمية، ومفيش أي بيانات حقيقية وراها.</span></div>
    </div>
  </div>`;
}
