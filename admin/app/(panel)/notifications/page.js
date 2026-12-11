import { sendBroadcast } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Card } from '@/components/ui';
import { tokenCounts } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage({ searchParams }) {
  const params = await searchParams;
  const tokens = await tokenCounts();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">الإشعارات</h1>
        <p className="text-xs text-muted">
          {tokens.total} جهاز مسجل. الإرسال عن طريق Expo Push.
        </p>
      </div>

      {params?.sent ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          اتبعت لـ {params.sent} جهاز{Number(params.removed) > 0 ? ` — اتمسح ${params.removed} توكن ميت` : ''}
        </p>
      ) : null}

      {params?.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {params.error === 'empty' ? 'اكتب العنوان والنص' : decodeURIComponent(params.error)}
        </p>
      ) : null}

      <Card>
        <form action={sendBroadcast} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted">العنوان</span>
            <input name="title" placeholder="مثال: عرض النهاردة" required />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted">النص</span>
            <textarea name="body" rows={3} placeholder="نص الإشعار" required />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted">لمين؟</span>
            <select name="role" defaultValue="all">
              <option value="all">كل الأجهزة</option>
              <option value="customer">العملاء</option>
              <option value="admin">المشرفين</option>
            </select>
          </label>

          <div>
            <SubmitButton confirmText="تبعت الإشعار لكل الأجهزة المستهدفة؟">
              ابعت الإشعار
            </SubmitButton>
          </div>
        </form>
      </Card>

      <p className="text-xs text-muted">
        الأجهزة اللي بترجع DeviceNotRegistered بتتمسح أوتوماتيك. الإشعارات مش بتوصل على Expo Go
        لأندرويد — محتاج build للمعاينة.
      </p>
    </div>
  );
}
