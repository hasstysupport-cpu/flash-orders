import ResetPanel from '@/components/ResetPanel';
import { Badge, Card, Stat } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { previewReset } from '@/lib/reset';

export const dynamic = 'force-dynamic';

export default async function ResetPage() {
  const preview = await previewReset();
  const lastRun = preview.runs[0];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">تصفير البيانات التجريبية</h1>
        <p className="text-xs text-muted">
          بيمسح الطلبات والمشاوير والتقييمات ومواقع الطيارين اللي اتجمعت في التجربة، وبيسيب المناطق والمعالم والمرشحين
          والخطط وحسابات المستخدمين زي ما هما. بيتوقف لو فيه طلب شغال، وكل تشغيل بيتسجل.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="صفوف هتتشال" value={preview.total} hint="في كل الجداول اللي تحت" />
        <Stat label="طلبات شغالة" value={preview.liveOrders.length} hint="لو فيه واحد، التصفير ممنوع" />
        <Stat label="مرشحين محفوظين" value={preview.kept.find((row) => row.table === 'providers')?.count ?? 0} hint="مش بيتأثروا بالتصفير" />
        <Stat label="آخر تصفير" value={lastRun ? formatDateTime(lastRun.created_at) : 'ولا مرة'} hint={lastRun?.actor ? `بواسطة ${lastRun.actor}` : 'مفيش سجل'} />
      </div>

      <ResetPanel preview={preview} />

      <Card>
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">آخر عمليات التصفير</p>
          <Badge tone={preview.liveOrders.length > 0 ? 'warn' : 'ok'}>
            {preview.liveOrders.length > 0 ? 'ممنوع دلوقتي' : 'مسموح'}
          </Badge>
        </div>
        {preview.runs.length === 0 ? (
          <p className="mt-2 text-xs text-muted">مفيش عمليات تصفير مسجلة.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2 text-xs">
            {preview.runs.map((run) => {
              const removed = Object.values(run.deleted || {}).reduce((sum, row) => sum + (row?.count || 0), 0);
              return (
                <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2 last:border-0">
                  <span className="text-muted">{formatDateTime(run.created_at)}</span>
                  <span className="text-muted">{run.actor || 'admin'}</span>
                  <span className={removed > 0 ? 'font-bold text-ink' : 'text-muted'}>
                    {removed > 0 ? `${removed} صف اتشال` : 'مافيش حاجة اتشالت'}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
