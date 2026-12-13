/* شاشات المريض: الرئيسية، الخدمات، تفاصيل الخدمة، الممرضين، ملف الممرض. */
import { SERVICES, NURSES, ALL_AREAS, CATEGORIES, FAQ, REVIEWS, REVIEW_TAGS, BRAND, PROMOS, CANCEL_FEE_PCT } from './data.js';
import { state, serviceOf, nurseOf, areaOf, quote, bookingById, STATUS, toggleFav, priceOf, serviceActive, activeServices, nursesList, walletBalance } from './store.js';
import { icon, esc, money, num, arDigits, fmtDate, fmtDateY, fmtTime, stars, avatar, emptyState, countAr, plural } from './ui.js';
import { humanLeft } from './app.js';

const svcById = id => serviceOf(id);

/* تقييم القياسات: بترجّع تنبيه لو القيمة خارج المدى الطبيعي */
function vitalFlags(v) {
  const out = [];
  if (v.bpSys && v.bpDia && (v.bpSys >= 140 || v.bpDia >= 90)) out.push('الضغط مرتفع');
  if (v.bpSys && v.bpSys < 90) out.push('الضغط منخفض');
  if (v.pulse && (v.pulse > 100 || v.pulse < 55)) out.push('النبض غير منتظم المدى');
  if (v.temp && v.temp >= 37.6) out.push('في ارتفاع في الحرارة');
  if (v.spo2 && v.spo2 < 94) out.push('الأكسجين منخفض');
  if (v.glucose && (v.glucose >= 180 || v.glucose < 70)) out.push('السكر خارج المدى المستهدف');
  return out;
}

export function home() {
  const area = areaOf(state.areaId);
  const active = state.bookings.filter(b => !['completed', 'cancelled'].includes(b.status));
  const all = nursesList();
  const nearby = all.filter(n => n.areas.includes(state.areaId)).sort((a, b) => b.rating - a.rating);
  const pool = nearby.length ? nearby : all.slice(0, 4);
  const live = activeServices();
  return `
  <section class="hero">
    <h1>ممرض مرخّص يوصلك البيت<br>في أقل من ساعة</h1>
    <p>حقن، كانيولا، غيار جروح، رعاية بعد العمليات — بسعر واضح قبل الحجز.</p>
    <form class="searchbar" data-form="search">
      <input type="search" name="q" placeholder="بتدور على إيه؟ حقن، كانيولا، غيار…" aria-label="ابحث عن خدمة" data-t="home-search">
      <button class="btn btn-primary" type="submit" aria-label="بحث">${icon('search')}</button>
    </form>
    <div class="hero-badges">
      <div>${icon('shield')} ممرضين موثّقين</div>
      <div>${icon('money')} السعر قبل الحجز</div>
      <div>${icon('clock')} متاح ٢٤ ساعة</div>
    </div>
  </section>

  <div class="row wrap mt-2" style="gap:8px">
    <button class="chip" data-act="quick" data-q="now" data-t="quick-now">${icon('pulse')} محتاج دلوقتي</button>
    <button class="chip" data-act="quick" data-q="night" data-t="quick-night">${icon('moon')} تمريض ليلي</button>
    <button class="chip" data-act="quick" data-q="checks" data-t="quick-checks">${icon('heart')} قياسات</button>
    <button class="chip" data-act="quick" data-q="postop" data-t="quick-postop">${icon('bandage')} بعد عملية</button>
  </div>

  ${(() => {
    const soon = active.filter(b => { const d = new Date(b.at).getTime() - Date.now(); return d > -30 * 60000 && d < 3600000; }).sort((a, b) => new Date(a.at) - new Date(b.at))[0];
    if (!soon) return '';
    const n = soon.nurseId ? nurseOf(soon.nurseId) : null;
    const m = Math.max(1, Math.round((new Date(soon.at) - Date.now()) / 60000));
    return `<a class="banner banner-info mb-2" href="#/track/${soon.id}" data-t="soon-banner" style="text-decoration:none">${icon('clock')}<span><b>زيارتك بعد ${arDigits(m)} دقيقة</b> — ${esc(svcById(soon.serviceId).ar)}${n ? ' · ' + esc(n.short) : ''}. اضغط للتتبّع.</span></a>`;
  })()}

  ${(() => {
    const late = active.find(b => b.at && new Date(b.at).getTime() < Date.now() - 20 * 60000 && ['searching', 'accepted'].includes(b.status));
    if (!late) return '';
    const noNurse = late.status === 'searching' || !late.nurseId;
    return `<a class="banner banner-warn mb-2" href="#/orders" data-t="missed-banner" style="text-decoration:none">${icon(noNurse ? 'info' : 'clock')}<span><b>${noNurse ? 'محدش قبل حجزك في الميعاد' : 'موعدك فات'}</b> — ${esc(svcById(late.serviceId).ar)} كان متحدد ${fmtTime(late.at)}. ${noNurse ? 'احجز تاني بضغطة.' : 'اضغط تأجله بضغطة.'}</span></a>`;
  })()}

  ${(() => {
    const unrated = state.bookings.find(b => b.status === 'completed' && !b.rating && new Date(b.at).getTime() < Date.now() - 2 * 3600 * 1000);
    if (!unrated) return '';
    const nr = unrated.nurseId ? nurseOf(unrated.nurseId) : null;
    return `<a class="banner banner-info mb-2" href="#/rate/${unrated.id}" data-t="rate-banner" style="text-decoration:none">${icon('star')}<span><b>تقييمك مطلوب</b> — ${esc(svcById(unrated.serviceId).ar)}${nr ? ' مع ' + esc(nr.short) : ''} خلصت. قيّمها في ثانية.</span></a>`;
  })()}

  ${active.length ? `
  <div class="section-head"><h2>حجزك الجاي</h2><a class="link-more" href="#/orders">كل الحجوزات</a></div>
  ${active.slice(0, 1).map(b => `
    <a class="card" href="#/track/${b.id}" style="display:block;border-color:var(--mint-100);background:linear-gradient(180deg,var(--mint-50),var(--card))" data-t="home-active-booking">
      <div class="row-between">
        <div class="row">
          <div class="svc-icon">${icon('clock')}</div>
          <div>
            <div class="strong">${esc(svcById(b.serviceId).ar)}</div>
            <div class="tiny">${fmtDate(b.at)} · ${fmtTime(b.at)}</div>
          </div>
        </div>
        <span class="badge badge-${STATUS[b.status].tone}">${STATUS[b.status].ar}</span>
      </div>
      <div class="row-between mt-2">
        <span class="tiny">كود الزيارة <b class="mono">${arDigits(b.code)}</b></span>
        <span class="link-more">تتبّع الزيارة ←</span>
      </div>
    </a>`).join('')}` : ''}

  <div class="section-head"><h2>محتاج إيه النهاردة؟</h2><a class="link-more" href="#/services">كل الخدمات</a></div>
  <div class="grid grid-2" data-t="home-services">
    ${live.filter(s => s.popular).slice(0, 4).map(s => `
      <a class="svc svc-tile" href="#/service/${s.id}" data-t="svc-tile-${s.id}">
        <div class="svc-icon">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
        <div class="svc-name">${esc(s.ar)}</div>
        <div class="row-between" style="width:100%">
          <span class="svc-price">${money(priceOf(s.id))}</span>
          <span class="tiny">${arDigits(s.dur)} د</span>
        </div>
      </a>`).join('')}
  </div>

  <div class="section-head"><h2>ممرضين قريبين من ${esc(area.ar)}</h2><a class="link-more" href="#/nurses">الكل</a></div>
  <div class="hstack" data-t="home-nurses">
    ${pool.slice(0, 5).map(n => `
      <a class="card" href="#/nurse/${n.id}" style="width:200px;flex:0 0 auto" data-t="home-nurse-${n.id}">
        <div class="row">${avatar(n)}<div><div class="strong" style="font-size:13px">${esc(n.name)}</div>
        <div class="tiny">${stars(n.rating)} ${num(n.rating)} · ${arDigits(n.visits)} زيارة</div></div></div>
        <div class="row wrap mt-2" style="gap:4px">${(n.tags || []).slice(0, 2).map(t => `<span class="chip chip-sm">${esc(t)}</span>`).join('')}</div>
      </a>`).join('')}
  </div>

  <div class="section-head"><h2>ليه Nurse؟</h2></div>
  <div class="grid grid-3">
    <div class="card"><div class="svc-icon mb-1">${icon('shield')}</div><div class="strong">توثيق كامل</div><p class="tiny mt-1">كارنيه التمريض + الرقم القومي + شهادة التخرج، ومراجعة من فريق الجودة.</p></div>
    <div class="card"><div class="svc-icon mb-1">${icon('money')}</div><div class="strong">سعر ثابت</div><p class="tiny mt-1">السعر بيظهر قبل الحجز بالتفصيل، ومفيش أي إضافة بعد الزيارة.</p></div>
    <div class="card"><div class="svc-icon mb-1">${icon('lock')}</div><div class="strong">كود زيارة</div><p class="tiny mt-1">كود ٦ أرقام يضمن إن اللي دخل البيت هو الممرض اللي حجزته.</p></div>
  </div>

  <div class="section-head"><h2>أسئلة بتتكرر</h2><a class="link-more" href="#/help">كل الأسئلة</a></div>
  <div class="card">
    ${FAQ.slice(0, 3).map((f, i) => `<details ${i === 0 ? 'open' : ''} style="padding:6px 0"><summary style="font-weight:600;cursor:pointer">${esc(f.q)}</summary><p class="tiny mt-1">${esc(f.a)}</p></details>`).join('')}
  </div>`;
}

