/* حساب المريض: الملف، العناوين، الأسرة، الدفع، الإعدادات، الخصوصية. */
import { ALL_AREAS, GOVERNORATES, BRAND } from './data.js';
import { state, save, removeAddress, addAddress, addFamily, removeFamily, reset, walletBalance, walletHistory, activeGovernorates, areaActive, settingsFor } from './store.js';
import { icon, esc, money, arDigits, fmtDate, fmtTime, toast, confirmSheet, openSheet } from './ui.js';

export function account() {
  const n = state.notifications.filter(x => !x.read).length;
  const rows = [
    ['#/account/addresses', 'pin', 'عناويني', `${arDigits(state.addresses.length)} عنوان محفوظ`],
    ['#/record', 'doc', 'الملف الطبي', 'تاريخ الزيارات والقياسات'],
    ['#/account/family', 'users', 'أفراد الأسرة', `${arDigits(state.family.length)} أفراد`],
    ['#/account/payments', 'card', 'طرق الدفع', 'كاش، محفظة، بطاقة'],
    ['#/account/notifications', 'bell', 'الإشعارات', n ? `${arDigits(n)} غير مقروء` : 'كلها مقروءة'],
    ['#/account/privacy', 'lock', 'الخصوصية والبيانات', 'تخزين محلي، حذف البيانات'],
    ['#/help', 'info', 'المساعدة', 'أسئلة شائعة ودعم'],
    ['#/about', 'doc', 'عن Nurse', 'إزاي بتشتغل المنصة']
  ];
  return `
  <div class="card card-pad-lg mb-2">
    <div class="row">
      <div class="avatar avatar-lg" style="background:linear-gradient(140deg,#0e7f78,#084f4b)">مإ</div>
      <div class="grow"><h1 class="h2" data-t="account-name">${esc(state.user.name)}</h1>
        <div class="tiny mono">${esc(state.user.phone)}</div>
        <div class="row mt-1" style="gap:6px"><span class="badge badge-green">حساب نشط</span><span class="badge badge-gray">${arDigits(state.bookings.length)} حجز</span></div>
      </div>
      <button class="icon-btn" data-act="editProfile" aria-label="تعديل">${icon('edit')}</button>
    </div>
  </div>

  <div class="card mb-2">
    <div class="row-between"><div><div class="tiny">منطقتك الحالية</div><div class="strong">${esc((ALL_AREAS.find(a => a.id === state.areaId) || {}).ar)}</div></div>
      <button class="btn btn-outline btn-sm" data-act="pickArea" data-t="account-area">تغيير</button></div>
  </div>

  <div class="card mb-2">
    ${rows.map(([href, ic, t, sub]) => `<a class="list-row" href="${href}" data-t="acc-${ic}"><div class="ic">${icon(ic)}</div>
      <div class="grow"><div class="strong" style="font-size:13.5px">${t}</div><div class="tiny">${sub}</div></div>${icon('chevron', 'chev')}</a>`).join('')}
  </div>

  <div class="card mb-2">
    <div class="row-between"><div><div class="strong" style="font-size:13.5px">المظهر</div><div class="tiny">فاتح / داكن</div></div>
      <button class="switch" role="switch" aria-checked="${state.theme === 'dark'}" data-act="theme" data-t="theme-switch" aria-label="تبديل المظهر"></button></div>
  </div>

  <div class="card mb-2">
    <div class="row-between"><div><div class="strong" style="font-size:13.5px">جرّب كأنك ممرض</div><div class="tiny">لوحة الممرض والأرباح والزيارات</div></div>
      <a class="btn btn-ghost btn-sm" href="#/nurse" data-t="go-nurse">افتح</a></div>
    <div class="divider"></div>
    <div class="row-between"><div><div class="strong" style="font-size:13.5px">لوحة الإدارة</div><div class="tiny">موافقات الممرضين، الشكاوى، المدفوعات</div></div>
      <a class="btn btn-ghost btn-sm" href="#/admin" data-t="go-admin">افتح</a></div>
  </div>

  <a class="btn btn-outline btn-block mb-2" href="#/login" data-act="logout" data-t="logout-account">${icon('logout')} تسجيل الخروج</a>
  <button class="btn btn-outline btn-block" data-act="resetDemo" data-t="reset-demo">${icon('refresh')} إعادة ضبط البيانات التجريبية</button>
  <p class="tiny center mt-2">Nurse — نسخة عرض تجريبية · ${arDigits(new Date().getFullYear())}</p>`;
}

