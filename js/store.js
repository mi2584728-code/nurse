/* الحالة والتخزين: كل البيانات محلية في المتصفح (localStorage) — نسخة عرض تجريبية. */
import { SERVICES, NURSES, ALL_AREAS, GOVERNORATES, PROMOS, CANCEL_FEE_PCT } from './data.js';
import { arDigits } from './ui.js';

const KEY = 'nurse.state.v1';
const nowISO = () => new Date().toISOString();
const uid = (p) => p + Math.random().toString(36).slice(2, 8);
const code6 = () => String(Math.floor(100000 + Math.random() * 900000));

export const STATUS = {
  searching: { ar: 'بندور على ممرض', tone: 'amber', step: 0 },
  accepted: { ar: 'الممرض وافق على الحجز', tone: 'blue', step: 1 },
  enroute: { ar: 'الممرض في الطريق', tone: 'blue', step: 2 },
  arrived: { ar: 'الممرض وصل', tone: 'green', step: 3 },
  inprogress: { ar: 'الزيارة جارية', tone: 'green', step: 4 },
  completed: { ar: 'الزيارة خلصت', tone: 'green', step: 5 },
  cancelled: { ar: 'ملغي', tone: 'red', step: -1 }
};

export function areaOf(id) { return ALL_AREAS.find(a => a.id === id) || ALL_AREAS[0]; }
export function serviceOf(id) { return SERVICES.find(s => s.id === id) || SERVICES[0]; }

/* أسعار الخدمات وتفعيلها بييجوا من الإدارة — التعديل في الكتالوج لازم يوصل للمريض. */
export function priceOf(id) {
  const o = state.admin.services.find(x => x.id === id);
  return o && typeof o.price === 'number' && o.price > 0 ? o.price : serviceOf(id).price;
}
export function serviceActive(id) {
  const o = state.admin.services.find(x => x.id === id);
  return o ? o.active !== false : true;
}
export function activeServices() { return SERVICES.filter(s => serviceActive(s.id)); }
export function activePromos() { return state.admin.promos.filter(p => p.active !== false); }
export function areaActive(id) { return state.admin.areasActive[id] !== false; }
export function activeAreas() { return ALL_AREAS.filter(a => areaActive(a.id)); }
export function activeGovernorates() {
  return GOVERNORATES.map(g => ({ ...g, areas: g.areas.filter(a => areaActive(a.id)) })).filter(g => g.areas.length);
}
export function walletBalance() { return Math.max(0, Math.round(state.wallet || 0)); }
export function walletHistory() {
  state.walletLog = state.walletLog || [];
  return [...state.walletLog].sort((a, b) => new Date(b.at) - new Date(a.at));
}
export function addWallet(n, note = '', bookingId = '') {
  state.wallet = Math.max(0, Math.round((state.wallet || 0) + n));
  state.walletLog = state.walletLog || [];
  state.walletLog.unshift({ id: uid('wl'), at: nowISO(), kind: n >= 0 ? 'topup' : 'charge', amount: Math.round(n), note, bookingId });
  state.walletLog = state.walletLog.slice(0, 40);
  save();
  return state.wallet;
}

/* قائمة الممرضين = الممرضين المعتمدين + الطلبات اللي الإدارة اعتمدتها */
export function nursesList() {
  if (!stateReady) return NURSES.slice();
  const approved = state.admin.approvals
    .filter(a => a.status === 'approved' && a.nurseId !== 'me')
    .map(a => ({
      id: 'ap-' + a.id, name: a.name, short: (a.name || '').replace(/^أ\.\s*/, '').split(' ')[0] || a.name,
      gender: a.gender || 'f', exp: a.exp || 3, rating: 4.7, reviews: 0, visits: 0,
      specialties: a.specialties && a.specialties.length ? a.specialties : ['im-injection', 'vitals'],
      areas: a.areas && a.areas.length ? a.areas : ['smouha'], response: 12, night: false, priceFactor: 1,
      status: 'now', color: '#0e7f78', bio: 'ممرض/ة معتمد على المنصة بعد مراجعة المستندات.', tags: ['موثّق حديثًا'],
      fresh: true, hasPrices: false
    }));
  const priced = (o) => Object.values(o || {}).some(v => typeof v === 'number' && v > 0);
  const mine = state.nurse ? [{ ...state.nurse, id: 'me', rating: state.nurse.rating || 4.8,
    tags: state.nurse.tags || ['خبرة منزلية', 'مواعيد دقيقة'], hasPrices: priced(state.nurse.pricing) }] : [];
  return [...NURSES.map(n => ({ ...n, hasPrices: true })), ...mine, ...approved];
}
export function nurseOf(id) { return nursesList().find(n => n.id === id) || null; }

export function quote({ serviceId, nurseId, areaId, mode = 'scheduled', at = null, promo = null, tip = 0 }) {
  const svc = serviceOf(serviceId);
  const area = areaOf(areaId);
  const nurse = nurseId ? nurseOf(nurseId) : null;
  const when = at ? new Date(at) : new Date();
  const hour = when.getHours();
  const isNight = hour >= 22 || hour < 6;
  /* لو الممرض حدد سعره بنفسه للخدمة دي، ده السعر اللي المريض بيدفعه فعلًا */
  const own = nurse && nurse.pricing ? nurse.pricing[serviceId] : null;
  const hasOwn = typeof own === 'number' && own > 0;
  const base = hasOwn ? own : priceOf(serviceId);
  const areaFee = area.fee || 0;
  const nightFee = isNight ? Math.round(base * 0.25) : 0;
  const urgentFee = mode === 'now' ? Math.round(base * 0.15) : 0;
  const nurseAdj = (!hasOwn && nurse) ? Math.round(base * ((nurse.priceFactor || 1) - 1)) : 0;
  const subtotal = base + areaFee + nightFee + urgentFee + nurseAdj;
  let discount = 0;
  const p = promo ? (stateReady ? activePromos() : PROMOS).find(x => x.code === promo) : null;
  if (p && subtotal >= (p.min || 0)) {
    discount = p.type === 'pct' ? Math.min(p.max || Infinity, Math.round(subtotal * p.value / 100)) : p.value;
  }
  const total = Math.max(0, subtotal - discount) + (tip || 0);
  return { base, areaFee, nightFee, urgentFee, nurseAdj, discount, tip: tip || 0, subtotal, total, isNight, commission: Math.round(total * (((state && state.admin && typeof state.admin.commission === 'number') ? state.admin.commission : 20) / 100)), dur: svc.dur, promoValid: !!p && discount > 0 };
}