export function services(params, query) {
  const q = (query.q || '').trim();
  const cat = query.cat || '';
  const sort = query.sort || 'pop';
  const avail = query.avail || '';
  let list = activeServices().filter(s => (!cat || s.cat === cat) && (!q || (s.ar + ' ' + s.en + ' ' + s.desc).includes(q)));
  if (sort === 'price') list = [...list].sort((a, b) => a.price - b.price);
  else if (sort === 'priceDesc') list = [...list].sort((a, b) => b.price - a.price);
  else if (sort === 'pop') list = [...list].sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
  if (avail === 'now') list = list.filter(s => s.dur <= 60);
  const area = areaOf(state.areaId);
  return `
  <div class="row-between mb-2">
    <h1 class="h1">الخدمات</h1>
    <span class="badge badge-gray">${arDigits(list.length)} خدمة</span>
  </div>
  <form data-form="search" class="mb-2">
    <div class="input-icon">${icon('search')}
      <input class="input" type="search" name="q" value="${esc(q)}" placeholder="ابحث: حقن، كانيولا، غيار…" data-t="services-search" aria-label="بحث">
    </div>
  </form>
  <div class="chips mb-2">
    <button class="chip ${!cat ? 'active' : ''}" data-act="filter" data-k="cat" data-v="" data-t="cat-all">الكل</button>
    ${CATEGORIES.map(c => `<button class="chip ${cat === c.id ? 'active' : ''}" data-act="filter" data-k="cat" data-v="${c.id}" data-t="cat-${c.id}">${icon(c.icon)} ${esc(c.ar)}</button>`).join('')}
  </div>
  <div class="row-between mb-2">
    <div class="row" style="gap:6px">
      <button class="chip chip-sm ${sort === 'pop' ? 'active' : ''}" data-act="filter" data-k="sort" data-v="pop" data-t="sort-pop">الأكثر طلبًا</button>
      <button class="chip chip-sm ${sort === 'price' ? 'active' : ''}" data-act="filter" data-k="sort" data-v="price" data-t="sort-price">الأرخص</button>
      <button class="chip chip-sm ${sort === 'priceDesc' ? 'active' : ''}" data-act="filter" data-k="sort" data-v="priceDesc" data-t="sort-price-desc">الأغلى</button>
    </div>
    <button class="chip chip-sm ${avail === 'now' ? 'active' : ''}" data-act="filter" data-k="avail" data-v="${avail === 'now' ? '' : 'now'}" data-t="filter-now">${icon('clock')} أقل من ساعة</button>
  </div>
  <p class="tiny mb-2">الأسعار المعروضة في ${esc(area.ar)} — بتتغير حسب المنطقة وساعة الزيارة.</p>
  <div class="stack" data-t="services-list">
    ${list.length ? list.map(s => `
      <a class="svc" href="#/service/${s.id}" data-t="svc-${s.id}">
        <div class="svc-icon">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
        <div class="svc-body">
          <div class="svc-name">${esc(s.ar)} ${s.popular ? '<span class="badge">الأكثر طلبًا</span>' : ''}</div>
          <div class="svc-meta"><span>${arDigits(s.dur)} دقيقة</span><span>${s.needsRx ? 'محتاج روشتة' : 'مش محتاج روشتة'}</span></div>
        </div>
        <div class="svc-price-col">
          <div class="svc-price">${money(priceOf(s.id))}</div>
          <div class="tiny">يبدأ من</div>
        </div>
      </a>`).join('') : emptyState('search', 'مفيش نتائج', 'جرّب كلمة تانية أو شيل الفلاتر.', `<button class="btn btn-outline btn-sm mt-2" data-act="clearFilters">شيل الفلاتر</button>`)}
  </div>`;
}

