// The one place the app name lives. Change it here and it changes everywhere.
export const APP = {
  name_ar: 'فلاش',
  name_en: 'Flash',
  slug: 'flash-orders',
  tagline_ar: 'كل حاجة في فوه، من البيت',
};

export const CURRENCY = 'ج';

import { COLORS as TOKENS, FONTS as TOKEN_FONTS, RADIUS as TOKEN_RADIUS, SPACE as TOKEN_SPACE } from './tokens';

export { TYPE, ELEVATION, ICON, BUTTON } from './tokens';

// The palette comes from design/tokens.json, generated from his logo
// (red #B0131A, amber #FDBD03, black #000000). The names below are the ones the
// screens already use, pointed at the token roles so a change happens once.
export const COLORS = {
  bg: TOKENS.background,
  card: TOKENS.surface,
  raised: TOKENS.surfaceRaised,
  ink: TOKENS.text,
  muted: TOKENS.textMuted,
  faint: TOKENS.textFaint,
  line: TOKENS.border,
  accent: TOKENS.primary,
  accentSoft: TOKENS.primarySoft,
  danger: TOKENS.danger,
  dangerSoft: TOKENS.dangerSoft,
  warn: TOKENS.warning,
  warnSoft: TOKENS.warningSoft,
  ok: TOKENS.success,
  okSoft: TOKENS.successSoft,
  orange: TOKENS.accent,
  orangeDeep: TOKENS.accentPressed,
  orangeSoft: TOKENS.accentSoft,
  tealDeep: TOKENS.primaryPressed,
  tealSoft: TOKENS.primarySoft,
  mapBg: TOKENS.surfaceSunken,
  glow: TOKENS.glow,
  onAccent: TOKENS.onAccent,
  onPrimary: TOKENS.onPrimary,
};

// Rubik, five real weight files. One face for Arabic and Latin, so numbers and
// Latin names stay in the same family.
export const FONTS = TOKEN_FONTS;

export const RADIUS = TOKEN_RADIUS;
export const SPACE = TOKEN_SPACE;


// Fuwwah centre, verified against OpenStreetMap (Nominatim, town "فوه").
export const FUWWAH = { lat: 31.2049412, lng: 30.5487811 };

export const DEFAULT_ZOOM = 14;

// Delivery fee by area zone. Zone 1 is the town centre. This is the shop's own
// fee, shown before the customer orders; the platform never adds a fee of its own.
export const DELIVERY_FEES = { 1: 8, 2: 12, 3: 18 };

export const ORDER_STEPS = [
  { status: 'placed', label: 'تم الطلب' },
  { status: 'accepted', label: 'المحل وافق' },
  { status: 'preparing', label: 'بيتجهز' },
  { status: 'on_the_way', label: 'في الطريق' },
  { status: 'delivered', label: 'وصل' },
];

export const ORDER_STATUS_LABEL = {
  placed: 'تم الطلب',
  accepted: 'المحل وافق',
  preparing: 'بيتجهز',
  on_the_way: 'في الطريق',
  delivered: 'وصل',
  awaiting_confirmation: 'مستني تأكيدك',
  confirmed: 'اتسلّم',
  disputed: 'فيه شكوى',
  cancelled: 'اتلغى',
};

export const REQUEST_STATUS_LABEL = {
  sent: 'اتبعت',
  accepted: 'المحل وافق',
  in_progress: 'شغال',
  done: 'خلص',
  cancelled: 'اتلغى',
};

export const PROVIDER_TYPE_LABEL = {
  shop: 'محل',
  restaurant: 'مطعم',
  craftsman: 'حرفي',
  teacher: 'مدرس',
  driver: 'طيار دليفري',
};

export const STAGES = ['ابتدائي', 'إعدادي', 'ثانوي'];

export const EGYPT_PHONE = /^01[0125]\d{8}$/;
export const MIN_PASSWORD = 6;
// Deliberately loose: reject only things that are clearly not an address.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

export const phoneToEmail = (phone) => `${phone}@minbaity.app`;

// The orders app asks the same question for every kind of seller, so the home
// screen has one list of entry points instead of a maze of sub-categories.
export const VERTICALS = [
  { key: 'restaurant', label: 'مطاعم', icon: 'restaurant-outline' },
  { key: 'shop', label: 'بقالة ومحلات', icon: 'cart-outline' },
  { key: 'craftsman', label: 'حرفيين', icon: 'construct-outline' },
  { key: 'teacher', label: 'دروس', icon: 'school-outline' },
];

// How a seller pays for being on Flash. Both are his two models; the platform
// takes nothing from the customer and never touches the money of the order.
export const PLAN_LABEL = {
  commission: 'عمولة على كل طلب',
  monthly: 'اشتراك شهري',
};