function seedNurse() {
  return {
    id: 'me', name: 'أ. مريم عبد الرحمن', short: 'مريم', gender: 'f', exp: 7, rating: 4.8, reviews: 62, visits: 148,
    color: '#0e7f78', status: 'now', night: true, radius: 8, bio: 'ممرضة خبرة ٧ سنين في الرعاية المنزلية والكانيولا والغيار.',
    specialties: ['im-injection', 'cannula', 'wound-dressing', 'vitals', 'postop'],
    areas: ['smouha', 'sidi-gaber', 'cleopatra'], approved: false,
    docs: { licence: 'pending', nationalId: 'pending', degree: 'pending', selfie: 'pending' },
    pricing: { 'im-injection': 150, 'cannula': 250, 'wound-dressing': 200, 'vitals': 100, 'postop': 400 },
    availability: { 0: ['09:00-14:00'], 1: ['09:00-20:00'], 2: ['09:00-20:00'], 3: ['14:00-22:00'], 4: ['09:00-20:00'], 5: ['10:00-16:00'], 6: ['00:00-08:00'] },
    payouts: [],
    adjustments: [],
    requests: []
  };
}

/* زيارتين تجريبيتين للممرضة المسجّلة — موسومتين demo عشان الشاشات تبقى ليها شكل، وواضح إنهم أمثلة */
function demoVisitsForMe() {
  const mk = (id, code, serviceId, at, total, commission, patientName) => ({
    id, code, serviceId, nurseId: 'me', mode: 'scheduled', at,
    addressId: 'a2', patient: { forSelf: false, name: patientName, age: 54, gender: 'f', notes: '', allergies: 'لا' },
    payment: 'wallet', promo: null, notes: '', prescription: null,
    price: { base: total, areaFee: 0, nightFee: 0, urgentFee: 0, nurseAdj: 0, discount: 0, tip: 0, subtotal: total, total, isNight: false, commission, dur: 60, promoValid: false },
    status: 'completed', createdAt: at, timeline: [{ k: 'created', at }, { k: 'accepted', at }, { k: 'completed', at }],
    chat: [], rating: { stars: 5, tags: [], comment: '' }, tip: 0,
    vitals: null, report: 'زيارة مكتملة — بيانات مثال.', dispute: null, demo: true
  });
  return [
    mk('BK-91001', '700101', 'postop', daysAgo(21), 400, 80, 'هالة سمير'),
    mk('BK-91002', '700102', 'cannula', daysAgo(48), 250, 50, 'أمينة فؤاد')
  ];
}

function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); }
function hoursFromNow(h) { const d = new Date(); d.setHours(d.getHours() + h); return d.toISOString(); }
function atHour(dayOffset, hour) { const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(hour, 0, 0, 0); return d.toISOString(); }

function seedBookings() {
  return [
    { id: 'BK-10241', code: '482913', serviceId: 'im-injection', nurseId: 'n2', mode: 'scheduled', at: hoursFromNow(3),
      addressId: 'a1', patient: { forSelf: true, name: 'محمد إبراهيم', age: 22, gender: 'm', notes: 'حقنة فيتامين ب١٢', allergies: 'لا' },
      payment: 'cash', promo: null, notes: '', prescription: { name: 'روشتة-حقن.pdf', size: 148000 },
      price: null,
      status: 'accepted', createdAt: daysAgo(1), timeline: [
        { k: 'created', at: daysAgo(1) }, { k: 'accepted', at: daysAgo(1) }],
      chat: [{ by: 'nurse', text: 'أهلًا، أنا سارة. هكون عندك في الميعاد إن شاء الله.', at: daysAgo(1) }],
      rating: null, tip: 0, vitals: null, report: null, dispute: null },
    { id: 'BK-10240', code: '735190', serviceId: 'wound-dressing', nurseId: 'n1', mode: 'now', at: hoursFromNow(-2),
      addressId: 'a1', patient: { forSelf: false, name: 'فاطمة إبراهيم', age: 68, gender: 'f', notes: 'جرح بعد عملية المرارة', allergies: 'بنسلين' },
      payment: 'wallet', promo: 'NURSE10', notes: 'الجرح في البطن',
      price: null,
      status: 'completed', createdAt: daysAgo(2), timeline: [
        { k: 'created', at: daysAgo(2) }, { k: 'accepted', at: daysAgo(2) }, { k: 'enroute', at: daysAgo(2) },
        { k: 'arrived', at: daysAgo(2) }, { k: 'inprogress', at: daysAgo(2) }, { k: 'completed', at: daysAgo(2) }],
      chat: [], rating: { stars: 5, tags: ['دقيق في الميعاد', 'نظافة عالية'], text: 'ممتازة، شكرًا.', at: daysAgo(2) },
      tip: 20, vitals: { bpSys: 125, bpDia: 80, pulse: 78, temp: 36.8, spo2: 97, glucose: 110, notes: 'الجرح بيتحسن' },
      report: 'تم تغيير الغيار وتنظيف الجرح، مفيش علامات التهاب. يفضل تغيير الغيار بعد ٤٨ ساعة.', dispute: null },
    { id: 'BK-10242', code: '204118', serviceId: 'wound-dressing', nurseId: 'n2', mode: 'scheduled', at: daysAgo(6),
      addressId: 'a1', patient: { forSelf: true, name: 'محمد إبراهيم', age: 22, gender: 'm', notes: '', allergies: 'لا' },
      payment: 'cash', promo: null, notes: '',
      price: null,
      status: 'completed', createdAt: daysAgo(7), timeline: [{ k: 'created', at: daysAgo(7) }, { k: 'completed', at: daysAgo(6) }],
      chat: [], rating: { stars: 5, tags: ['دقيق في الميعاد'], text: 'تمام، شكرًا.', at: daysAgo(6) },
      tip: 0, vitals: { bpSys: 118, bpDia: 76, pulse: 72, temp: 36.6, spo2: 98, glucose: 95, notes: 'كله طبيعي' },
      report: 'غيار جرح بسيط في اليد، مفيش التهاب، والقياسات كلها في المدى الطبيعي.', dispute: null },
    { id: 'BK-10239', code: '190274', serviceId: 'vitals', nurseId: 'n5', mode: 'scheduled', at: daysAgo(4),
      addressId: 'a2', patient: { forSelf: false, name: 'إبراهيم السيد', age: 71, gender: 'm', notes: 'متابعة ضغط', allergies: 'لا' },
      payment: 'cash', promo: null, notes: '', prescription: null,
      price: null,
      status: 'completed', createdAt: daysAgo(5), timeline: [{ k: 'created', at: daysAgo(5) }, { k: 'completed', at: daysAgo(4) }],
      chat: [], rating: null, tip: 0,
      vitals: { bpSys: 145, bpDia: 92, pulse: 84, temp: 36.6, spo2: 96, glucose: 132, notes: 'الضغط مرتفع شوية' },
      report: 'الضغط ١٤٥/٩٢ — يفضل متابعة مع الطبيب.', dispute: null },
    { id: 'BK-10238', code: '662081', serviceId: 'cannula', nurseId: null, mode: 'scheduled', at: atHour(1, 10),
      addressId: 'a1', patient: { forSelf: true, name: 'محمد إبراهيم', age: 22, gender: 'm', notes: '', allergies: 'لا' },
      payment: 'card', promo: null, notes: '', prescription: null,
      price: null,
      status: 'cancelled', createdAt: daysAgo(1), timeline: [{ k: 'created', at: daysAgo(1) }, { k: 'cancelled', at: daysAgo(1) }],
      chat: [], rating: null, tip: 0, vitals: null, report: null, dispute: null, cancelReason: 'غيّرت رأيي' },
    { id: 'BK-10237', code: '551702', serviceId: 'postop', nurseId: 'me', mode: 'scheduled', at: hoursFromNow(2),
      addressId: 'a2', patient: { forSelf: false, name: 'سلمى محمود', age: 45, gender: 'f', notes: 'بعد عملية استئصال المرارة — متابعة الغيار', allergies: 'لا' },
      payment: 'wallet', promo: null, notes: 'الشقة في الدور السابع والأسانسير شغال', prescription: { name: 'تقرير-الخروج.pdf', size: 220000 },
      price: null,
      status: 'accepted', createdAt: daysAgo(1), timeline: [{ k: 'created', at: daysAgo(1) }, { k: 'accepted', at: daysAgo(1) }],
      chat: [{ by: 'me', text: 'تمام يا فندم، هكون عندك في الميعاد.', at: daysAgo(1) }],
      rating: null, tip: 0, vitals: null, report: null, dispute: null },
    { id: 'BK-10236', code: '308415', serviceId: 'cannula', nurseId: null, mode: 'now', at: hoursFromNow(1),
      addressId: 'a1', patient: { forSelf: false, name: 'إبراهيم السيد', age: 71, gender: 'm', notes: 'محتاج كانيولا لمحلول وريدى', allergies: 'لا' },
      payment: 'cash', promo: null, notes: '', prescription: null,
      price: null,
      status: 'searching', createdAt: new Date().toISOString(), timeline: [{ k: 'created', at: new Date().toISOString() }],
      chat: [], rating: null, tip: 0, vitals: null, report: null, dispute: null }
  ];
}