export function serviceDetail(id) {
  const s = svcById(id);
  const area = areaOf(state.areaId);
  const on = serviceActive(s.id);
  const avail = nursesList().filter(n => n.specialties.includes(s.id) && n.areas.includes(state.areaId));
  const others = activeServices().filter(x => x.cat === s.cat && x.id !== s.id).slice(0, 3);
  const q = quote({ serviceId: s.id, areaId: state.areaId });
  return `
  <a class="btn-link mb-2" href="#/services" style="display:inline-block">→ كل الخدمات</a>
  ${on ? '' : `<div class="banner banner-warn mb-2">${icon('alert')}<span>الخدمة دي متوقفة مؤقتًا ومش بتتقبل حجز دلوقتي.</span></div>`}
  <div class="card card-pad-lg">
    <div class="row" style="align-items:flex-start">
      <div class="svc-icon" style="width:60px;height:60px">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
      <div class="grow">
        <h1 class="h1" data-t="service-title">${esc(s.ar)}</h1>
        <div class="row wrap mt-1" style="gap:6px">
          <span class="badge">${arDigits(s.dur)} دقيقة</span>
          ${s.needsRx ? '<span class="badge badge-amber">محتاج روشتة</span>' : '<span class="badge badge-gray">مش محتاج روشتة</span>'}
          <span class="badge badge-gray">${esc(area.ar)}</span>
        </div>
      </div>
    </div>
    <p class="sub mt-2">${esc(s.desc)}</p>
    <div class="row-between mt-2" style="background:var(--mint-50);padding:12px;border-radius:14px">
      <div><div class="tiny">السعر في ${esc(area.ar)}</div><div class="strong" style="font-size:20px" data-t="service-price">${money(q.total)}</div></div>
      <div class="row" style="gap:8px"><button class="icon-btn" data-act="shareService" data-id="${s.id}" aria-label="مشاركة" data-t="share-service">${icon('share')}</button>
      ${on ? `<a class="btn btn-primary" href="#/book/${s.id}" data-t="service-book">احجز الزيارة</a>`
        : `<button class="btn btn-outline" data-act="notifyMe" data-id="${s.id}" data-t="service-soon">${icon('bell')} بلّغني لما ترجع</button>`}</div>
    </div>
  </div>

  <div class="section-head"><h2>الخدمة بتشمل إيه</h2></div>
  <div class="card">
    <ul class="col" style="gap:8px">
      ${s.includes.map(i => `<li class="row" style="gap:8px;align-items:flex-start"><span class="teal">${icon('check')}</span><span style="font-size:13.5px">${esc(i)}</span></li>`).join('')}
    </ul>
  </div>

  <div class="section-head"><h2>جهّز إيه قبل الزيارة</h2></div>
  <div class="banner banner-info">${icon('info')}<span>${esc(s.prep || 'محتاج بس مكان مريح وتأكد إن المريض في البيت وقت الزيارة.')}</span></div>

  <div class="section-head"><h2>ممرضين بيعملوا الخدمة دي في ${esc(area.ar)}</h2><a class="link-more" href="#/nurses?service=${s.id}">الكل</a></div>
  ${avail.length ? `<div class="stack">${avail.slice(0, 3).map(n => `
    <a class="nurse" href="#/nurse/${n.id}" data-t="svc-nurse-${n.id}">
      ${avatar(n)}
      <div class="grow"><div class="strong">${esc(n.name)} ${n.status === 'now' ? '<span class="badge badge-green">متاح</span>' : ''}</div>
        <div class="tiny">${stars(n.rating)} ${num(n.rating)} · ${arDigits(n.exp)} سنة خبرة · يرد في ${arDigits(n.response)} د</div></div>
      <div class="price-tag">${money(Math.round(priceOf(s.id) * n.priceFactor))}</div>
    </a>`).join('')}</div>`
    : `<div class="banner banner-warn">${icon('alert')}<span>مفيش ممرض متاح للخدمة دي في ${esc(area.ar)} دلوقتي — غيّر المنطقة من أعلى الصفحة أو كلّم الدعم.</span></div>`}

  ${others.length ? `<div class="section-head"><h2>خدمات قريبة</h2></div><div class="stack">${others.map(o => `
    <a class="svc" href="#/service/${o.id}"><div class="svc-icon">${icon(CATEGORIES.find(c => c.id === o.cat).icon)}</div>
    <div class="svc-body"><div class="svc-name">${esc(o.ar)}</div><div class="svc-meta"><span>${arDigits(o.dur)} دقيقة</span></div></div>
    <div class="svc-price">${money(o.price)}</div></a>`).join('')}</div>` : ''}`;
}

