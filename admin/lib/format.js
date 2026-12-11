export function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function money(value) {
  const number = Number(value || 0);
  return `${Math.round(number * 100) / 100} ج`;
}

export const PROVIDER_TYPES = {
  shop: 'محل',
  restaurant: 'مطعم',
  craftsman: 'حرفي',
  teacher: 'مدرس',
  driver: 'سواق',
};

export const PROVIDER_STATUS = {
  pending: 'قيد المراجعة',
  approved: 'مقبول',
  suspended: 'موقوف',
};

export const ORDER_STATUS = {
  placed: 'تم الطلب',
  accepted: 'اتقبل',
  preparing: 'بيتجهز',
  on_the_way: 'في الطريق',
  delivered: 'وصل',
  cancelled: 'اتلغى',
};

export const RIDE_STATUS = {
  requested: 'مطلوب',
  accepted: 'اتقبل',
  arriving: 'واصل',
  started: 'بدأ',
  completed: 'خلص',
  cancelled: 'اتلغى',
};

export const REQUEST_STATUS = {
  sent: 'اتبعت',
  accepted: 'اتقبل',
  in_progress: 'شغال',
  done: 'خلص',
  cancelled: 'اتلغى',
};

export function statusTone(status) {
  if (['approved', 'delivered', 'completed', 'done'].includes(status)) return 'ok';
  if (['pending', 'preparing', 'on_the_way', 'arriving', 'in_progress'].includes(status)) return 'warn';
  if (['suspended', 'cancelled'].includes(status)) return 'danger';
  return 'accent';
}
