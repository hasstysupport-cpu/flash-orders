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
  driver: 'طيار',
};

export const PROVIDER_STATUS = {
  pending: 'قيد المراجعة',
  approved: 'مقبول',
  suspended: 'موقوف',
};

export const ORDER_STATUS = {
  placed: 'تم الطلب',
  accepted: 'المحل وافق',
  preparing: 'بيتجهز',
  on_the_way: 'في الطريق',
  delivered: 'وصل',
  cancelled: 'اتلغى',
};

export const RIDE_STATUS = {
  requested: 'مطلوب',
  accepted: 'المحل وافق',
  arriving: 'واصل',
  started: 'بدأ',
  completed: 'خلص',
  cancelled: 'اتلغى',
};

export const REQUEST_STATUS = {
  sent: 'اتبعت',
  accepted: 'المحل وافق',
  in_progress: 'شغال',
  done: 'خلص',
  cancelled: 'اتلغى',
};

export function statusTone(status) {
  if (['approved', 'delivered', 'completed', 'done', 'closed'].includes(status)) return 'ok';
  if (['pending', 'preparing', 'on_the_way', 'arriving', 'in_progress', 'fixing', 'open', 'answered'].includes(status)) return 'warn';
  if (['suspended', 'cancelled'].includes(status)) return 'danger';
  return 'accent';
}

// Complaints are their own queue: open is a problem nobody has touched yet,
// fixing means someone is on it, closed means it was fixed.
export const COMPLAINT_STATUS = {
  open: 'مفتوحة',
  fixing: 'جاري الإصلاح',
  closed: 'اتقفلت',
};

export const TICKET_STATUS = {
  open: 'مفتوحة',
  answered: 'اترد عليها',
  closed: 'مقفولة',
};

export const ROLE_LABELS = {
  customer: 'عميل',
  seller: 'تاجر',
  courier: 'طيار',
  admin: 'أدمن',
};

// The complaint carries the route the person was on. The panel shows it in
// words, because a route is not something anyone should have to decode.
export const SCREEN_LABELS = {
  '/': 'الرئيسية',
  '/orders': 'طلباتي',
  '/account': 'حسابي',
  '/cart': 'السلة',
  '/offers': 'العروض',
  '/notifications': 'الإشعارات',
  '/support': 'الدعم',
  '/courier': 'لوحة الطيار',
  '/seller': 'لوحة المحل',
  '/profile-edit': 'تعديل البيانات',
  '/account/delete': 'حذف الحساب',
  '/complaints': 'الإبلاغ عن مشكلة',
};

export function screenLabel(route) {
  if (!route) return '—';
  if (SCREEN_LABELS[route]) return SCREEN_LABELS[route];
  if (route.startsWith('/order')) return 'صفحة الطلب';
  if (route.startsWith('/vendor') || route.startsWith('/store')) return 'صفحة المحل';
  if (route.startsWith('/review')) return 'التقييم';
  return route;
}

// The audit log stores a short machine code per action. The page shows the
// Arabic; a code nobody has named yet is shown as it is, because a log that
// hides a line it does not recognise is worse than an ugly one.
export const AUDIT_ACTION = {
  provider_location_set: 'ظبط مكان محل',
  password_reset_issued: 'أصدر كود استرجاع باسورد',
  password_reset_used: 'اتستخدم كود استرجاع',
  promo_code_saved: 'حفظ كود خصم',
  promo_code_toggled: 'قفل/فتح كود خصم',
  promo_code_deleted: 'مسح كود خصم',
};

export function auditActionLabel(action) {
  return AUDIT_ACTION[action] || action || '—';
}

// How a promo code takes its money off the order.
export const PROMO_KIND = {
  percent: 'نسبة %',
  amount: 'مبلغ ثابت',
};

export function promoValueLabel(row) {
  if (!row) return '—';
  const value = Number(row.value || 0);
  return row.kind === 'amount' ? money(value) : `${value}%`;
}