function seed() {
  return {
    v: 1, role: 'patient', theme: 'light', areaId: 'smouha', onboarded: false, wallet: 250,
    walletLog: [{ id: 'wl-1', at: daysAgo(6), kind: 'topup', amount: 250, note: 'رصيد ترحيبي تجريبي' }],
    user: { name: 'محمد إبراهيم', phone: '0100 000 0000' },
    addresses: [
      { id: 'a1', label: 'البيت', gov: 'alex', area: 'smouha', street: 'شارع فوزي معاذ، عمارة ١٢، الدور ٣', landmark: 'جنب صيدلية العزبي', notes: 'الجرس مش شغال، كلمني' },
      { id: 'a2', label: 'بيت العيلة', gov: 'alex', area: 'sidi-gaber', street: 'شارع مصطفى كامل، برج النور، الدور ٧', landmark: 'قريب من محطة الترام', notes: '' }
    ],
    family: [
      { id: 'f1', name: 'فاطمة إبراهيم', relation: 'الوالدة', age: 68, gender: 'f', notes: 'عندها ضغط وسكر' },
      { id: 'f2', name: 'إبراهيم السيد', relation: 'الوالد', age: 71, gender: 'm', notes: 'بياخد دواء سيولة' }
    ],
    bookings: seedBookings(),
    favorites: ['n1'],
    notifications: [
      { id: uid('nt'), title: 'الممرض وافق على حجزك', body: 'سارة فاطمة وافقت على حجز الحقن — موعدك بعد ٣ ساعات.', at: daysAgo(1), read: false, kind: 'booking', link: '#/orders' },
      { id: uid('nt'), title: 'تقرير الزيارة جاهز', body: 'تقرير زيارة الغيار لـ فاطمة إبراهيم متاح الآن.', at: daysAgo(2), read: false, kind: 'report', link: '#/orders' },
      { id: uid('nt'), title: 'خصم على أول حجز', body: 'استخدم كود NURSE10 وخد ١٠٪ خصم.', at: daysAgo(3), read: true, kind: 'promo', link: '#/services' }
    ],
    nurse: seedNurse(),
    admin: {
      commission: 20,
      reviewer: 'مسؤول الجودة',
      promos: PROMOS.map(p => ({ ...p, active: true, uses: 0 })),
      services: SERVICES.map(s => ({ id: s.id, active: true, price: s.price })),
      areasActive: Object.fromEntries(ALL_AREAS.map(a => [a.id, true])),
      approvals: [
        { id: 'AP-301', name: 'أ. داليا محمود', exp: 4, specialties: ['im-injection', 'wound-dressing'], areas: ['smouha', 'sporting'], at: daysAgo(0), status: 'pending', docs: { licence: 'uploaded', nationalId: 'uploaded', degree: 'uploaded' }, note: 'ممرضة خبرة ٤ سنين — طالبة انضمام.' },
        { id: 'AP-302', name: 'أ. عمرو سعيد', exp: 6, specialties: ['cannula', 'iv-fluid'], areas: ['dokki'], at: daysAgo(1), status: 'pending', docs: { licence: 'uploaded', nationalId: 'missing', degree: 'uploaded' }, note: 'ممرض من الجيزة — بطاقة الرقم القومي ناقصة.' },
        { id: 'AP-303', name: 'أ. شيماء فؤاد', exp: 3, specialties: ['vitals', 'blood-sample'], areas: ['maadi'], at: daysAgo(2), status: 'pending', docs: { licence: 'uploaded', nationalId: 'uploaded', degree: 'uploaded' }, note: '' }
      ],
      disputes: [
      ],
      payouts: [
        { id: 'PO-2040', nurseId: 'n1', name: 'أ. مروة عبد الرحمن', amount: 2140, at: daysAgo(2), status: 'pending' },
        { id: 'PO-2039', nurseId: 'n3', name: 'أ. أحمد شعبان', amount: 3480, at: daysAgo(4), status: 'paid' }
      ],
      audit: [
        { at: daysAgo(0), who: 'النظام', what: 'نسخة العرض التجريبية اتعملت ببيانات توضيحية.' },
        { at: daysAgo(1), who: 'الإدارة', what: 'تم اعتماد طلب صرف PO-2039.' },
        { at: daysAgo(2), who: 'الإدارة', what: 'تم حل الشكوى DS-78 باسترجاع ٢٠ ج.م.' }
      ]
    },
    settings: { push: true, sms: true, whatsapp: false, email: false, marketing: false, twoFactor: true },
    auditSeq: 1
  };
}