export function addresses() {
  return `
  <a class="btn-link mb-2" href="#/account" style="display:inline-block">→ حسابي</a>
  <div class="row-between mb-2"><h1 class="h1">عناويني</h1>
    <button class="btn btn-primary btn-sm" data-act="newAddress" data-t="new-address">${icon('plus')} عنوان</button></div>
  <div class="stack" data-t="addresses-list">
    ${state.addresses.length ? state.addresses.map(a => {
      const area = ALL_AREAS.find(x => x.id === a.area);
      return `<div class="card" data-t="address-${a.id}">
        <div class="row-between"><div class="strong">${esc(a.label)}</div>
          <div class="row" style="gap:4px"><button class="icon-btn" data-act="editAddress" data-id="${a.id}" aria-label="تعديل">${icon('edit')}</button>
          <button class="icon-btn" data-act="delAddress" data-id="${a.id}" aria-label="حذف">${icon('trash')}</button></div></div>
        <div class="tiny mt-1">${esc(a.street)}</div>
        <div class="tiny">${esc(area ? area.ar : '')}${a.landmark ? ' · ' + esc(a.landmark) : ''}</div>
        ${a.notes ? `<div class="pin-note mt-1">${icon('info')} ${esc(a.notes)}</div>` : ''}
      </div>`;
    }).join('') : `<div class="empty"><div class="ic">${icon('pin')}</div><h3>مفيش عناوين</h3><p>ضيف عنوان عشان تقدر تحجز.</p></div>`}
  </div>`;
}

export function family() {
  return `
  <a class="btn-link mb-2" href="#/account" style="display:inline-block">→ حسابي</a>
  <div class="row-between mb-2"><h1 class="h1">أفراد الأسرة</h1>
    <button class="btn btn-primary btn-sm" data-act="newFamily" data-t="new-family">${icon('plus')} فرد</button></div>
  <div class="stack" data-t="family-list">
    ${state.family.length ? state.family.map(f => `<div class="card" data-t="family-${f.id}">
      <div class="row-between"><div class="row"><div class="avatar" style="background:#0e7f78">${esc(f.name.slice(0, 2))}</div>
        <div><div class="strong">${esc(f.name)}</div><div class="tiny">${esc(f.relation)} · ${arDigits(f.age)} سنة</div></div></div>
        <button class="icon-btn" data-act="delFamily" data-id="${f.id}" aria-label="حذف">${icon('trash')}</button></div>
      ${f.notes ? `<div class="pin-note mt-2">${icon('info')} ${esc(f.notes)}</div>` : ''}</div>`).join('')
      : `<div class="empty"><div class="ic">${icon('users')}</div><h3>مفيش أفراد</h3><p>ضيف أفراد الأسرة عشان تحجز لهم بسرعة.</p></div>`}
  </div>`;
}

