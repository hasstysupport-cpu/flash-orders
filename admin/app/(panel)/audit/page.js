import Link from 'next/link';

import { Badge, EmptyRow, Table } from '@/components/ui';
import { listAuditActions, listAuditLog } from '@/lib/data';
import { auditActionLabel, formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

// Who did what in the panel. Every admin action that changes something writes a
// row: a location an admin set by hand, a recovery code issued or used, a promo
// code saved or deleted. The page is a read: nothing here edits or deletes a
// log line, because an audit trail you can tidy is not an audit trail.

export default async function AuditPage({ searchParams }) {
  const params = await searchParams;
  const action = String(params?.action || '').trim();
  const search = String(params?.q || '').trim();

  const [actions, log] = await Promise.all([listAuditActions(), listAuditLog({ action, search })]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">سجل التغييرات</h1>
        <p className="text-xs text-muted">
          {log.rows.length} سطر معروض من آخر {log.total} سطر — كل سطر تغيير عملة مشرف، ومفيش حاجة هنا بتتعدل
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-2 rounded-xl border border-line bg-card p-3">
        <label className="flex flex-col gap-1 text-[11px] text-muted">
          نوع الإجراء
          <select
            name="action"
            defaultValue={action}
            className="w-52 rounded-lg border border-line px-2 py-1.5 text-xs"
          >
            <option value="">كل الإجراءات</option>
            {actions.map((code) => (
              <option key={code} value={code}>
                {auditActionLabel(code)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11px] text-muted">
          بحث
          <input
            name="q"
            defaultValue={search}
            placeholder="اسم المشرف، رقمه، أو كلام في التفاصيل"
            className="w-64 rounded-lg border border-line px-2 py-1.5 text-xs"
          />
        </label>
        <button type="submit" className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white">
          فلتر
        </button>
        <Link href="/audit" className="text-[11px] text-muted underline">
          شيل الفلتر
        </Link>
      </form>

      <Table head={['الوقت', 'المشرف', 'الإجراء', 'التفاصيل']}>
        {log.rows.length === 0 ? (
          <EmptyRow colSpan={4}>
            {log.total === 0 ? 'السجل فاضي لسه — أول تغيير من اللوحة هيظهر هنا' : 'مفيش سطر في الفلتر ده'}
          </EmptyRow>
        ) : (
          log.rows.map((row) => {
            const actor = row.actor_id ? log.actors.get(row.actor_id) : null;
            return (
              <tr key={row.id}>
                <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(row.created_at)}</td>
                <td className="text-xs">
                  {row.actor_id ? (
                    <>
                      <div className="font-semibold">{actor?.full_name || 'مشرف محذوف'}</div>
                      <div className="text-[11px] text-muted" dir="ltr">
                        {actor?.phone || row.actor_id.slice(0, 8)}
                      </div>
                    </>
                  ) : (
                    <span className="text-muted">النظام</span>
                  )}
                </td>
                <td className="text-xs">
                  <Badge tone="accent">{auditActionLabel(row.action)}</Badge>
                  <div className="mt-1 text-[10px] text-muted" dir="ltr">
                    {row.action}
                  </div>
                </td>
                <td className="max-w-96 text-xs">
                  <div className="whitespace-pre-wrap break-words text-ink" dir="auto">
                    {row.note || '—'}
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </Table>

      <p className="text-[11px] text-muted">
        الصفحة بتقرا آخر ٢٠٠ سطر، والبحث بيدور فيهم بس. لو محتاج أقدم من كده، ضيّق الفلتر بنوع الإجراء الأول.
      </p>
    </div>
  );
}