/* تخزين آمن: لو المتصفح مانع localStorage (تصفح صارم) التطبيق يشتغل في الذاكرة بدل ما يقع */
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
export const storageOk = (() => { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; } })();

let stateReady = false;
export const state = (() => {
  try {
    const raw = LS.get(KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.v === 1) return s; }
  } catch (e) { /* بيانات تالفة: نبدأ من جديد */ }
  const s = seed();
  LS.set(KEY, JSON.stringify(s));
  return s;
})();

stateReady = true;
/* الأسعار بتتحسب بعد ما الستيت يبقى جاهز — عشان seed() ميقريش state وهو لسه بيتعرّف */
state.bookings.forEach(b => {
  if (!b.price || !b.price.total) {
    const addr = state.addresses.find(a => a.id === b.addressId);
    b.price = quote({ serviceId: b.serviceId, nurseId: b.nurseId, areaId: (addr && addr.area) || state.areaId, mode: b.mode, at: b.at, promo: b.promo });
  }
});
if (state.admin && !state.admin.reviewer) state.admin.reviewer = 'مسؤول الجودة';

/* دفعة D: بيانات مثال واضحة — عشان شاشات الأرباح والشكاوى تبقى ليها شكل من غير أرقام مالهاش أصل */
state.migr = state.migr || {};
if (!state.migr.demoRows) {
  state.migr.demoRows = true;
  demoVisitsForMe().forEach(b => { if (!state.bookings.some(x => x.id === b.id)) state.bookings.push(b); });
  state.admin.disputes = state.admin.disputes || [];
  if (!state.admin.disputes.some(d => d.id === 'DS-901')) {
    state.admin.disputes.push(
      { id: 'DS-901', bookingId: 'BK-91001', reason: 'الممرض اتأخر', text: 'الميعاد كان ٦ والنصف ووصل ٧ وربع.', at: daysAgo(20), status: 'resolved', amount: 400, resolution: 'اتفقنا على تعويض بسيط واتسجل في المحفظة.', reviewedBy: 'مسؤول الجودة', reviewedAt: daysAgo(19), demo: true },
      { id: 'DS-902', bookingId: 'BK-91002', reason: 'المبلغ مختلف', text: 'الفاتورة زادت عن اللي اتفقنا عليه.', at: daysAgo(6), status: 'open', amount: 250, demo: true }
    );
  }
  save();
}
if (typeof state.wallet !== 'number') state.wallet = 250;
if (!Array.isArray(state.walletLog)) state.walletLog = [{ id: 'wl-seed', at: new Date().toISOString(), kind: 'topup', amount: state.wallet, note: 'رصيد ترحيبي تجريبي', bookingId: '' }];

/* دفعة ٣٦: الأرباح بقت محسوبة من السجلات — نشيل الرصيد المحفوظ القديم وطلب الصرف اللي مش مبني على زيارات */
if (state.nurse) {
  if (state.nurse.earnings) delete state.nurse.earnings;
  if (Array.isArray(state.nurse.payouts)) state.nurse.payouts = state.nurse.payouts.filter(p => p.id !== 'PO-2041');
  if (!Array.isArray(state.nurse.adjustments)) state.nurse.adjustments = [];
}
if (state.admin && Array.isArray(state.admin.payouts)) state.admin.payouts = state.admin.payouts.filter(p => p.id !== 'PO-2041');
/* شكاوى النسخة القديمة المزروعة (مالهاش أصل) بتتشال وقت الترقية زي طلب الصرف الوهمي */
if (state.admin && Array.isArray(state.admin.disputes)) state.admin.disputes = state.admin.disputes.filter(d => d.id !== 'DS-77' && d.id !== 'DS-78');

/* دفعة ٢٠: حجز مدفوع من رصيد Nurse — عشان سياسة الإلغاء (٢٥٪) تبقى قابلة للتجربة بكليكين */
state.migr = state.migr || {};
if (!state.migr.paidDemo) {
  state.migr.paidDemo = true;
  if (!state.bookings.some(b => b.payment === 'vcash')) {
    const paidDemo = {
      id: 'BK-10243', code: '417256', serviceId: 'wound-dressing', nurseId: 'n1', mode: 'now',
      at: hoursFromNow(-1), addressId: 'a1',
      patient: { forSelf: false, name: 'فاطمة إبراهيم', age: 68, gender: 'f', notes: 'غيار جرح بعد العملية', allergies: 'بنسلين' },
      payment: 'vcash', promo: null, notes: 'دفعت من رصيد Nurse', prescription: null,
      price: null, status: 'enroute', createdAt: daysAgo(1),
      timeline: [{ k: 'created', at: daysAgo(1) }, { k: 'accepted', at: daysAgo(1) }, { k: 'enroute', at: hoursFromNow(-1) }],
      chat: [{ by: 'nurse', text: 'أنا في الطريق، هكون عندك بعد ٢٠ دقيقة.', at: hoursFromNow(-1) }],
      rating: null, tip: 0, vitals: null, report: null, dispute: null
    };
    paidDemo.price = quote({ serviceId: paidDemo.serviceId, nurseId: paidDemo.nurseId, areaId: 'smouha', mode: paidDemo.mode, at: paidDemo.at, promo: null });
    state.bookings.unshift(paidDemo);
    state.wallet = Math.max(0, Math.round((state.wallet || 0) - paidDemo.price.total));
    state.walletLog.unshift({ id: uid('wl'), at: daysAgo(1), kind: 'charge', amount: -paidDemo.price.total, note: 'دفع حجز ' + paidDemo.id + ' من الرصيد', bookingId: paidDemo.id });
  }
  save();
}

const SKEY = 'nurse.session';
let memSession = null; /* لو التخزين ممنوع، الجلسة تعيش في الذاكرة لحد ما الصفحة تتقفل */
export function session() {
  if (memSession) return memSession;
  try { return JSON.parse(LS.get(SKEY) || 'null'); } catch (e) { return null; }
}
export function setSession(role, email) { memSession = { role, email, at: new Date().toISOString() }; LS.set(SKEY, JSON.stringify(memSession)); }
export function clearSession() { memSession = null; LS.del(SKEY); }

export function save() { LS.set(KEY, JSON.stringify(state)); }
export function reset() { LS.del(KEY); LS.del(SKEY); location.hash = '#/'; location.reload(); }

