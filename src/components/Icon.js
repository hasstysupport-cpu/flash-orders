// One icon set for the whole app: Lucide, the set he picked from the sample
// sheet. Same family in the admin (lucide-react), so the two surfaces cannot
// grow two drawing styles.
//
// The screens were written against the old Ionicons names. Rather than sweep
// every call site, the old names are mapped here once; a screen asks for a
// name, this file decides which Lucide glyph draws it. Stroke width follows the
// size: thinner at 24 and up, a touch heavier at 14-16 so small icons stay legible.
//
// Icon sizes come from the tokens (ICON.xs 12, sm 16, md 20, lg 24, xl 32).

import {
  Bell,
  Bike,
  Briefcase,
  Bus,
  Building2,
  Calculator,
  Camera,
  Car,
  Check,
  CheckCircle2,
  MessageCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleX,
  Clock,
  CreditCard,
  FileText,
  Flame,
  FlaskConical,
  Globe,
  Hammer,
  Heart,
  Home,
  Info,
  LifeBuoy,
  LogOut,
  Locate,
  Map,
  MapPin,
  Menu,
  Moon,
  Navigation,
  Package,
  Pencil,
  PersonStanding,
  Phone,
  Plus,
  Receipt,
  School,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Snowflake,
  Star,
  Stethoscope,
  Store,
  Tag,
  Trash2,
  Trees,
  TriangleAlert,
  User,
  UserMinus,
  UtensilsCrossed,
  Wrench,
  Zap,
} from 'lucide-react-native';

// Old name -> Lucide component. Keep this the only place a name is decided.
const MAP = {
  // The app's own mark: a bolt, not a flame. Without this entry Icon fell back
  // to Circle and the receipt showed an empty ring where the mark should be.
  flash: Zap,
  bolt: Zap,
  search: Search,
  add: Plus,
  remove: Pencil,
  close: CircleX,

  'chevron-back': ChevronLeft,
  'chevron-forward': ChevronRight,
  'chevron-down': ChevronDown,

  'bell': Bell,
  'bell-outline': Bell,
  'notifications-outline': Bell,

  home: Home,
  'home-outline': Home,
  receipt: Receipt,
  'receipt-outline': Receipt,
  person: User,
  'person-outline': User,
  'people-outline': PersonStanding,
  account: User,

  'cart-outline': ShoppingCart,
  'basket-outline': ShoppingBasket,
  'storefront-outline': Store,
  'fast-food-outline': UtensilsCrossed,
  'restaurant-outline': UtensilsCrossed,
  'cafe-outline': UtensilsCrossed,

  'construct-outline': Wrench,

  // فئات أماكن فوه: لكل فئة رمز من نفس عائلة Lucide، زي باقي التطبيق.
  'medkit-outline': Stethoscope,
  'moon-outline': Moon,
  'bus-outline': Bus,
  'leaf-outline': Trees,

  // Favourites and the drawer
  heart: Heart,
  'heart-outline': Heart,
  menu: Menu,
  send: Send,
  'chat-outline': MessageCircle,
  'chatbubble-outline': MessageCircle,
  'send-outline': Send,
  'menu-outline': Menu,
  'log-out-outline': LogOut,
  'headset-outline': LifeBuoy,
  'build-outline': Wrench,
  'hammer-outline': Hammer,
  'settings-outline': Settings,
  'snow-outline': Snowflake,
  'flask-outline': FlaskConical,
  'calculator-outline': Calculator,
  'globe-outline': Globe,
  'school-outline': School,
  'book-outline': FileText,
  'text-outline': FileText,

  'car-outline': Car,
  'car-sport-outline': Car,
  'bicycle': Bike,
  'bicycle-outline': Bike,
  'navigate-outline': Navigation,
  'location-outline': MapPin,
  'location-sharp': MapPin,
  'map-outline': Map,
  locate: Locate,

  'pricetag': Tag,
  'pricetag-outline': Tag,
  'flame': Flame,
  'flame-outline': Flame,
  'star': Star,
  'star-outline': Star,
  'checkmark': Check,
  'checkmark-circle': CheckCircle2,
  'close-circle-outline': CircleX,
  'information-circle-outline': Info,
  'shield-checkmark-outline': ShieldCheck,
  'warning-outline': TriangleAlert,
  'alert-outline': TriangleAlert,
  'person-remove-outline': UserMinus,
  'trash-outline': Trash2,
  'camera-outline': Camera,
  'cash-outline': CreditCard,
  'call': Phone,
  'phone-portrait-outline': Phone,
  'document-text-outline': FileText,
  'time-outline': Clock,
  'cube-outline': Package,
  'briefcase-outline': Briefcase,
  'business-outline': Building2,
  'shirt-outline': Package,
  'viewport': Map,
};

export const CATEGORY_ICONS = {
  cart: 'cart-outline',
  shirt: 'shirt-outline',
  phone: 'phone-portrait-outline',
  home: 'home-outline',
  flame: 'flame-outline',
  bowl: 'restaurant-outline',
  pot: 'restaurant-outline',
  cup: 'cafe-outline',
  wrench: 'build-outline',
  bolt: 'flame-outline',
  hammer: 'hammer-outline',
  gear: 'settings-outline',
  snow: 'snow-outline',
  brush: 'hammer-outline',
  sum: 'calculator-outline',
  book: 'book-outline',
  abc: 'text-outline',
  flask: 'flask-outline',
  globe: 'globe-outline',
};

export const TYPE_ICONS = {
  restaurant: 'restaurant-outline',
  shop: 'cart-outline',
  craftsman: 'construct-outline',
  teacher: 'school-outline',
  driver: 'car-outline',
};

export function categoryIcon(slug) {
  return CATEGORY_ICONS[slug] || 'pricetag-outline';
}

export function typeIcon(type) {
  return TYPE_ICONS[type] || 'cube-outline';
}

// Lucide is a stroke set: 1.9 at the sizes we use, lighter at 24 and above so a
// large icon does not read as a heavy blob.
function strokeFor(size) {
  if (size >= 28) return 1.6;
  if (size >= 24) return 1.75;
  if (size >= 18) return 1.9;
  return 2;
}

export default function Icon({ name, size = 18, color = '#A3A3AB', style, strokeWidth }) {
  const Glyph = MAP[name] || Circle;
  return <Glyph size={size} color={color} strokeWidth={strokeWidth ?? strokeFor(size)} style={style} />;
}
