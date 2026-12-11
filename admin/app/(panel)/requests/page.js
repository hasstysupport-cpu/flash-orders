import { Badge, EmptyRow, Table } from '@/components/ui';
import { listRequests } from '@/lib/data';
import { REQUEST_STATUS, formatDateTime, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function RequestsPage() {
  const requests = await listRequests();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">طلبات الخدمة</h1>
        <p className="text-xs text-muted">حرفيين ومدرسين — آخر {requests.length} طلب</p>
      </div>

      <Table head={['المقدم', 'النوع', 'الوصف', 'الميعاد', 'الحالة', 'التاريخ']}>
        {requests.length === 0 ? (
          <EmptyRow colSpan={6}>مفيش طلبات خدمة</EmptyRow>
        ) : (
          requests.map((request) => (
            <tr key={request.id}>
              <td>{request.providers?.name || '—'}</td>
              <td className="text-xs">{request.kind === 'lesson' ? 'حصة' : 'خدمة'}</td>
              <td className="max-w-72 truncate text-xs text-muted">{request.description}</td>
              <td className="text-xs text-muted">{request.preferred_time || '—'}</td>
              <td>
                <Badge tone={statusTone(request.status)}>
                  {REQUEST_STATUS[request.status] || request.status}
                </Badge>
              </td>
              <td className="text-xs text-muted">{formatDateTime(request.created_at)}</td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
}
