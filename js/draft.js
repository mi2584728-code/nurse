/* مسودة الحجز — الحالة اللي بتتبني على خطوات الحجز.
   في ملف لوحده عشان الهاندلرز في app.js يقدروا يستخدموها من غير ما يحمّلوا شاشات الحجز. */
import { state } from './store.js';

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

export function slotDate(d) {
  const base = new Date();
  base.setDate(base.getDate() + (d.day || 0));
  const [h, m] = (d.slot || '10:00').split(':').map(Number);
  base.setHours(h, m, 0, 0);
  return base.toISOString();
}