export function payments() {
  return `
  <a class="btn-link mb-2" href="#/account" style="display:inline-block">→ حسابي</a>
  <h1 class="h1 mb-2">طرق الدفع</h1>
  <div class="banner banner-info mb-2">${icon('info')}<span>الدفع الإلكتروني في النسخة التجريبية للعرض بس — مفيش أي بطاقة حقيقية بتتحفظ ومفيش أي مبلغ بيتحصل.</span></div>
  <div class="stack">
    <button class="card" data-act="support" data-t="payments-support"><div class="row"><div class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('chat')}</div>
      <div class="grow" style="text-align:start"><div class="strong">مشكلة في الدفع؟</div><div class="tiny">كلّم الدعم واكتب التفاصيل</div></div>${icon('chevron', 'chev')}</div></button>
    <div class="card"><div class="row"><div class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('cash')}</div>
      <div class="grow"><div class="strong">كاش عند الزيارة</div><div class="tiny">متاح دايمًا</div></div><span class="badge badge-green">افتراضي</span></div></div>
    <div class="card"><div class="row"><div class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('wallet')}</div>
      <div class="grow"><div class="strong">محفظة إلكترونية</div><div class="tiny">فودافون كاش / إنستاباي</div></div><span class="badge badge-amber">تجريبي</span></div></div>
    <div class="card"><div class="row"><div class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('card')}</div>
      <div class="grow"><div class="strong">بطاقة بنكية</div><div class="tiny">مش محفوظة في النسخة التجريبية</div></div><span class="badge badge-gray">قريبًا</span></div></div>
    <div class="card"><div class="row"><div class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--mint-50);display:grid;place-items:center;color:var(--teal-700)">${icon('money')}</div>
      <div class="grow"><div class="strong">رصيد Nurse</div><div class="tiny">رصيدك الحالي: ${money(walletBalance())} — بيتخصم تلقائيًا لو اخترت الدفع من الرصيد</div></div><span class="badge badge-gray">تجريبي</span></div></div>
  </div>
  <div class="section-head"><h2>سجل الرصيد</h2><span class="tiny">${arDigits(walletHistory().length)} حركة</span></div>
  <div class="card" data-t="wallet-log">
    ${walletHistory().length ? walletHistory().slice(0, 8).map(w => `<div class="list-row" data-t="wlog-${w.id}">
      <div class="ic" style="background:${w.kind === 'charge' ? '#fdeceb' : 'var(--mint-50)'};color:${w.kind === 'charge' ? 'var(--red)' : 'var(--teal-700)'}">${icon(w.kind === 'charge' ? 'download' : 'plus')}</div>
      <div class="grow"><div class="strong" style="font-size:13px">${esc(w.note || (w.kind === 'charge' ? 'خصم من الرصيد' : 'إيداع في الرصيد'))}</div>
        <div class="tiny">${fmtDate(w.at)} · ${fmtTime(w.at)}</div></div>
      <div class="strong mono" style="color:${w.kind === 'charge' ? 'var(--red)' : 'var(--green)'}">${w.kind === 'charge' ? '-' : '+'}${money(Math.abs(w.amount))}</div>
    </div>`).join('') : '<p class="tiny">لسه مفيش حركات على الرصيد.</p>'}
  </div>`;
}

export function notifSettings(role = 'patient') {
  const s = settingsFor(role);
  const row = (k, t, sub) => `<div class="row-between" style="padding:12px 0;border-bottom:1px solid var(--line-2)">
    <div><div class="strong" style="font-size:13.5px">${t}</div><div class="tiny">${sub}</div></div>
    <button class="switch" role="switch" aria-checked="${!!s[k]}" data-act="setting" data-k="${k}" data-t="setting-${k}" aria-label="${t}"></button></div>`;
  return `
  <a class="btn-link mb-2" href="${role === 'nurse' ? '#/nurse' : role === 'admin' ? '#/admin' : '#/account'}" style="display:inline-block">→ رجوع</a>
  <h1 class="h1 mb-2">إشعاراتي</h1>
  <p class="tiny mb-2">الإعدادات دي بتاعتك انت — مش بتأثر على إشعارات أي حساب تاني.</p>
  <div class="card">
    ${row('push', 'إشعارات المتصفح', 'تنبيهات فورية عن حالة الحجز')}
    ${row('sms', 'رسائل نصية', 'كود الزيارة وتأكيد الموعد')}
    ${row('whatsapp', 'واتساب', 'تحديثات الزيارة على واتساب')}
    ${row('email', 'إيميل', 'الإيصالات والتقارير')}
    ${row('marketing', 'عروض وخصومات', 'رسائل تسويقية من Nurse')}
    ${row('twoFactor', 'تأكيد بخطوتين', 'كود إضافي عند تسجيل الدخول')}
  </div>
  <p class="tiny mt-2">الإشعارات هنا بتحفظ تفضيلاتك في متصفحك — النسخة التجريبية مش بتبعت رسائل حقيقية. لو قفلت قناة، الإشعارات اللي بتخصها بتتسجل في صفحة الإشعارات بعلامة «القناة متوقفة» بدل ما توصلك. الإشعارات اللي بتطلب منك فعل مش بتتقفل من هنا.</p>`;
}

