/* صفحة الترحيب العامة: أول حاجة الزائر بيشوفها قبل الدخول. محتواها من الشاشات الحقيقية. */
import { icon, esc } from './ui.js';

export function landing() {
  const shots = [
    { src: 'assets/landing_home.jpg', t: 'الرئيسية', d: 'الخدمات، وحالة الحجز القادم، والوصول السريع للطلب.' },
    { src: 'assets/landing_booking.jpg', t: 'الحجز', d: 'السعر قبل التأكيد، واختيار اليوم والساعة.' },
    { src: 'assets/landing_nurse.jpg', t: 'لوحة الممرض', d: 'الطلبات، الجدول، والأرباح في مكان واحد.' }
  ];
  return `
  <div class="landing" data-t="landing">
    <div class="land-hero">
      <span class="badge badge-amber" data-t="land-badge">نسخة عرض تجريبية</span>
      <h1 class="h1" style="margin-top:10px">ممرض مرخّص يوصلك البيت في أقل من ساعة</h1>
      <p class="sub">Nurse منصة مصرية لحجز زيارة تمريض منزلية: حقن، كانيولا، غيار جروح، رعاية بعد العمليات، تمريض ليلي، وقياسات. السعر بيظهر قبل ما تأكد، وتقدر تتابع حالة الزيارة لحد باب البيت.</p>
      <a class="btn btn-primary btn-lg btn-block" href="#/login" data-t="land-cta">جرّب الديمو</a>
      <p class="tiny mt-1" style="text-align:center">مفيش تسجيل ولا بيانات حقيقية — بتدخل بدور تجريبي على طول.</p>
    </div>

    <div class="stack mt-3">
      <div class="card">
        <div class="row" style="gap:10px"><span class="ic" style="width:36px;height:36px;border-radius:11px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('pin')}</span>
          <div><div class="strong">سعر واضح قبل الحجز</div><div class="tiny">سعر الخدمة + فرق المنطقة + زيادة الليل + الاستعجال — كله ظاهر قبل التأكيد، ومفيش مبلغ بيتضاف بعد الزيارة.</div></div></div>
      </div>
      <div class="card">
        <div class="row" style="gap:10px"><span class="ic" style="width:36px;height:36px;border-radius:11px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('clock')}</span>
          <div><div class="strong">تعرف الزيارة وصلت فين</div><div class="tiny">حالة الزيارة (طلب / قبول / في الطريق / وصل) وكود زيارة بيتقال للممرض عند الباب، وإشعار عند كل تغيير.</div></div></div>
      </div>
      <div class="card">
        <div class="row" style="gap:10px"><span class="ic" style="width:36px;height:36px;border-radius:11px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('doc')}</span>
          <div><div class="strong">تقرير وإيصال بعد كل زيارة</div><div class="tiny">القياسات والملاحظات في تقرير، والإيصال فيه كل بند بالتفصيل — وسياسة إلغاء مكتوبة وواضحة.</div></div></div>
      </div>
    </div>

    <h2 class="h2 mt-4" data-t="land-shots-title">شوف الشاشات</h2>
    <p class="sub mb-2">لقطات حقيقية من التطبيق زي ما هو على الموبايل.</p>
    <div class="land-shots">
      ${shots.map((s, i) => `<figure class="land-shot" data-t="land-shot-${i}">
        <img src="${s.src}" width="520" height="806" alt="لقطة من شاشة ${esc(s.t)}" loading="${i ? 'lazy' : 'eager'}">
        <figcaption><b>${esc(s.t)}</b><span class="tiny">${esc(s.d)}</span></figcaption>
      </figure>`).join('')}
    </div>

    <h2 class="h2 mt-4">لمين؟</h2>
    <div class="stack mt-2">
      <div class="card"><div class="strong">للمريض والأسرة</div><div class="tiny">احجز زيارة منزلية، اختار الميعاد، تابع الحالة، قيّم الزيارة، وشوف التقرير والإيصال.</div></div>
      <div class="card"><div class="strong">للممرض</div><div class="tiny">استقبل الطلبات في منطقتك، سجّل العلامات الحيوية، اقفل الزيارة بتقرير، وتابع أرباحك وطلبات الصرف.</div></div>
      <div class="card"><div class="strong">لإدارة المنصة</div><div class="tiny">اعتماد الممرضين، إدارة الحجوزات والشكاوى والمدفوعات، وتقارير وسجل عمليات.</div></div>
    </div>

    <div class="card card-flat mt-4" style="text-align:center">
      <div class="strong mb-1">جرّب التطبيق بنفسك</div>
      <p class="tiny mb-2">كل البيانات تجريبية — أسماء وأرقام توضيحية، ومفيش أي مدفوعات حقيقية.</p>
      <a class="btn btn-primary btn-block" href="#/login" data-t="land-cta-2">ادخل الديمو</a>
    </div>
  </div>`;
}