export function log(what, who = 'الإدارة') {
  state.admin.audit.unshift({ at: nowISO(), who, what });
  state.admin.audit = state.admin.audit.slice(0, 60);
  save();
}

/* إعدادات كل دور لوحده: إعداد المستقبِل هو اللي يحكم على اللي بيوصله، مش إعداد اللي بعت */
const DEFAULT_SETTINGS = { push: true, sms: true, whatsapp: false, email: false, marketing: false, twoFactor: true };
export function settingsFor(role = 'patient') {
  if (role === 'patient') {
    if (!state.settings) state.settings = { ...DEFAULT_SETTINGS };
    return state.settings;
  }
  state.settingsByRole = state.settingsByRole || {};
  if (!state.settingsByRole[role]) { state.settingsByRole[role] = { ...DEFAULT_SETTINGS }; save(); }
  return state.settingsByRole[role];
}

/* كل إشعار ليه قناة ومستقبِل؛ لو المستقبِل قافل القناة الإشعار بيتسجل بعلامة «متوقف» بدل ما يختفي */
const NOTIF_CHANNEL = { booking: 'push', track: 'push', refund: 'email', dispute: 'email', payout: 'email', payoutReview: 'email', approval: 'email', promo: 'marketing' };
/* إشعارات بتطلب فعل من المستقبِل: ما ينفعش تتقفل من الإعدادات — تتسجل وتوصل دايمًا */
export const ALWAYS_DELIVER = new Set(['payoutReview']);
export function notify(title, body, kind = 'info', link = '', toRole = 'patient') {
  const channel = NOTIF_CHANNEL[kind] || null;
  const st = settingsFor(toRole);
  const muted = !!(channel && !ALWAYS_DELIVER.has(kind) && st[channel] === false);
  state.notifications.unshift({ id: uid('nt'), title, body, at: nowISO(), read: false, kind, link, channel, muted, to: toRole });
  save();
}
export function unreadCount() { return state.notifications.filter(n => !n.read).length; }

/* ---- تذكير قبل الزيارة ----
   بيتبعت مرة واحدة لكل حجز قبل ميعاده بـ ٩٠ دقيقة، والأرقام كلها من ميعاد الحجز نفسه. */