export function privacy() {
  return `
  <a class="btn-link mb-2" href="#/account" style="display:inline-block">→ حسابي</a>
  <h1 class="h1 mb-2">الخصوصية والبيانات</h1>
  <div class="stack">
    <div class="card"><div class="strong mb-1">${icon('lock')} فين بياناتي؟</div>
      <p class="tiny">كل بيانات النسخة التجريبية دي محفوظة في متصفحك انت بس (localStorage) على الجهاز ده. مفيش أي بيانات بتتبعت لسيرفر، ومفيش حساب حقيقي بيتعمل.</p></div>
    <div class="card"><div class="strong mb-1">${icon('eyeoff')} بيانات طبية</div>
      <p class="tiny">ملاحظات الزيارة والقياسات بتتحفظ مع الحجز في متصفحك. في النسخة الحقيقية البيانات بتتشفر، والوصول ليها بيكون للممرض المعني وفريق الجودة بس.</p></div>
    <div class="card"><div class="strong mb-1">${icon('doc')} تصدير بياناتي</div>
      <p class="tiny mb-2">نزّل نسخة من كل بياناتك بصيغة JSON.</p>
      <button class="btn btn-outline btn-sm" data-act="exportData" data-t="export-data">${icon('download')} تصدير JSON</button></div>
    <div class="card"><div class="strong mb-1">${icon('trash')} حذف كل بياناتي</div>
      <p class="tiny mb-2">هيتحذف كل حاجة من المتصفح وترجع للبيانات التجريبية الأصلية.</p>
      <button class="btn btn-danger btn-sm" data-act="resetDemo" data-t="delete-data">حذف البيانات</button></div>
  </div>`;
}

export function about() {
  return `
  <a class="btn-link mb-2" href="#/account" style="display:inline-block">→ حسابي</a>
  <h1 class="h1 mb-2">عن Nurse</h1>
  <div class="card mb-2"><p class="sub">Nurse منصة مصرية بتربط المريض أو أسرته بممرض مرخّص بيجي البيت: حقن، كانيولا، غيار جروح، رعاية ما بعد العمليات، تمريض ليلي، وقياسات. السعر بيظهر قبل الحجز، والممرض بيتم توثيقه قبل ما يشتغل، وكود الزيارة بيضمن إن اللي دخل البيت هو الممرض اللي حجزته.</p></div>
  <div class="card mb-2"><div class="strong mb-1">اللي بتعمله المنصة</div>
    <ul class="col" style="gap:6px;font-size:13px">
      <li class="row" style="gap:8px">${icon('check')} حجز زيارة منزلية بسعر واضح</li>
      <li class="row" style="gap:8px">${icon('check')} توثيق الممرضين ومراجعة مستنداتهم</li>
      <li class="row" style="gap:8px">${icon('check')} تتبّع وصول الممرض وكود زيارة</li>
      <li class="row" style="gap:8px">${icon('check')} تقرير بعد الزيارة وتقييم</li>
      <li class="row" style="gap:8px">${icon('check')} محفظة أرباح للممرض وطلبات صرف</li>
    </ul></div>
  <div class="card mb-2"><div class="strong mb-1">حدود النسخة التجريبية</div>
    <p class="tiny">دي نسخة عرض (demo) شغالة بالكامل في المتصفح: البيانات توضيحية، المدفوعات وهمية، ومفيش ممرض حقيقي بيتبعت. المنصة مش بديل عن الطوارئ — في الحالات الحرجة اتصل بـ ١٢٣.</p></div>
  <div class="card"><div class="strong mb-1">الدعم</div><p class="tiny">${esc(BRAND.supportHours)} · ${esc(BRAND.supportPhone)}</p></div>`;
}

export function areaPicker() {
  const warn = state.areaId && !areaActive(state.areaId)
    ? `<div class="banner banner-warn mb-2">${icon('alert')}<span>منطقتك الحالية متوقفة مؤقتًا — اختار منطقة تانية.</span></div>` : '';
  const body = warn + activeGovernorates().map(g => `
    <div class="mb-2"><div class="label mb-1">${esc(g.ar)}</div>
      <div class="row wrap" style="gap:6px">${g.areas.map(a => `<button class="chip ${state.areaId === a.id ? 'active' : ''}" data-act="setArea" data-id="${a.id}" data-t="area-${a.id}">${esc(a.ar)}</button>`).join('')}</div></div>`).join('');
  return body;
}
