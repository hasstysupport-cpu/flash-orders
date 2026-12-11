// The one place the app name lives. Change it here and it changes everywhere.
export const APP = {
  name_ar: 'فلاش',
  name_en: 'Flash',
  slug: 'flash-orders',
  tagline_ar: 'كل حاجة في فوه، من البيت',
};

export const CURRENCY = 'ج';

export const COLORS = {
  // His Flash palette, sampled from the two brand files he sent: the red of the
  // mark, the amber of the route line, and black. Every screen reads these
  // tokens, so the whole app is dark from one place.
  bg: '#0A0A0B',
  card: '#16161A',
  raised: '#1F1F24',
  ink: '#F7F7F8',
  muted: '#A3A3AB',
  faint: '#6E6E78',
  line: '#26262C',
  accent: '#D92129',
  accentSoft: '#2A1214',
  danger: '#FF6B6B',
  dangerSoft: '#33161A',
  warn: '#FDBD03',
  warnSoft: '#2C2410',
  ok: '#3DD68C',
  okSoft: '#12291E',
  // The amber of the route line: every action that is not the red primary.
  orange: '#FDBD03',
  orangeDeep: '#FFC53D',
  orangeSoft: '#2C2410',
  tealDeep: '#B0131A',
  tealSoft: '#2A1214',
  // Map plate, so the tiles sit on the same black as everything else.
  mapBg: '#101013',
  glow: 'rgba(217,33,41,0.28)',
};

export const RADIUS = { sm: 10, md: 14, lg: 20, pill: 999 };
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

// One family for the whole app: Almarai, SIL Open Font License 1.1, bundled in
// assets/fonts and loaded in app/_layout.js before the first paint. He rejected
// Cairo and IBM Plex Sans; this is the clean face that replaced them.
export const FONTS = {
  regular: 'Almarai-Regular',
  medium: 'Almarai-Regular',
  semi: 'Almarai-Bold',
  bold: 'Almarai-ExtraBold',
};

// Fuwwah centre, verified against OpenStreetMap (Nominatim, town "فوه").
export const FUWWAH = { lat: 31.2049412, lng: 30.5487811 };

export const DEFAULT_ZOOM = 14;

// Delivery fee by area zone. Zone 1 is the town centre. This is the shop's own
// fee, shown before the customer orders; the platform never adds a fee of its own.
export const DELIVERY_FEES = { 1: 8, 2: 12, 3: 18 };

export const ORDER_STEPS = [
  { status: 'placed', label: 'تم الطلب' },
  { status: 'accepted', label: 'اتقبل' },
  { status: 'preparing', label: 'بيتجهز' },
  { status: 'on_the_way', label: 'في الطريق' },
  { status: 'delivered', label: 'وصل' },
];

export const ORDER_STATUS_LABEL = {
  placed: 'تم الطلب',
  accepted: 'اتقبل',
  preparing: 'بيتجهز',
  on_the_way: 'في الطريق',
  delivered: 'وصل',
  cancelled: 'اتلغى',
};

export const REQUEST_STATUS_LABEL = {
  sent: 'اتبعت',
  accepted: 'اتقبل',
  in_progress: 'شغال',
  done: 'خلص',
  cancelled: 'اتلغى',
};

export const PROVIDER_TYPE_LABEL = {
  shop: 'محل',
  restaurant: 'مطعم',
  craftsman: 'حرفي',
  teacher: 'مدرس',
  driver: 'طيار توصيل',
};

export const STAGES = ['ابتدائي', 'إعدادي', 'ثانوي'];

export const EGYPT_PHONE = /^01[0125]\d{8}$/;
export const MIN_PASSWORD = 6;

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
