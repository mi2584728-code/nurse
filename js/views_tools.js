/* أدوات المريض: عشر أدوات بتساعد الأسرة تختار الخدمة وتتابع الحالة قبل الزيارة وبعدها. */
import { activeServices, serviceOf, activeAreas, areaOf, quote, priceOf, state, bookingById } from './store.js';
import { icon, esc, money, arDigits, fmtDate } from './ui.js';

const $ = (id) => document.getElementById(id);
const N = (id) => Number(($(id) || {}).value) || 0;

function card(title, hint, body) {
  return `<div class="card" style="margin-bottom:14px"><h3 style="margin:0 0 4px">${title}</h3>` +
    (hint ? `<p class="tiny" style="margin:0 0 10px">${hint}</p>` : '') + body + '</div>';
}

export function tools() {
  const services = activeServices();
  const areas = activeAreas();
  return `
  <a class="btn-link mb-2" href="#/" style="display:inline-block">→ رجوع للرئيسية</a>
  <h1 class="h1 mb-2">أدوات المريض</h1>
  <p class="sub mb-3">عشر أدوات سريعة قبل ما تحجز: تقدير السعر، جدول الجرعات، العلامات الحيوية، تجهيز الزيارة، وأكثر.</p>

  ${card('١. تقدير سعر الزيارة', 'اختار الخدمة والمنطقة والوقت وهتلاقي السعر المتوقع قبل الحجز.',
    `<div class="row" style="gap:8px;flex-wrap:wrap">
      <select id="tp-service" class="input">${services.map(s => `<option value="${s.id}">${esc(s.ar)}</option>`).join('')}</select>
      <select id="tp-area" class="input">${areas.map(a => `<option value="${a.id}">${esc(a.ar)}</option>`).join('')}</select>
      <select id="tp-mode" class="input"><option value="scheduled">موعد محدد</option><option value="now">في أقرب وقت</option></select>
    </div>
    <div id="tp-out" class="mt-2"></div>`)}

  ${card('٢. محتاج ممرض ولا دكتور؟', 'علامات بتحدد إن الحالة محتاجة زيارة تمريض، أو دكتور، أو طوارئ فورًا.',
    `<div class="row" style="gap:10px;flex-wrap:wrap;font-size:14px">
      ${[['inj', 'حقن أو كانيولا أو محلول'], ['wound', 'غيار جرح أو ما بعد عملية'], ['vitals', 'قياس ضغط وسكر وحرارة'], ['elder', 'رعاية كبار السن'], ['sample', 'سحب عينات للتحليل']]
        .map(([k, label]) => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-tp-need value="${k}"> ${label}</label>`).join('')}
    </div>
    <div class="mt-2"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="tp-danger"> في علامات خطر (ألم صدر، ضيق نفس، فقدان وعي، نزيف شديد)</label></div>
    <button class="btn btn-primary btn-sm mt-2" onclick="TP.advice()">قولي رأيك</button>
    <div id="tp-advice" class="mt-2"></div>`)}

  ${card('٣. جدول الجرعات', 'اكتب موعد أول جرعة وكل كام ساعة، والأداة تطلعلك جدول اليوم كله.',
    `<div class="row" style="gap:8px;flex-wrap:wrap">
      <label class="tiny">أول جرعة <input class="input" type="time" id="tp-first" value="08:00"></label>
      <label class="tiny">كل كام ساعة <input class="input" type="number" id="tp-every" value="8" min="1" max="24"></label>
      <label class="tiny">عدد الجرعات <input class="input" type="number" id="tp-count" value="3" min="1" max="10"></label>
    </div>
    <button class="btn btn-outline btn-sm mt-2" onclick="TP.doses()">اعمل الجدول</button>
    <div id="tp-doses" class="mt-2"></div>`)}

  ${card('٤. العلامات الحيوية', 'سجّل القياس وهنقولك لو داخل النطاق الطبيعي ولا محتاج طبيب.',
    `<div class="row" style="gap:8px;flex-wrap:wrap">
      <label class="tiny">ضغط انقباضي <input class="input" type="number" id="tp-sys" value="120"></label>
      <label class="tiny">ضغط انبساطي <input class="input" type="number" id="tp-dia" value="80"></label>
      <label class="tiny">حرارة <input class="input" type="number" id="tp-temp" value="37" step="0.1"></label>
      <label class="tiny">سكر <input class="input" type="number" id="tp-sugar" value="110"></label>
      <label class="tiny">نبض <input class="input" type="number" id="tp-pulse" value="78"></label>
    </div>
    <button class="btn btn-primary btn-sm mt-2" onclick="TP.vitals()">قيّم القياس</button>
    <div id="tp-vitals" class="mt-2"></div>`)}

  ${card('٥. مواعيد تغيير الغيار', 'حدّد تاريخ العملية أو الجرح، والأداة تحسب أيام التغيير القادمة.',
    `<div class="row" style="gap:8px;flex-wrap:wrap">
      <label class="tiny">تاريخ الجرح <input class="input" type="date" id="tp-wound"></label>
      <label class="tiny">كل كام يوم <input class="input" type="number" id="tp-wound-every" value="2" min="1" max="7"></label>
    </div>
    <button class="btn btn-outline btn-sm mt-2" onclick="TP.wound()">احسب المواعيد</button>
    <div id="tp-wound-out" class="mt-2"></div>`)}

  ${card('٦. تجهيز الزيارة', 'قائمة تطبعها وتعلّم عليها قبل ما الممرض يوصل.',
    `<ul style="font-size:14px;line-height:2;margin:0;padding-inline-start:18px">
      <li>☐ كارت المريض أو تقرير المستشفى</li><li>☐ الأدوية الحالية بجرعاتها</li>
      <li>☐ مكان نضيف وأيدٍ مغسولة</li><li>☐ شخص من الأسرة موجود</li>
      <li>☐ نتائج التحاليل الأخيرة</li><li>☐ رقم الممرض ورقم الطوارئ ١٢٣</li>
    </ul>
    <button class="btn btn-outline btn-sm mt-2" onclick="TP.printList()">اطبع القائمة</button>`)}

  ${card('٧. حاسبة المحلول', 'احسب مدة الكيس ومعايره بالقطرات.',
    `<div class="row" style="gap:8px;flex-wrap:wrap">
      <label class="tiny">حجم الكيس (مل) <input class="input" type="number" id="tp-bag" value="500"></label>
      <label class="tiny">معدل (مل/ساعة) <input class="input" type="number" id="tp-rate" value="60"></label>
      <label class="tiny">قطرة/مل <input class="input" type="number" id="tp-drop" value="20"></label>
    </div>
    <button class="btn btn-primary btn-sm mt-2" onclick="TP.iv()">احسب</button>
    <div id="tp-iv" class="mt-2"></div>`)}

  ${card('٨. مقارنة الباقات', 'سعر الزيارة الواحدة داخل كل باقة.',
    `<div class="row" style="gap:8px;flex-wrap:wrap">
      <label class="tiny">سعر الباقة <input class="input" type="number" id="tp-pack-price" value="900"></label>
      <label class="tiny">عدد الزيارات <input class="input" type="number" id="tp-pack-count" value="6" min="1"></label>
    </div>
    <button class="btn btn-outline btn-sm mt-2" onclick="TP.pack()">احسب سعر الزيارة</button>
    <div id="tp-pack" class="mt-2"></div>`)}

  ${card('٩. تعليمات بعد الكانيولا أو الحقن', 'الحاجات اللي لازم تتعمل وعلامات تستدعي طبيب فورًا.',
    `<ul style="font-size:14px;line-height:1.9;margin:0;padding-inline-start:18px">
      <li>اضغط على مكان الحقن دقيقتين من غير فرك.</li>
      <li>غيّر الشاش الموجود على الكانيولا لو اتوسّخ أو ابتل.</li>
      <li>ارفع الإيد لو حسيت بثقل بسيط.</li>
    </ul>
    <p class="tiny" style="margin:10px 0 0;color:#b42318"><b>اتصل بطبيب فورًا لو:</b> تورم شديد، صعوبة تنفس، حرارة فوق ٣٨.٥، نزيف مش بيقف، أو ألم متزايد.</p>`)}

  ${card('١٠. ملخص حجوزاتي', 'آخر الحجوزات وأرقامها جاهزة للطباعة.',
    `<div id="tp-bookings"></div><button class="btn btn-outline btn-sm mt-2" onclick="TP.printBookings()">اطبع الملخص</button>`)}
  `;
}

function wire() {
  const paint = () => {
    const s = $('tp-service');
    const a = $('tp-area');
    const m = $('tp-mode');
    if (!s || !a || !m) return;
    const q = quote({ serviceId: s.value, areaId: a.value, mode: m.value });
    const base = priceOf(s.value);
    $('tp-out').innerHTML = `<div style="font-size:15px">السعر المتوقع: <b>${money(q.total || base)}</b></div>` +
      `<p class="tiny" style="margin:6px 0 0">سعر الخدمة ${money(base)} — السعر النهائي بيتأكد وقت الحجز حسب الوقت والمسافة.</p>`;
  };
  ['tp-service', 'tp-area', 'tp-mode'].forEach((id) => { const el = $(id); if (el) el.onchange = paint; });
  paint();

  const bookings = $('tp-bookings');
  if (bookings) {
    const rows = (state.bookings || []).slice(-5).reverse();
    bookings.innerHTML = rows.length
      ? '<table style="width:100%;font-size:13px">' + rows.map((b) => {
        const svc = serviceOf(b.serviceId);
        return `<tr><td>${esc(svc.ar)}</td><td>${b.code || b.id}</td><td>${fmtDate(b.at)}</td><td>${b.status}</td></tr>`;
      }).join('') + '</table>'
      : '<p class="tiny">مفيش حجوزات لسه.</p>';
  }
}

window.TP = {
  advice() {
    const needs = Array.from(document.querySelectorAll('[data-tp-need]:checked')).map((el) => el.value);
    const danger = $('tp-danger').checked;
    const box = $('tp-advice');
    if (danger) {
      box.innerHTML = '<p style="color:#b42318;font-weight:700">في علامات خطر — اتصل بالطوارئ ١٢٣ أو روح أقرب مستشفى فورًا، ومتستناش زيارة منزلية.</p>';
      return;
    }
    if (!needs.length) { box.innerHTML = '<p class="tiny">اختار الأعراض اللي عندك الأول.</p>'; return; }
    const map = {
      inj: 'حقن أو كانيولا أو محلول — خدمة تمريض منزلية مناسبة.',
      wound: 'غيار جرح أو ما بعد عملية — تمريض منزلي، ومحتاج صور للجرح لو تقدر.',
      vitals: 'قياس ضغط وسكر وحرارة — زيارة قصيرة، وممكن تتكرر أسبوعيًا.',
      elder: 'رعاية كبار السن — الأفضل باقة زيارات منتظمة.',
      sample: 'سحب عينات — اتأكد إن معمل قريب يستلم العينة في نفس اليوم.'
    };
    box.innerHTML = '<ul style="font-size:14px;line-height:1.9;margin:0;padding-inline-start:18px">' +
      needs.map((k) => `<li>${map[k]}</li>`).join('') + '</ul>' +
      '<p class="tiny" style="margin-top:8px">الأداة للاسترشاد بس — التشخيص مسؤولية الطبيب.</p>';
  },
  doses() {
    const first = ($('tp-first').value || '08:00').split(':');
    let minutes = Number(first[0]) * 60 + Number(first[1]);
    const every = N('tp-every') || 8;
    const count = N('tp-count') || 3;
    const rows = [];
    for (let i = 0; i < count; i += 1) {
      const h = Math.floor(minutes / 60) % 24;
      const m = minutes % 60;
      rows.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      minutes += every * 60;
    }
    $('tp-doses').innerHTML = '<div style="font-size:15px">' + rows.map((t) => `<span style="display:inline-block;margin:4px 6px 0 0;background:var(--brand-100,#e3f3ef);padding:4px 10px;border-radius:999px">${arDigits(t)}</span>`).join('') + '</div>' +
      '<p class="tiny" style="margin-top:8px">لو الجرعة الأخيرة عدّت منتصف الليل، بتتحسب على اليوم اللي بعده.</p>';
  },
  vitals() {
    const sys = N('tp-sys'), dia = N('tp-dia'), temp = N('tp-temp'), sugar = N('tp-sugar'), pulse = N('tp-pulse');
    const flags = [];
    if (sys >= 140 || dia >= 90) flags.push('الضغط عالي — راقبه وكلّم الطبيب.');
    if (sys < 90 || dia < 60) flags.push('الضغط منخفض — لو معاه دوخة اتصل بالطبيب.');
    if (temp >= 38) flags.push('فيه حرارة — محتاج طبيب.');
    if (sugar >= 180) flags.push('السكر عالي — راجع جرعة الدواء مع الطبيب.');
    if (sugar < 70) flags.push('السكر منخفض — لازم سكر سريع فورًا.');
    if (pulse > 100 || pulse < 55) flags.push('النبض مش في النطاق الطبيعي.');
    $('tp-vitals').innerHTML = flags.length
      ? '<ul style="font-size:14px;line-height:1.9;margin:0;padding-inline-start:18px;color:#b42318">' + flags.map((f) => `<li>${f}</li>`).join('') + '</ul>'
      : '<p style="font-size:14px;color:#0f7a4a">كل القياسات داخل النطاق الطبيعي — كمّل المتابعة اليومية.</p>';
  },
  wound() {
    const start = $('tp-wound').value;
    if (!start) { $('tp-wound-out').innerHTML = '<p class="tiny">اختار تاريخ الجرح.</p>'; return; }
    const every = N('tp-wound-every') || 2;
    const list = [];
    const date = new Date(start + 'T12:00:00');
    for (let i = 1; i <= 5; i += 1) {
      date.setDate(date.getDate() + every);
      list.push(new Date(date.getTime()).toLocaleDateString('ar-EG'));
    }
    $('tp-wound-out').innerHTML = '<div style="font-size:14px">' + list.map((d) => `<span style="display:inline-block;margin:4px 6px 0 0;background:var(--brand-100,#e3f3ef);padding:4px 10px;border-radius:999px">${d}</span>`).join('') + '</div>' +
      '<p class="tiny" style="margin-top:8px">المواعيد استرشادية — الطبيب ممكن يغيرها حسب حالة الجرح.</p>';
  },
  printList() {
    const html = '<h2 style="font-family:Tahoma">تجهيز زيارة تمريض</h2><ul style="font-size:16px;line-height:2">' +
      ['كارت المريض أو تقرير المستشفى', 'الأدوية الحالية بجرعاتها', 'مكان نضيف وأيدٍ مغسولة', 'شخص من الأسرة موجود', 'نتائج التحاليل الأخيرة', 'رقم الممرض ورقم الطوارئ ١٢٣']
        .map((line) => '<li>☐ ' + line + '</li>').join('') + '</ul>';
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write('<html dir="rtl"><body>' + html + '<script>setTimeout(function(){window.print();},250);<\/script></body></html>');
    win.document.close();
  },
  iv() {
    const bag = N('tp-bag'), rate = N('tp-rate') || 1, drop = N('tp-drop') || 20;
    const hours = bag / rate;
    const drops = (bag * drop) / (hours * 60);
    $('tp-iv').innerHTML = `<div>مدة الكيس: <b>${hours.toFixed(1)} ساعة</b></div>` +
      `<div>المعايرة: <b>${Math.round(drops)} قطرة/دقيقة</b></div>`;
  },
  pack() {
    const price = N('tp-pack-price'), count = N('tp-pack-count') || 1;
    $('tp-pack').innerHTML = `<div>سعر الزيارة داخل الباقة: <b>${money(price / count)}</b></div>`;
  },
  printBookings() {
    const rows = (state.bookings || []).slice(-10).reverse();
    const html = '<h2 style="font-family:Tahoma">ملخص الحجوزات</h2><table border="1" cellpadding="6" style="font-family:Tahoma;font-size:14px;border-collapse:collapse">' +
      '<tr><th>الخدمة</th><th>الكود</th><th>التاريخ</th><th>الحالة</th></tr>' +
      rows.map((b) => `<tr><td>${esc(serviceOf(b.serviceId).ar)}</td><td>${esc(b.code || b.id)}</td><td>${fmtDate(b.at)}</td><td>${esc(b.status)}</td></tr>`).join('') + '</table>';
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write('<html dir="rtl"><body>' + html + '<script>setTimeout(function(){window.print();},250);<\/script></body></html>');
    win.document.close();
  }
};

export { wire as wireTools };
