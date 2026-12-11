import { saveSettings } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { listSettings } from '@/lib/data';
import { formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

// The four numbers he set. They live in the database, not in the app, so a
// change here is live on the next request instead of waiting for a new build.
const ORDER = ['commission_percent', 'courier_offer_seconds', 'shop_response_seconds', 'retention_days'];

const NOTES = {
  commission_percent: 'النسبة اللي فلاش بتاخدها من كل طلب. بتتطبق على الطلبات الجديدة.',
  courier_offer_seconds: 'الطلب يفضل معروض على أقرب طيار المدة دي، وبعدها يروح للي بعده.',
  shop_response_seconds: 'المحل لازم يرد في المدة دي، وبعدها الطلب بيخرج من إيده.',
  retention_days: 'بعد المدة دي بيانات الطلب بتتشال، والحساب بيفضل.',
};

export default async function SettingsPage() {
  const settings = await listSettings();
  const rows = ORDER.map((key) => settings.find((row) => row.key === key)).filter(Boolean);

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">إعدادات النظام</h1>
        <p className="text-xs text-muted">
          الأرقام دي بتتقرأ من الداتابيز على طول، فتغييرها هنا بيسري من غير بناء نسخة جديدة من التطبيق.
        </p>
      </div>

      <form action={saveSettings} className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4">
        {rows.map((row) => (
          <div key={row.key} className="flex items-start justify-between gap-4 border-b border-line pb-3 last:border-0 last:pb-0">
            <div>
              <div className="text-sm font-semibold">{row.label}</div>
              <div className="text-[11px] text-muted">{NOTES[row.key]}</div>
              <div className="text-[11px] text-muted">آخر تعديل: {formatDateTime(row.updated_at)}</div>
            </div>
            <div className="flex items-center gap-2">
              <input
                name={row.key}
                type="number"
                min="0"
                defaultValue={row.value}
                className="w-24 rounded-lg border border-line px-3 py-2 text-center text-sm"
              />
              <span className="text-xs text-muted">{row.unit}</span>
            </div>
          </div>
        ))}
        <div className="pt-1">
          <SubmitButton>حفظ الإعدادات</SubmitButton>
        </div>
      </form>
    </div>
  );
}