export const REMINDER_MIN = 90;
const arNum = (n) => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const pl = (n, [one, two, few, many]) => n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10) ? few : many;
function leftText(ms) {
  const m = Math.round(ms / 60000);
  const mins = (n) => pl(n, ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة']);
  if (m < 60) return 'بعد ' + arNum(m) + ' ' + mins(m);
  const h = Math.floor(m / 60), r = m % 60;
  return 'بعد ' + arNum(h) + ' ' + pl(h, ['ساعة', 'ساعتين', 'ساعات', 'ساعة']) + (r ? ' و' + arNum(r) + ' ' + mins(r) : '');
}
/* ---- موعد فات ----
   الحجز اللي عدّى ميعاده بأكتر من ٢٠ دقيقة ولسه محصلش، بيتعلّم مرة واحدة ويتعرض للمريض. */
export const MISSED_MIN = 20;
export function isMissed(b, now = Date.now()) {
  if (!b || !b.at) return false;
  if (!['searching', 'accepted'].includes(b.status)) return false;
  return new Date(b.at).getTime() < now - MISSED_MIN * 60000;
}
/* تقييم الزيارة: تنبيه مرة واحدة للحجز اللي خلص من أكتر من ساعتين ولسه من غير تقييم */
export function dueRating(now = Date.now()) {
  return state.bookings.filter(b => b.status === 'completed' && !b.rating && !b.ratingAsked &&
    new Date(b.at).getTime() < now - 2 * 3600 * 1000);
}
export function runRatingPrompts(now = Date.now()) {
  const due = dueRating(now);
  due.forEach(b => {
    b.ratingAsked = nowISO();
    const n = b.nurseId ? nurseOf(b.nurseId) : null;
    notify('تقييمك مطلوب', serviceOf(b.serviceId).ar + ' خلصت' + (n ? ' مع ' + n.short : '') + '. رأيك بيساعد مرضى تانيين.', 'rating', '#/rate/' + b.id);
  });
  if (due.length) save();
  return due.length;
}

export function runMissed(now = Date.now()) {
  const due = state.bookings.filter(b => isMissed(b, now) && !b.missedAt);
  due.forEach(b => {
    b.missedAt = nowISO();
    const t = new Date(b.at);
    const hh = String(t.getHours() % 12 || 12) + ':' + String(t.getMinutes()).padStart(2, '0');
    const suffix = t.getHours() < 12 ? 'ص' : 'م';
    /* بنبلّغ بس عن اللي فات قريب، عشان الحجوزات القديمة متعملش ضجة */
    if (now - t.getTime() < 6 * 3600 * 1000) {
      const unassigned = b.status === 'searching' || !b.nurseId;
      notify(unassigned ? 'محدش قبل الحجز في الميعاد' : 'الموعد فات',
        serviceOf(b.serviceId).ar + ' كان متحدد ' + arNum(hh) + ' ' + suffix + '. ' + (unassigned ? 'تقدر تحجز تاني بضغطة.' : 'تقدر تأجله بضغطة من حجوزاتك.'),
        'missed', '#/orders');
    }
  });
  if (due.length) save();
  return due.length;
}

export function dueReminders(now = Date.now()) {
  return state.bookings.filter(b => {
    if (!b.at || b.reminderAt) return false;
    if (b.status === 'completed' || b.status === 'cancelled') return false;
    const left = new Date(b.at).getTime() - now;
    return left > 0 && left <= REMINDER_MIN * 60000;
  });
}
export function runReminders(now = Date.now()) {
  const due = dueReminders(now);
  due.forEach(b => {
    const left = new Date(b.at).getTime() - now;
    const t = new Date(b.at);
    const hh = String(t.getHours() % 12 || 12) + ':' + String(t.getMinutes()).padStart(2, '0');
    const suffix = t.getHours() < 12 ? 'ص' : 'م';
    b.reminderAt = nowISO();
    notify(
      'زيارتك ' + leftText(left),
      serviceOf(b.serviceId).ar + ' · الساعة ' + arNum(hh) + ' ' + suffix + '. كود الزيارة ' + arNum(b.code) + '.',
      'reminder', '#/track/' + b.id
    );
  });
  if (due.length) save();
  return due.length;
}

export function newBooking(draft) {
  const seq = 10242 + state.bookings.length;
  const b = {
    id: 'BK-' + seq, code: code6(), serviceId: draft.serviceId, nurseId: draft.nurseId || null,
    mode: draft.mode, at: draft.at, addressId: draft.addressId,
    patient: draft.patient, payment: draft.payment, promo: draft.promo || null, notes: draft.notes || '',
    prescription: draft.prescription || null,
    price: draft.price || quote({
      serviceId: draft.serviceId, nurseId: draft.nurseId || null,
      areaId: ((state.addresses.find(a => a.id === draft.addressId) || {}).area) || state.areaId,
      mode: draft.mode, at: draft.at, promo: draft.promo || null
    }),
    status: draft.nurseId ? 'accepted' : 'searching', createdAt: nowISO(),
    timeline: [{ k: 'created', at: nowISO() }], chat: [], rating: null, tip: 0, vitals: null, report: null, dispute: null
  };
  if (draft.nurseId) b.timeline.push({ k: 'accepted', at: nowISO() });
  if (b.promo) { const p = state.admin.promos.find(x => x.code === b.promo); if (p) p.uses = (p.uses || 0) + 1; }
  state.bookings.unshift(b);
  notify('تم إنشاء الحجز', `حجز ${serviceOf(b.serviceId).ar} — كود الزيارة ${arDigits(b.code)}.`, 'booking', '#/track/' + b.id);
  save();
  return b;
}
function areaOfId(draft) {
  const addr = state.addresses.find(a => a.id === draft.addressId);
  return addr ? addr.area : state.areaId;
}

export function bookingById(id) { return state.bookings.find(b => b.id === id); }

const FLOW = ['searching', 'accepted', 'enroute', 'arrived', 'inprogress', 'completed'];
export function advance(id) {
  const b = bookingById(id); if (!b) return;
  const i = FLOW.indexOf(b.status);
  if (i < 0 || i >= FLOW.length - 1) return;
  b.status = FLOW[i + 1];
  b.timeline.push({ k: b.status, at: nowISO() });
  if (b.status === 'accepted' && !b.nurseId) b.nurseId = 'n1';
  const msgs = {
    accepted: ['الممرض وافق على الحجز', 'الممرض وافق على حجزك وهيبدأ يتحرك في الميعاد.'],
    enroute: ['الممرض في الطريق', 'الممرض اتحرك ناحية العنوان — تقدر تتابع الوصول.'],
    arrived: ['الممرض وصل', 'الممرض وصل الباب. قول له كود الزيارة للتأكيد.'],
    inprogress: ['الزيارة بدأت', 'الزيارة بدأت — الممرض بيعمل الخدمة.'],
    completed: ['الزيارة خلصت', 'الزيارة خلصت. التقرير جاهز وتقدر تقيّم الممرض.']
  };
  const m = msgs[b.status]; if (m) notify(m[0], m[1], 'booking', '#/track/' + b.id);
  if (b.status === 'completed') {
    b.report = b.report || 'تمت الزيارة بنجاح. العلامات الحيوية في المدى الطبيعي، وتم تسجيل الملاحظات في التقرير.';
  }
  save();
}

/* تأجيل الموعد: بيحسب السعر تاني (الزيارة الليلية بتغيّر الإجمالي) ويسجّل الحدث */
export function rescheduleBooking(id, at, label) {
  const b = bookingById(id);
  if (!b) return null;
  const addr = state.addresses.find(a => a.id === b.addressId);
  const q = quote({ serviceId: b.serviceId, nurseId: b.nurseId, areaId: addr ? addr.area : state.areaId, mode: b.mode, at, promo: b.promo });
  b.at = at;
  b.price = q;
  b.timeline.push({ k: 'rescheduled', at: nowISO() });
  notify('تم تأجيل الموعد', `الحجز ${b.id} بقى ${label || ''}`.trim() + '. الممرض هيتواصل معاك لو في تعارض.', 'booking', '#/track/' + b.id);
  log(`تأجيل الحجز ${b.id} إلى ${label || at}`, 'المريض');
  save();
  return q;
}

/* سياسة الإلغاء: قبل ما الممرض يتحرك استرجاع كامل، بعده ٢٥٪ خصم. الكاش مبيتأثرش. */
export function cancelFeeInfo(b) {
  const paid = b && b.payment === 'vcash' ? Math.round((b.price && b.price.total) || 0) : 0;
  /* الرسم بيتحسب بس لو ممرض قبل الحجز فعلًا — مش لمجرد إن الميعاد عدّى */
  const moved = !!b && ((b.timeline || []).some(x => x.k === 'accepted' || x.k === 'enroute')
    || ['accepted', 'enroute', 'arrived', 'inprogress'].includes(b.status));
  const fee = paid && moved ? Math.round(paid * CANCEL_FEE_PCT / 100) : 0;
  return { paid, moved, fee, refund: paid - fee };
}

export function cancelBooking(id, reason) {
  const b = bookingById(id); if (!b) return null;
  const info = cancelFeeInfo(b);
  b.status = 'cancelled'; b.cancelReason = reason; b.timeline.push({ k: 'cancelled', at: nowISO() });
  if (info.paid) {
    if (info.fee) { b.timeline.push({ k: 'fee', at: nowISO(), amount: info.fee }); log(`خصم إلغاء ${arDigits(CANCEL_FEE_PCT)}٪ على الحجز ${b.id}: ${arDigits(info.fee)} ج.م`, 'النظام'); }
    if (info.refund) { addWallet(info.refund, 'استرجاع حجز ' + b.id, b.id); b.timeline.push({ k: 'refund', at: nowISO(), amount: info.refund }); log(`استرجاع ${arDigits(info.refund)} ج.م للحجز ${b.id}`, 'النظام'); }
  }
  notify('تم إلغاء الحجز', `الحجز ${b.id} اتلغى. السبب: ${reason}.` + (info.paid ? (info.fee ? ` اتخصم ${arDigits(info.fee)} ج.م واترجّع ${arDigits(info.refund)} ج.م للرصيد.` : ` اترجّع ${arDigits(info.refund)} ج.م للرصيد.`) : ''), 'booking', '#/orders');
  save();
  return info;
}

export function rateBooking(id, { stars, tags, text, tip }) {
  const b = bookingById(id); if (!b) return;
  b.rating = { stars, tags, text, at: nowISO() };
  b.tip = tip || 0;
  b.price = { ...b.price, tip: tip || 0, total: b.price.total + (tip || 0) };
  save();
}

export function addAddress(a) {
  const id = uid('a');
  state.addresses.push({ id, ...a });
  save(); return id;
}
export function removeAddress(id) { state.addresses = state.addresses.filter(a => a.id !== id); save(); }
export function addFamily(f) { state.family.push({ id: uid('f'), ...f }); save(); }
export function removeFamily(id) { state.family = state.family.filter(f => f.id !== id); save(); }
export function toggleFav(nurseId) {
  const i = state.favorites.indexOf(nurseId);
  if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(nurseId);
  save(); return state.favorites.includes(nurseId);
}
/* تعليم الكل كمقروء — للدور الحالي بس، مش لكل الحسابات */
export function markAllRead(role = 'patient') {
  state.notifications.forEach(n => { if ((n.to || 'patient') === role) n.read = true; });
  save();
}
export function markReadOne(id) { const n = state.notifications.find(x => x.id === id); if (n) { n.read = true; save(); } }

/* رسالة للدعم: بتتسجل في الإشعارات وسجل العمليات (نسخة تجريبية بدون سيرفر) */
export function supportMessage(text) {
  const id = uid('sp');
  state.support = state.support || [];
  state.support.unshift({ id, text, at: nowISO(), status: 'received' });
  notify('وصلت رسالتك للدعم', 'هيرد عليك فريق الدعم على ' + state.user.phone + ' خلال ساعة عمل.', 'support', '');
  log('رسالة دعم جديدة من ' + state.user.name, 'الدعم');
  save();
  return id;
}

/* ---- nurse side ---- */
export function nurseAccept(id) { const b = bookingById(id); if (b) { b.nurseId = 'me'; save(); } advance(id); log(`الممرض وافق على الحجز ${id}`, 'الممرض'); }
export function nurseDecline(id) {
  const b = bookingById(id); if (!b) return;
  b.status = 'searching'; b.nurseId = null; b.timeline.push({ k: 'declined', at: nowISO() });
  notify('الممرض اعتذر', 'بنحاول نلاقي ممرض تاني لحجزك.', 'booking', '#/track/' + id);
  save();
}
export function completeVisit(id, vitals, report) {
  const b = bookingById(id); if (!b) return;
  b.vitals = vitals; b.report = report;
  while (b.status !== 'completed') advance(id);
  save();
}
export function approvedNurseExists(name) {
  return state.admin.approvals.some(a => a.status === 'approved' && a.name === name);
}

/* أرباح الممرض: كلها محسوبة من الزيارات المكتملة وطلبات الصرف — مفيش رصيد محفوظ */
export function nurseNet(b) {
  const t = (b.price && b.price.total) || 0;
  const cm = (b.price && b.price.commission != null) ? b.price.commission
    : Math.round(t * (state.admin.commission || 20) / 100);
  return t - cm;
}
export function nurseCompleted() {
  return state.bookings.filter(b => b.nurseId === 'me' && b.status === 'completed');
}
export function nurseEarnedTotal() {
  return nurseCompleted().reduce((t, b) => t + nurseNet(b), 0);
}
export function nursePayoutTotal(statuses) {
  return (state.nurse.payouts || []).filter(p => statuses.includes(p.status)).reduce((t, p) => t + p.amount, 0);
}
export function nurseAdjustmentsTotal() {
  return (state.nurse.adjustments || []).reduce((t, a) => t + a.amount, 0);
}
/* الرصيد ممكن يبقى سالب: استرجاع زيارة بعد ما الممرضة استلمت صافيها */
export function nurseBalance() {
  return nurseEarnedTotal() + nurseAdjustmentsTotal() - nursePayoutTotal(['pending', 'paid']);
}
/* التقييم: للممرضة المسجّلة بيتحسب من تقييمات زياراتها الحقيقية — «—» لحد أول تقييم */
export function nurseRating(n) {
  if (!n || n.id !== 'me') return (n && n.rating) || null;
  const rated = nurseCompleted().filter(b => b.rating && b.rating.stars);
  if (!rated.length) return null;
  return Math.round(rated.reduce((t, b) => t + b.rating.stars, 0) / rated.length * 10) / 10;
}
export function nurseReviews(n) {
  if (!n || n.id !== 'me') return (n && n.reviews) || 0;
  return nurseCompleted().filter(b => b.rating && b.rating.stars).length;
}
/* عدد الزيارات: للممرضة المسجّلة بيتحسب من حجوزاتها المكتملة، مش رقم محفوظ */
export function nurseVisitCount(n) {
  if (n && n.id === 'me') return nurseCompleted().length;
  return (n && n.visits) || 0;
}
/* الفلوس اللي اتصرف منها فعلًا (الزيارات + الحركات − اللي اتحوّل) — أساس الموافقة على الصرف */
export function nurseCovered() {
  return nurseEarnedTotal() + nurseAdjustmentsTotal() - nursePayoutTotal(['paid']);
}

/* الموافقة على صرف: بتحسب المتاح وقت الموافقة، مش وقت الطلب */
export function approvePayout(id, by = 'الإدارة') {
  const p = (state.admin.payouts || []).find(x => x.id === id);
  if (!p || p.status !== 'pending') return { ok: false, why: 'state' };
  const own = (state.nurse.payouts || []).find(x => x.id === id);
  if (p.nurseId === 'me') {
    const covered = Math.max(0, nurseCovered());
    const pay = Math.min(p.amount, covered);
    if (pay <= 0) {
      p.status = 'rejected'; p.amount = 0; p.note = 'الرصيد مش كافي — في استرجاع اتخصم بعد الطلب';
      if (own) { own.status = 'rejected'; own.amount = 0; own.note = p.note; }
      notify('طلب الصرف ما اتحولش', 'الرصيد مش كافي بعد استرجاع زيارة — الطلب اتلغى ومفيش مبلغ اتحول.', 'payout', '#/nurse/earnings', 'nurse');
      log(`طلب صرف ${p.id} اتلغى: الرصيد مش كافي بعد استرجاع`, by);
      save();
      return { ok: false, why: 'insufficient' };
    }
    if (pay < p.amount) {
      p.note = `اتخفض من ${arDigits(p.amount)} لـ${arDigits(pay)} ج.م بسبب استرجاع`;
      p.amount = pay;
      if (own) { own.amount = pay; own.note = p.note; }
    }
  }
  p.status = 'paid';
  if (own) own.status = 'paid';
  log(`تم تحويل مبلغ ${p.amount} ج.م إلى ${p.name}`, by);
  save();
  return { ok: true, amount: p.amount };
}

export function nurseWeekNet() {
  const since = Date.now() - 7 * 86400000;
  return nurseCompleted().filter(b => new Date(b.at).getTime() >= since).reduce((t, b) => t + nurseNet(b), 0);
}

/* استرجاع زيارة: بيحصل مرة واحدة بس — مربوط بالزيارة نفسها، مش بالزرار */
/* الفلوس اللي المنصة بتحوزها فعلًا: الرصيد والبطاقة. الكاش بيتدفع للممرضة إيد بإيد. */
export function platformHoldsPayment(b) {
  return b.payment === 'wallet' || b.payment === 'vcash' || b.payment === 'card';
}

export function refundBooking(bookingId, note = '') {
  const b = bookingById(bookingId);
  if (!b) return { ok: false, why: 'notfound' };
  if (b.refundedAt) return { ok: false, why: 'already' };
  const amount = (b.price && b.price.total) || 0;
  if (amount <= 0) return { ok: false, why: 'noamount' };
  const held = platformHoldsPayment(b);
  b.refundedAt = nowISO();
  b.refundAmount = amount;
  b.refundToWallet = held; /* للكاش: المنصة بترجّع صفر لأنها ما حَصّلتش */
  /* الممرضة ما بتاخدش فلوس زيارة اترجعت — الخصم بصافي الزيارة وقت الاسترجاع */
  if (b.nurseId === 'me') {
    const net = nurseNet(b);
    state.nurse.adjustments = state.nurse.adjustments || [];
    state.nurse.adjustments.unshift({ id: uid('adj'), at: nowISO(), bookingId: b.id, amount: -net, reason: 'استرجاع زيارة ' + b.id });
    notify('خصم بسبب استرجاع زيارة', `اتخصم ${arDigits(net)} ج.م من رصيدك على زيارة ${b.id} لأن المبلغ اترجّع للمريض.`, 'refund', '#/nurse/earnings', 'nurse');
  }
  if (held) {
    addWallet(amount, 'استرجاع زيارة ' + b.id + (note ? ' — ' + note : ''), b.id);
    notify('تم استرجاع مبلغ الزيارة', `اترجّع ${arDigits(amount)} ج.م لرصيدك على زيارة ${b.id}.`, 'refund', '#/account');
  } else {
    /* كاش: المنصة ما حَصّلتش المبلغ، فمفيش استرجاع من الرصيد — المريض والممرضة بيتسوّوا بينهم */
    notify('الزيارة اتلغت — مفيش استرجاع من المنصة', `زيارة ${b.id} كانت كاش، والمبلغ اتدفع للممرضة مباشرة. المنصة مش بتحوز الفلوس فمفيش مبلغ بيرجع للرصيد — المبلغ بيتسوّى بينك وبين الممرضة.`, 'refund', '#/orders');
  }
  save();
  return { ok: true, amount, toWallet: held };
}

/* فتح شكوى: على زيارة ليها سجل (مكتملة أو ملغية) بس، وشكوى واحدة مفتوحة لكل زيارة */
export function fileDispute(bookingId, reason, text) {
  const b = bookingById(bookingId);
  if (!b) return { ok: false, why: 'notfound' };
  if (b.status !== 'completed' && b.status !== 'cancelled') return { ok: false, why: 'status' };
  state.admin.disputes = state.admin.disputes || [];
  /* شكوى واحدة لكل زيارة — أي شكوى موجودة (مفتوحة أو محلولة) بتمنع التانية */
  if (state.admin.disputes.some(d => d.bookingId === bookingId)) return { ok: false, why: 'exists' };
  const d = {
    id: 'DS-' + (101 + state.admin.disputes.length), bookingId, reason, text: text || '',
    at: nowISO(), status: 'open', amount: (b.price && b.price.total) || 0
  };
  state.admin.disputes.unshift(d);
  b.dispute = { id: d.id, status: 'open', resolution: '' };
  notify('وصلت شكوتك', `سجلنا شكوى على زيارة ${b.id} — هيتراجع من فريق الجودة وهنبعتلك النتيجة.`, 'dispute', '#/orders');
  /* الممرضة لازم تعرف إن فيه شكوى على زيارة بتاعتها — من غير ما تقرر */
  if (b.nurseId === 'me') notify('شكوى على زيارة', `المريض عمل شكوى على زيارة ${b.id}. فريق الجودة بيراجعها — مش مطلوب منك قرار.`, 'dispute', '#/nurse/visit/' + b.id, 'nurse');
  log(`شكوى جديدة ${d.id} على زيارة ${b.id}`, 'المريض');
  save();
  return { ok: true, id: d.id };
}

/* حل الشكوى: القرار عند الأدمن بس، والاسترجاع كامل ومرة واحدة */
export function resolveDispute(disputeId, decision, by = 'مسؤول الجودة') {
  const d = (state.admin.disputes || []).find(x => x.id === disputeId);
  if (!d) return { ok: false, why: 'notfound' };
  if (d.status !== 'open') return { ok: false, why: 'closed' };
  let refund = null;
  if (decision === 'refund') {
    refund = refundBooking(d.bookingId, 'شكوى ' + d.id);
    if (!refund.ok) {
      if (refund.why === 'already') { d.status = 'resolved'; d.resolution = 'المبلغ كان اترجّع قبل كده — مفيش استرجاع تاني.'; d.reviewedBy = by; d.reviewedAt = nowISO(); save(); return { ok: false, why: 'already' }; }
      return { ok: false, why: refund.why };
    }
    d.status = 'resolved';
    d.resolution = refund.toWallet
      ? `استرجاع كامل ${arDigits(refund.amount)} ج.م لرصيد المريض.`
      : `الحجز كان كاش — المبلغ اتدفع للممرضة مباشرة، فمفيش مبلغ اترجّع من المنصة. صافي الزيارة اتخصم من أرباح الممرضة.`;
  } else {
    d.status = 'resolved';
    d.resolution = 'الشكوى اترفضت بعد المراجعة.';
    notify('نتيجة الشكوى', `شكوى الزيارة ${d.bookingId}: ${d.resolution}`, 'dispute', '#/orders');
  }
  d.reviewedBy = by;
  d.reviewedAt = nowISO();
  const bk = bookingById(d.bookingId);
  if (bk) { bk.dispute = { id: d.id, status: d.status, resolution: d.resolution }; }
  save();
  return { ok: true, refund };
}

export function requestPayout() {
  const n = state.nurse;
  const bal = nurseBalance();
  if (bal < 100) return false;
  const po = { id: 'PO-' + (2042 + n.payouts.length), at: nowISO(), amount: bal, status: 'pending' };
  n.payouts.unshift(po);
  state.admin.payouts.unshift({ ...po, nurseId: 'me', name: n.name });
  notify('طلب صرف اتحفظ', `طلب صرف بقيمة ${arDigits(po.amount)} ج.م تحت المراجعة.`, 'payout', '#/nurse/earnings', 'nurse');
  /* إشعار الأدمن: فلوس مستنية قرار — ده إشعار بفعل، ما بيتقفلش من الإعدادات */
  notify('طلب صرف مستني مراجعتك', `طلب صرف ${po.id} بقيمة ${arDigits(po.amount)} ج.م من ${n.name} مستني تأكيد التحويل.`, 'payoutReview', '#/admin/payouts', 'admin');
  log(`طلب صرف جديد ${po.id} من ${n.name}`, 'الممرض');
  save(); return true;
}