export function nurses(params, query) {
  const serviceId = query.service || '';
  const gender = query.gender || '';
  const night = query.night === '1';
  const sort = query.sort || 'rating';
  const areaOnly = query.area === '1';
  /* الممرض اللي لسه محددش أسعاره مبيظهرش للمريض — السعر مش بيرجع للسعر الافتراضي في السر */
  let list = nursesList().filter(n => n.hasPrices !== false).filter(n => (!serviceId || n.specialties.includes(serviceId)) && (!gender || n.gender === gender) && (!night || n.night));
  if (areaOnly) list = list.filter(n => n.areas.includes(state.areaId));
  /* السعر بيظهر بس لما تكون الخدمة معروفة — مفيش رقم افتراضي */
  const nursePrice = n => serviceId ? Math.round(priceOf(serviceId) * (typeof n.priceFactor === 'number' ? n.priceFactor : 1)) : null;
  /* من غير خدمة مختارة: أرخص خدمة بيقدمها الممرض فعلًا — مفيش رقم افتراضي */
  const fromPrice = (n) => {
    const factor = typeof n.priceFactor === 'number' ? n.priceFactor : 1;
    const own = Object.values(n.pricing || {}).filter(v => typeof v === 'number' && v > 0);
    const prices = own.length ? own.map(v => Math.round(v * factor)) : (n.specialties || []).map(id => Math.round(priceOf(id) * factor));
    return prices.length ? Math.min(...prices) : null;
  };
  const prices = serviceId ? list.map(nursePrice) : [];
  const minP = prices.length ? Math.min(...prices) : null;
  const maxP = prices.length ? Math.max(...prices) : null;
  const avgP = prices.length ? Math.round(prices.reduce((t, x) => t + x, 0) / prices.length) : null;
  const effSort = (sort === 'price' && !serviceId) ? 'rating' : sort;
  list = [...list].sort((a, b) => effSort === 'price' ? nursePrice(a) - nursePrice(b) : effSort === 'response' ? a.response - b.response : b.rating - a.rating);
  return `
  <div class="row-between mb-2"><h1 class="h1">الممرضين</h1><span class="badge badge-gray">${arDigits(list.length)}</span></div>
  ${serviceId ? `<div class="banner banner-info mb-2">${icon('info')}<span>بتشوف ممرضين بيعملوا: <b>${esc(svcById(serviceId).ar)}</b></span></div>` : ''}
  <div class="chips mb-2">
    <button class="chip ${!gender ? 'active' : ''}" data-act="nfilter" data-k="gender" data-v="">الكل</button>
    <button class="chip ${gender === 'f' ? 'active' : ''}" data-act="nfilter" data-k="gender" data-v="f" data-t="nf-female">ممرضات</button>
    <button class="chip ${gender === 'm' ? 'active' : ''}" data-act="nfilter" data-k="gender" data-v="m" data-t="nf-male">ممرضين</button>
    <button class="chip ${night ? 'active' : ''}" data-act="nfilter" data-k="night" data-v="${night ? '' : '1'}" data-t="nf-night">${icon('moon')} متاح بالليل</button>
    <button class="chip ${areaOnly ? 'active' : ''}" data-act="nfilter" data-k="area" data-v="${areaOnly ? '' : '1'}" data-t="nf-area">${icon('pin')} في منطقتي</button>
  </div>
  <div class="row-between mb-2">
    <span class="tiny">ترتيب حسب</span>
    <div class="row" style="gap:6px">
      <button class="chip chip-sm ${sort === 'rating' ? 'active' : ''}" data-act="nfilter" data-k="sort" data-v="rating" data-t="ns-rating">التقييم</button>
      ${serviceId ? `<button class="chip chip-sm ${sort === 'price' ? 'active' : ''}" data-act="nfilter" data-k="sort" data-v="price" data-t="ns-price">السعر</button>` : ''}
      <button class="chip chip-sm ${sort === 'response' ? 'active' : ''}" data-act="nfilter" data-k="sort" data-v="response" data-t="ns-response">سرعة الرد</button>
    </div>
  </div>
  ${(() => {
    const rs = list.map(n => n.response).filter(x => typeof x === 'number' && x > 0);
    if (!rs.length) return '';
    return `<div class="row-between mb-2" data-t="resp-compare" style="background:var(--mint-50);border:1px solid var(--mint-100);border-radius:12px;padding:8px 12px">
      <span class="tiny">أسرع رد: <b>${countAr(Math.min(...rs), ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'])}</b></span>
      <span class="tiny">متوسط الرد: <b>${countAr(Math.round(rs.reduce((t, x) => t + x, 0) / rs.length), ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'])}</b></span>
    </div>`;
  })()}
  ${serviceId && prices.length ? `<div class="card card-flat mb-2" data-t="price-compare">
    <div class="tiny mb-1">سعر ${esc(svcById(serviceId).ar)} عند الممرضين المعروضين — قبل فرق المنطقة والاستعجال وزيادة الليل</div>
    <div class="grid grid-3-tight">
      <div class="kpi"><div class="k">الأرخص</div><div class="v" data-t="pc-min">${money(minP)}</div></div>
      <div class="kpi"><div class="k">المتوسط</div><div class="v" data-t="pc-avg">${money(avgP)}</div></div>
      <div class="kpi"><div class="k">الأعلى</div><div class="v" data-t="pc-max">${money(maxP)}</div></div>
    </div>
  </div>` : ''}
  <div class="stack" data-t="nurses-list">
    ${list.length ? list.map(n => `
      <a class="nurse" href="#/nurse/${n.id}" data-t="nurse-${n.id}">
        ${avatar({ ...n, status: '' })}
        <div class="grow">
          <div class="strong">${esc(n.name)}</div>
          <div class="tiny">${stars(n.rating)} ${num(n.rating)} (${arDigits(n.reviews)}) · <span class="nowrap">${countAr(n.exp, ['سنة خبرة', 'سنتين خبرة', 'سنين خبرة', 'سنة خبرة'])}</span></div>
          <div class="nurse-tags">${(n.tags || []).slice(0, 2).map(t => `<span class="chip chip-sm">${esc(t)}</span>`).join('')}</div>
        </div>
        <div class="nurse-price">${serviceId
          ? `<div class="price-tag">${money(nursePrice(n))}</div>${nursePrice(n) === minP ? '<div class="tiny teal" data-t="cheapest-' + n.id + '">الأرخص</div>' : ''}`
          : (fromPrice(n) != null ? `<div class="tiny">يبدأ من</div><div class="price-tag" data-t="from-${n.id}">${money(fromPrice(n))}</div>` : '')}
          <div class="tiny avail ${n.status === 'now' ? 'is-now' : 'is-busy'}"><i></i>${n.status === 'now' ? 'متاح دلوقتي' : 'مشغول'}</div></div>
      </a>`).join('') : emptyState('users', 'مفيش ممرض مطابق', 'جرّب تشيل بعض الفلاتر أو تغيّر المنطقة.')}
  </div>`;
}

export function nurseProfile(id) {
  const n = nurseOf(id) || nursesList()[0];
  const revs = REVIEWS[n.id] || [];
  const fav = state.favorites.includes(n.id);
  const areaNames = n.areas.map(a => (ALL_AREAS.find(x => x.id === a) || {}).ar).filter(Boolean);
  const svcs = SERVICES.filter(s => n.specialties.includes(s.id) && serviceActive(s.id));
  return `
  <a class="btn-link mb-2" href="#/nurses" style="display:inline-block">→ كل الممرضين</a>
  <div class="card card-pad-lg">
    <div class="row" style="align-items:flex-start">
      ${avatar(n, 'avatar-lg')}
      <div class="grow">
        <h1 class="h2" data-t="nurse-name">${esc(n.name)}</h1>
        <div class="verified">${icon('badge')} موثّق — كارنيه تمريض وبطاقة رقم قومي</div>
        <div class="tiny mt-1">${stars(n.rating)} <b>${num(n.rating)}</b> · ${arDigits(n.reviews)} تقييم · ${arDigits(n.visits)} زيارة</div>
      </div>
      <button class="icon-btn" data-act="fav" data-id="${n.id}" aria-label="حفظ في المفضلة" aria-pressed="${fav}" data-t="fav-btn">${fav ? '♥' : '♡'}</button>
    </div>
    <div class="row wrap mt-2" style="gap:6px">
      <span class="badge">${arDigits(n.exp)} سنة خبرة</span>
      <span class="badge ${n.status === 'now' ? 'badge-green' : 'badge-amber'}">${n.status === 'now' ? 'متاح دلوقتي' : 'مشغول حاليًا'}</span>
      <span class="badge badge-gray">يرد في ${arDigits(n.response)} دقيقة</span>
      ${n.night ? '<span class="badge badge-blue">متاح بالليل</span>' : ''}
    </div>
    <p class="sub mt-2">${esc(n.bio)}</p>
    <div class="row wrap mt-2" style="gap:6px">${(n.tags || []).map(t => `<span class="chip chip-sm">${esc(t)}</span>`).join('')}</div>
  </div>

  <div class="section-head"><h2>الخدمات والأسعار</h2></div>
  <div class="card">
    ${svcs.map(s => `<div class="list-row"><div class="ic">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
      <div class="grow"><div class="strong" style="font-size:13.5px">${esc(s.ar)}</div><div class="tiny">${arDigits(s.dur)} دقيقة</div></div>
      <div class="price-tag">${money(Math.round(priceOf(s.id) * n.priceFactor))}</div>
      <a class="btn btn-ghost btn-sm" href="#/book/${s.id}?nurse=${n.id}" data-t="nurse-book-${s.id}">احجز</a></div>`).join('')}
  </div>

  <div class="section-head"><h2>أوقات التواجد</h2></div>
  <div class="card"><div class="row wrap" style="gap:6px">${['السبت ٩ص–٢م', 'الأحد ٩ص–٨م', 'الاثنين ٩ص–٨م', 'الثلاثاء ٢م–١٠م', 'الأربعاء ٩ص–٨م', 'الخميس ١٠ص–٤م'].map(d => `<span class="chip chip-sm">${esc(d)}</span>`).join('')}</div>
    <p class="tiny mt-2">${n.night ? 'متاح للتمريض الليلي من ١٠م لـ ٦ص.' : 'مش متاح في الليل.'}</p></div>

  <div class="section-head"><h2>مناطق التغطية</h2></div>
  <div class="card"><div class="row wrap" style="gap:6px">${areaNames.map(a => `<span class="chip chip-sm">${icon('pin')} ${esc(a)}</span>`).join('')}</div></div>

  <div class="section-head"><h2>التقييمات (${arDigits(revs.length)})</h2></div>
  <div class="card">
    ${revs.length ? revs.map(r => `<div style="padding:10px 0;border-bottom:1px solid var(--line-2)">
      <div class="row-between"><span class="strong" style="font-size:13px">${esc(r.by)}</span><span class="tiny">${esc(r.ago)}</span></div>
      <div>${stars(r.stars)}</div><p class="tiny mt-1" style="color:var(--ink-2)">${esc(r.text)}</p></div>`).join('')
      : `<p class="tiny">لسه مفيش تقييمات لهذا الممرض.</p>`}
  </div>

  <div class="mt-3"><a class="btn btn-primary btn-block btn-lg" href="#/book/${(svcs[0] || activeServices()[0] || SERVICES[0]).id}?nurse=${n.id}" data-t="nurse-book-cta">احجز مع ${esc(n.short)}</a></div>
  <p class="tiny center mt-2">${icon('lock')} رقم الترخيص محفوظ عند فريق الجودة ومش بيتعرض للعامة.</p>`;
}

export function orders() {
  const tab = state.uiOrdersTab || 'active';
  const all = state.bookings;
  const sets = {
    active: all.filter(b => !['completed', 'cancelled'].includes(b.status)),
    done: all.filter(b => b.status === 'completed'),
    cancelled: all.filter(b => b.status === 'cancelled')
  };
  const svcFilter = state.uiOrdersSvc || '';
  const svcIds = [...new Set(all.map(b => b.serviceId))];
  const list = (sets[tab] || []).filter(b => !svcFilter || b.serviceId === svcFilter);
  return `
  <h1 class="h1 mb-2">حجوزاتي</h1>
  <div class="tabs" role="tablist">
    <button role="tab" aria-selected="${tab === 'active'}" data-act="ordersTab" data-v="active" data-t="tab-active">الجارية (${arDigits(sets.active.length)})</button>
    <button role="tab" aria-selected="${tab === 'done'}" data-act="ordersTab" data-v="done" data-t="tab-done">المكتملة (${arDigits(sets.done.length)})</button>
    <button role="tab" aria-selected="${tab === 'cancelled'}" data-act="ordersTab" data-v="cancelled" data-t="tab-cancelled">الملغاة (${arDigits(sets.cancelled.length)})</button>
  </div>
  ${svcIds.length > 1 ? `<div class="chips mb-2" data-t="orders-filter">
    <button class="chip chip-sm ${svcFilter ? '' : 'active'}" data-act="ordersSvc" data-v="" data-t="osvc-all">كل الخدمات</button>
    ${svcIds.map(id => `<button class="chip chip-sm ${svcFilter === id ? 'active' : ''}" data-act="ordersSvc" data-v="${id}" data-t="osvc-${id}">${esc(svcById(id).ar)}</button>`).join('')}
  </div>` : ''}
  <div class="stack" data-t="orders-list">
    ${list.length ? list.map(b => {
      const s = svcById(b.serviceId); const n = b.nurseId ? nurseOf(b.nurseId) : null; const st = STATUS[b.status];
      const late = b.at && new Date(b.at).getTime() < Date.now() - 20 * 60000 && ['searching', 'accepted'].includes(b.status);
      return `<div class="card" data-t="order-${b.id}">
        <div class="row-between">
          <div class="row"><div class="svc-icon">${icon(CATEGORIES.find(c => c.id === s.cat).icon)}</div>
            <div><div class="strong">${esc(s.ar)}</div><div class="tiny">${fmtDate(b.at)} · ${fmtTime(b.at)}</div></div></div>
          <span class="badge badge-${st.tone}" data-t="status-${b.id}">${st.ar}</span>
        </div>
        ${late ? (b.status === 'searching' || !b.nurseId
          ? `<div class="missed-strip mt-2" data-t="missed-${b.id}">${icon('info')}<span class="grow">محدش قبل الحجز في الميعاد</span>
             <a class="btn btn-primary btn-sm" href="#/book/${b.serviceId}" data-t="missed-rebook-${b.id}">احجز تاني</a></div>`
          : `<div class="missed-strip mt-2" data-t="missed-${b.id}">${icon('clock')}<span class="grow">الموعد فات</span>
             <button class="btn btn-primary btn-sm" data-act="reschedule" data-id="${b.id}" data-t="missed-resched-${b.id}">أعد الجدولة</button></div>`) : ''}
        <div class="row-between mt-2" style="font-size:12.5px">
          <span class="tiny">${n ? 'الممرض: ' + esc(n.short) : 'بنحاول نلاقي ممرض'}</span>
          <span class="price-tag">${money(b.price.total)}</span>
        </div>
        <div class="row mt-2" style="gap:8px;flex-wrap:wrap">
          ${!['completed', 'cancelled'].includes(b.status) ? `<a class="btn btn-ghost btn-sm" href="#/track/${b.id}" data-t="track-${b.id}">تتبّع</a>` : ''}
          ${b.status === 'completed' && !b.rating ? `<a class="btn btn-primary btn-sm" href="#/rate/${b.id}" data-t="rate-${b.id}">قيّم الزيارة</a>` : ''}
          ${b.status === 'completed' ? `<a class="btn btn-outline btn-sm" href="#/report/${b.id}" data-t="report-${b.id}">التقرير</a>` : ''}
          ${b.status === 'completed' ? `<a class="btn btn-outline btn-sm" href="#/receipt/${b.id}" data-t="receipt-${b.id}">الإيصال</a>` : ''}
          ${b.status === 'completed' ? `<button class="btn btn-outline btn-sm" data-act="rebook" data-id="${b.id}" data-t="rebook-${b.id}">إعادة حجز</button>` : ''}
          ${!['completed', 'cancelled'].includes(b.status) ? `<button class="btn btn-outline btn-sm" data-act="reschedule" data-id="${b.id}" data-t="resched-${b.id}">تأجيل</button>` : ''}
          ${!['completed', 'cancelled'].includes(b.status) ? `<button class="btn btn-danger btn-sm" data-act="cancel" data-id="${b.id}" data-t="cancel-${b.id}">إلغاء</button>` : ''}
          ${b.status === 'cancelled' ? `<span class="tiny">السبب: ${esc(b.cancelReason || '—')}</span>` : ''}
        </div>
      </div>`;
    }).join('') : emptyState('bag', svcFilter ? 'مفيش حجوزات بالخدمة دي' : 'مفيش حجوزات هنا', svcFilter ? 'جرّب تشيل الفلتر أو تبص على تاب تاني.' : 'ابدأ بحجز زيارة من الخدمات.', `<a class="btn btn-primary btn-sm mt-2" href="#/services">شوف الخدمات</a>`)}
  </div>`;
}

export function track(id) {
  const b = bookingById(id);
  if (!b) return emptyState('alert', 'الحجز مش موجود', 'الحجز ده مش موجود في النسخة دي.', `<a class="btn btn-outline btn-sm mt-2" href="#/orders">رجوع للحجوزات</a>`);
  const s = svcById(b.serviceId); const n = b.nurseId ? nurseOf(b.nurseId) : null; const st = STATUS[b.status];
  const flow = ['searching', 'accepted', 'enroute', 'arrived', 'inprogress', 'completed'];
  const idx = flow.indexOf(b.status);
  const leftMs = new Date(b.at).getTime() - Date.now();
  const enrouteEv = (b.timeline || []).filter(x => x.k === 'enroute').slice(-1)[0];
  /* نص الوصول مبني على ميعاد الحجز ووقت تحرّك الممرض — مفيش أرقام تقديرية من عندنا */
  const etaText = b.status === 'searching' ? 'بندور على ممرض…'
    : b.status === 'accepted' ? (leftMs > 0 ? 'الموعد ' + fmtTime(b.at) + ' — ' + humanLeft(leftMs) : 'الموعد عدّى، بنتابع معاك')
    : b.status === 'enroute' ? (enrouteEv ? 'الممرض اتحرك ' + fmtTime(enrouteEv.at) : 'الممرض في الطريق') + ' — الموعد ' + fmtTime(b.at)
    : b.status === 'arrived' ? 'الممرض عند الباب دلوقتي'
    : b.status === 'inprogress' ? 'الزيارة جارية دلوقتي'
    : b.status === 'completed' ? 'الزيارة خلصت'
    : 'الحجز ملغي';
  return `
  <div class="row-between mb-2"><h1 class="h1">تتبّع الزيارة</h1><span class="badge badge-${st.tone}" data-t="track-status">${st.ar}</span></div>
  <div class="map-box mb-2" data-t="track-map">
    <svg class="route" viewBox="0 0 320 170" preserveAspectRatio="none" aria-hidden="true">
      <path d="M20 140 C 90 130, 100 70, 170 70 S 250 40, 300 30" fill="none" stroke="#12a094" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>
      <circle cx="20" cy="140" r="6" fill="#0b6b66"/><circle cx="300" cy="30" r="7" fill="#e4572e"/>
    </svg>
    <div class="map-note" data-t="map-note">رسم توضيحي — مفيش تتبّع مباشر</div>
    <div class="eta-pill" data-t="eta">${etaText}</div>
  </div>

  <div class="card mb-2${b.status === 'enroute' ? ' enroute-card' : ''}" data-t="nurse-card">
    ${b.status === 'enroute' ? `<div class="enroute-strip" data-t="enroute-card">${icon('pin')}
      <span>الممرض في الطريق${enrouteEv ? ' · اتحرك الساعة ' + fmtTime(enrouteEv.at) : ''} · الموعد ${fmtTime(b.at)}</span>
      <span class="badge badge-blue" data-t="enroute-badge">في الطريق</span></div>` : ''}
    <div class="row-between">
      <div class="row">${n ? avatar(n) : '<div class="avatar" style="background:#c9860a">؟</div>'}
        <div><div class="strong">${n ? esc(n.name) : 'بنحاول نلاقي ممرض'}</div>
        <div class="tiny">${n ? stars(n.rating) + ' ' + num(n.rating) + ' · ' + arDigits(n.visits) + ' زيارة' : 'الطلب بيتبعت لأقرب الممرضين'}</div></div>
      </div>
      <div class="row" style="gap:6px">
        ${n ? `<button class="btn btn-ghost btn-sm" data-act="chat" data-id="${b.id}" data-t="chat-btn">${icon('chat')} راسل الممرض</button>
             <button class="btn btn-ghost btn-sm" data-act="support" data-t="support-btn">${icon('phone')} الدعم</button>`
          : `<button class="btn btn-ghost btn-sm" data-act="support" data-t="chat-btn">${icon('chat')} كلّم الدعم</button>`}
      </div>
    </div>
    <div class="divider"></div>
    <div class="row-between">
      <div><div class="tiny">كود الزيارة — قوله للممرض عند الباب</div><div class="strong mono" style="font-size:22px;letter-spacing:3px" data-t="visit-code">${arDigits(b.code)}</div></div>
      <div class="row" style="gap:6px">
        <button class="btn btn-outline btn-sm" data-act="copyCode" data-code="${b.code}" data-t="copy-code">${icon('doc')} نسخ</button>
        <a class="btn btn-ghost btn-sm" href="https://wa.me/?text=${encodeURIComponent('كود الزيارة: ' + b.code + ' — ' + svcById(b.serviceId).ar)}" target="_blank" rel="noopener" data-t="share-code">${icon('share')} واتساب</a>
      </div>
    </div>
  </div>

  <div class="card mb-2">
    <div class="row-between mb-2"><h2 class="h2">حالة الزيارة</h2><span class="tiny">${esc(s.ar)}</span></div>
    <div class="tl">
      ${[['searching', 'تم إرسال الطلب', 'بنبعت طلبك لأقرب الممرضين المتاحين.'], ['accepted', 'الممرض وافق', 'الممرض هيتحرك في الميعاد المحدد.'], ['enroute', 'في الطريق', 'الممرض اتحرك ناحية العنوان.'], ['arrived', 'وصل الباب', 'قول له كود الزيارة قبل ما تدخله.'], ['inprogress', 'الزيارة جارية', 'الممرض بيعمل الخدمة ويسجل الملاحظات.'], ['completed', 'خلصت', 'التقرير جاهز وتقدر تقيّم.']]
        .map(([k, t, d]) => {
          const i = flow.indexOf(k);
          const cls = i < idx ? 'done' : i === idx ? 'now' : '';
          const ev = b.timeline.find(x => x.k === k);
          return `<div class="tl-item ${cls}" data-t="tl-${k}"><h4>${t}</h4><p>${d}${ev ? ' · ' + fmtTime(ev.at) : ''}</p></div>`;
        }).join('')}
      ${b.status === 'cancelled' ? `<div class="tl-item done" data-t="tl-cancelled"><h4>ملغي</h4><p>${esc(b.cancelReason || '')}</p></div>` : ''}
      ${(b.timeline || []).filter(x => x.k === 'rescheduled').slice(-1).map(x => `<div class="tl-item done" data-t="tl-rescheduled"><h4>تم تأجيل الموعد</h4><p>${fmtDate(x.at)} · ${fmtTime(x.at)}</p></div>`).join('')}
    </div>
  </div>

  <div class="card mb-2">
    <h2 class="h2 mb-2">تفاصيل الحجز</h2>
    <div class="price-line"><span>الخدمة</span><b>${esc(s.ar)}</b></div>
    <div class="price-line"><span>الموعد</span><b>${fmtDate(b.at)} · ${fmtTime(b.at)}</b></div>
    <div class="price-line"><span>العنوان</span><b style="max-width:60%;text-align:end">${esc(addressText(b.addressId))}</b></div>
    <div class="price-line"><span>المريض</span><b>${esc(b.patient.name)} · ${arDigits(b.patient.age)} سنة</b></div>
    <div class="price-line"><span>الدفع</span><b>${payName(b.payment)}</b></div>
    <div class="price-line total"><span>الإجمالي</span><span>${money(b.price.total)}</span></div>
  </div>

  ${b.status === 'completed' ? `<a class="btn btn-primary btn-block btn-lg" href="#/rate/${b.id}" data-t="track-rate">قيّم الزيارة</a>` : ''}
  ${!['completed', 'cancelled'].includes(b.status) ? `
    <div class="row mt-2" style="gap:8px">
      <button class="btn btn-outline grow" data-act="reschedule" data-id="${b.id}" data-t="resched-track">تأجيل الموعد</button>
      <button class="btn btn-danger" data-act="cancel" data-id="${b.id}" data-t="cancel-track">إلغاء</button>
    </div>
    <p class="center mt-2"><button class="btn-link" style="font-size:12px" data-act="advance" data-id="${b.id}" data-t="advance">تقدّم الحالة — وضع العرض</button></p>` : ''}`;
}

export function addressText(id) {
  const a = state.addresses.find(x => x.id === id);
  if (!a) return 'العنوان غير محدد';
  const area = ALL_AREAS.find(x => x.id === a.area);
  return `${a.street} — ${area ? area.ar : ''}`;
}
export function payName(p) {
  return { cash: 'كاش عند الزيارة', card: 'بطاقة (تجريبي)', wallet: 'محفظة إلكترونية', vcash: 'رصيد Nurse' }[p] || p;
}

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
    ${b.price.discount ? `<div class="price-line discount"><span>خصم ${esc(b.promo || '')}</span><span>- ${money(b.price.discount)}</span></div>` : ''}
    ${b.tip ? `<div class="price-line"><span>بقشيش</span><span>${money(b.tip)}</span></div>` : ''}
    <div class="price-line total"><span>الإجمالي</span><span data-t="receipt-total">${money(b.price.total)}</span></div>
    <div class="price-line"><span>طريقة الدفع</span><b>${payName(b.payment)}</b></div>
    <p class="tiny mt-3">إيصال من نسخة عرض تجريبية — مش مستند ضريبي ومفيش أي مبلغ حقيقي اتحصل.</p>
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
export function record(params, query) {
  const names = [state.user.name, ...state.family.map(f => f.name)];
  const asked = (query && query.p) || (params && params[0]) || '';
  const sel = names.includes(asked) ? asked : state.user.name;
  const visits = state.bookings
    .filter(b => b.patient && b.patient.name === sel)
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  const withV = visits.filter(v => v.vitals);
  const last = visits[0];
  return `
  <div class="print-head"><div class="ph-brand">الملف الطبي — ${esc(sel)}</div>
    <div class="tiny">${fmtDateY(new Date().toISOString())}</div><div class="ph-line"></div></div>
  <div class="row-between mb-2 no-print"><h1 class="h1">الملف الطبي</h1>
    <button class="btn btn-outline btn-sm" data-act="printRecord" data-t="print-record">${icon('doc')} طباعة / PDF</button></div>
  ${names.length > 1 ? `<div class="chips mb-2 no-print">${names.map((nm, i) => `<a class="chip ${nm === sel ? 'active' : ''}" href="#/record?p=${encodeURIComponent(nm)}" data-t="rec-who-${i}">${esc(nm)}</a>`).join('')}</div>` : ''}
  <div class="card mb-2" data-t="rec-summary">
    <div class="row-between"><div><div class="strong">${esc(sel)}</div><div class="tiny">${arDigits(visits.length)} ${plural(visits.length, ['زيارة مسجلة', 'زيارتين مسجلتين', 'زيارات مسجلة', 'زيارة مسجلة'])}</div></div>
      <div class="tiny">${last ? 'آخر زيارة: ' + fmtDateY(last.at) : 'مفيش زيارات'}</div></div>
  </div>
  <div class="card mb-2" data-t="rec-vitals">
    <div class="strong mb-1">القياسات</div>
    ${withV.length ? `<div style="overflow-x:auto"><table class="table" data-t="rec-vitals-table">
      <thead><tr><th>التاريخ</th><th>الضغط</th><th>النبض</th><th>الحرارة</th><th>الأكسجين</th><th>السكر</th><th>ملاحظة</th></tr></thead>
      <tbody>${withV.map(v => { const f = vitalFlags(v.vitals); return `<tr>
        <td class="nowrap">${fmtDateY(v.at)}</td>
        <td>${v.vitals.bpSys ? arDigits(v.vitals.bpSys) + '/' + arDigits(v.vitals.bpDia) : '—'}</td>
        <td>${v.vitals.pulse ? arDigits(v.vitals.pulse) : '—'}</td>
        <td>${v.vitals.temp ? num(v.vitals.temp) : '—'}</td>
        <td>${v.vitals.spo2 ? arDigits(v.vitals.spo2) + '٪' : '—'}</td>
        <td>${v.vitals.glucose ? arDigits(v.vitals.glucose) : '—'}</td>
        <td class="tiny">${f.length ? '<span class="red">' + esc(f.join(' · ')) + '</span>' : 'طبيعي'}</td></tr>`; }).join('')}</tbody>
    </table></div>` : `<p class="tiny" data-t="rec-vitals-empty">مفيش قياسات مسجلة لحد دلوقتي — القياسات بتتسجل بعد كل زيارة.</p>`}
  </div>
  <div class="card" data-t="rec-visits">
    <div class="strong mb-1">الزيارات</div>
    ${visits.length ? `<div class="stack">${visits.map(b => {
      const s2 = svcById(b.serviceId); const n2 = b.nurseId ? nurseOf(b.nurseId) : null; const st = STATUS[b.status];
      return `<div class="row-between" data-t="rec-visit-${b.id}">
        <div><div class="strong" style="font-size:13px">${esc(s2.ar)}</div>
          <div class="tiny">${fmtDateY(b.at)} · ${n2 ? esc(n2.short) : '—'}</div></div>
        <div class="row" style="gap:8px"><span class="badge badge-${st.tone}">${st.ar}</span>
          ${b.report ? `<a class="btn btn-ghost btn-sm" href="#/report/${b.id}" data-t="rec-report-${b.id}">التقرير</a>` : ''}</div>
      </div>`; }).join('')}</div>` : `<p class="tiny">مفيش زيارات مسجلة.</p>`}
  </div>
  <p class="tiny mt-2">${icon('lock')} الملف ده بيجمع زياراتك المسجلة في النسخة دي بس.</p>`;
}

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
    <p class="tiny">لو ألغيت قبل ما الممرض يتحرك، المبلغ اللي دفعته من رصيد Nurse بيرجع لك كامل. لو ألغيت بعد ما الممرض اتحرك أو بعد ميعاد الزيارة، بيتخصم ${arDigits(CANCEL_FEE_PCT)}٪ وبيرجع لك ${arDigits(100 - CANCEL_FEE_PCT)}٪. الحجز بالكاش مش بيتأثر، والرقم بيظهر لك قبل تأكيد الإلغاء.</p>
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

export function notifications() {
  const q = (state.uiNotifQ || '').trim();
  const onlyUnread = state.uiNotifUnread === true;
  const list = state.notifications.filter(n => (!onlyUnread || !n.read) && (!q || (n.title + ' ' + n.body).includes(q)));
  return `
  <div class="row-between mb-2"><h1 class="h1">الإشعارات</h1><button class="btn-link" data-act="markRead" data-t="mark-read">علّم الكل كمقروء</button></div>
  <div class="input-icon mb-2">${icon('search')}
    <input class="input" data-notif-q value="${esc(q)}" placeholder="ابحث في الإشعارات" aria-label="بحث في الإشعارات" data-t="notif-search">
  </div>
  <div class="chips mb-2">
    <button class="chip chip-sm ${onlyUnread ? '' : 'active'}" data-act="notifFilter" data-v="all" data-t="nf-all">الكل</button>
    <button class="chip chip-sm ${onlyUnread ? 'active' : ''}" data-act="notifFilter" data-v="unread" data-t="nf-unread">غير مقروء (${arDigits(state.notifications.filter(n => !n.read).length)})</button>
  </div>
  <div class="stack" data-t="notif-list">
    ${list.length ? list.map(n => {
      const inner = `<div class="row-between"><div class="row" style="gap:8px"><span class="n-dot ${esc(n.read ? 'read' : '')}"></span><div class="strong" style="font-size:13.5px">${esc(n.title)}</div></div><span class="tiny">${rel(n.at)}</span></div>
      <p class="tiny mt-1">${esc(n.body)}</p>
      <div class="row-between mt-1">
        ${n.link ? '<span class="btn-link">افتح</span>' : '<span></span>'}
        ${n.read ? '<span class="tiny">مقروء</span>' : `<button class="btn btn-ghost btn-sm" data-act="markReadOne" data-id="${n.id}" data-t="read-${n.id}">علّم كمقروء</button>`}
      </div>`;
      return `<div class="card notif ${n.read ? '' : 'unread'}" data-t="notif" data-act="openNotif" data-id="${n.id}" data-href="${esc(n.link || '')}" role="button" tabindex="0">${inner}</div>`;
    }).join('') : emptyState('bell', 'مفيش إشعارات', 'هنبلغك أول ما يبقى في حاجة.')}
  </div>`;
}
function rel(iso) {
  const diff = (Date.now() - new Date(iso)) / 60000;
  if (diff < 1) return 'الآن';
  if (diff < 60) return `قبل ${arDigits(Math.round(diff))} د`;
  if (diff < 1440) return `قبل ${arDigits(Math.round(diff / 60))} س`;
  return `قبل ${arDigits(Math.round(diff / 1440))} يوم`;
}
