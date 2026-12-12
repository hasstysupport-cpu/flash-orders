import PanelShell from '@/components/PanelShell';

import { signOut } from '@/app/actions/auth';
import { requireAdmin } from '@/lib/auth';

const LINKS = [
  { href: '/dashboard', label: 'الرئيسية' },
  { href: '/map', label: 'الخريطة' },
  { href: '/providers', label: 'المتاجر والحرفيين' },
  { href: '/orders', label: 'الطلبات' },
  { href: '/couriers', label: 'الطيارين' },
  { href: '/plans', label: 'الاشتراكات والعمولة' },
  { href: '/settings', label: 'إعدادات النظام' },
  { href: '/users', label: 'المستخدمين' },
  { href: '/audit', label: 'سجل التغييرات' },
  { href: '/requests', label: 'طلبات الخدمة' },
  { href: '/complaints', label: 'الشكاوى' },
  { href: '/support', label: 'الدعم' },
  { href: '/areas', label: 'المناطق' },
  { href: '/categories', label: 'التصنيفات' },
  { href: '/promos', label: 'البانرات والعروض' },
  { href: '/promo-codes', label: 'أكواد الخصم' },
  { href: '/notifications', label: 'الإشعارات' },
  { href: '/demo', label: 'وضع العرض' },
  { href: '/reset', label: 'تصفير البيانات' },
];

export default async function PanelLayout({ children }) {
  const profile = await requireAdmin();

  return (
    <PanelShell links={LINKS} profile={profile} signOut={signOut}>
      {children}
    </PanelShell>
  );
}
