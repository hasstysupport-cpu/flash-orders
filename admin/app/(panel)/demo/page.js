import { resetDemoData } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card, Stat } from '@/components/ui';
import { botStatus, counts } from '@/lib/data';
import { formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function DemoPage() {
  const [bots, totals] = await Promise.all([botStatus(), counts()]);

  const heartbeat = bots?.heartbeat ? new Date(bots.heartbeat) : null;
  const seconds = heartbeat ? Math.round((Date.now() - heartbeat.getTime()) / 1000) : null;
  const alive = seconds !== null && seconds < 60;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">وضع العرض</h1>
        <p className="text-xs text-muted">حالة البوتات وتصفير بيانات التجربة</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Stat label="حالة البوتات" value={alive ? 'شغالة' : 'واقفة'} hint={seconds !== null ? `آخر نبضة من ${seconds} ثانية` : 'مفيش نبضة'} />
        <Stat label="طلبات شغالة" value={totals.openOrders} hint="مش مسلّمة لسه" />
        <Stat label="مقدمين معلّقين" value={totals.pendingProviders} hint="مستنيين موافقة" />
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">نبضة البوت</p>
          <Badge tone={alive ? 'ok' : 'warn'}>{alive ? 'متصلة' : 'مش متصلة'}</Badge>
        </div>
        <p className="mt-2 text-xs text-muted">
          {bots?.heartbeat ? formatDateTime(bots.heartbeat) : 'مفيش بيانات'}
        </p>
        {bots?.info ? (
          <pre dir="ltr" className="mt-3 overflow-x-auto rounded-lg bg-paper p-3 text-[11px] text-muted">
            {JSON.stringify(bots.info, null, 2)}
          </pre>
        ) : null}
        <p className="mt-3 text-xs text-muted">
          لو البوتات واقفة: <code className="rounded bg-paper px-1">node scripts/bots.mjs</code>
        </p>
      </Card>

      <Card>
        <p className="text-sm font-semibold">تصفير بيانات التجربة</p>
        <p className="mt-1 text-xs text-muted">
          بيمسح كل الطلبات والمشاوير وطلبات الخدمة. المنتجات والمناطق والمستخدمين بيفضلوا زي ما هما.
          لو عايز ترجع الكتالوج كامل، شغّل <code className="rounded bg-paper px-1">node scripts/seed.mjs</code>.
        </p>

        <form action={resetDemoData} className="mt-3">
          <input type="hidden" name="scope" value="activity" />
          <SubmitButton variant="danger" confirmText="هتمسح كل الطلبات والمشاوير. متأكد؟">
            امسح بيانات التجربة
          </SubmitButton>
        </form>
      </Card>
    </div>
  );
}
