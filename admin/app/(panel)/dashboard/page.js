import { Badge, Card, Stat, WeekChart } from '@/components/ui';
import { botStatus, counts, courierBoard, lastSevenDays, platformEarnings, tokenCounts } from '@/lib/data';
import { formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [totals, week, bots, tokens, couriers, earnings] = await Promise.all([
    counts(),
    lastSevenDays(),
    botStatus(),
    tokenCounts(),
    courierBoard(),
    platformEarnings(),
  ]);

  const heartbeat = bots?.heartbeat ? new Date(bots.heartbeat) : null;
  const botsAlive = heartbeat ? Date.now() - heartbeat.getTime() < 60000 : false;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">نظرة عامة</h1>
        <p className="text-xs text-muted">كل الأرقام من قاعدة البيانات مباشرة</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="المتاجر والبائعين" value={totals.providers} hint={`${totals.pendingProviders} مستني موافقة`} />
        <Stat label="الطلبات" value={totals.orders} hint={`${totals.openOrders} شغالين دلوقتي`} />
        <Stat label="طيارين شغالين" value={couriers.online} hint={`${couriers.delivered} طلب اتسلّم النهاردة`} />
        <Stat label="دخل فلاش الشهر" value={Math.round(earnings.commission + earnings.monthly)} hint="عمولة + اشتراكات" />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <p className="mb-2 text-sm font-semibold">طلبات آخر ٧ أيام</p>
          <WeekChart data={week} />
        </Card>

        <Card>
          <p className="mb-2 text-sm font-semibold">البوتات</p>
          <Badge tone={botsAlive ? 'ok' : 'warn'}>
            {botsAlive ? 'شغالة' : 'واقفة أو مش متصلة'}
          </Badge>
          <p className="mt-3 text-xs text-muted">
            آخر نبضة: {bots?.heartbeat ? formatDateTime(bots.heartbeat) : 'مفيش'}
          </p>
          <p className="mt-2 text-[11px] text-muted">
            شغّل <code className="rounded bg-paper px-1">node scripts/bots.mjs</code> وقت العرض بس.
          </p>

          <div className="mt-4 border-t border-line pt-3 text-xs text-muted">
            <p>معروض: {totals.listings} حاجة</p>
            <p>مناطق: {totals.areas} — تصنيفات: {totals.categories}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
