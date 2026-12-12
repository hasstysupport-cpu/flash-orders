import Link from 'next/link';

import { setProviderStatus } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card, EmptyRow, Stat, Table } from '@/components/ui';
import { courierBoard, listCouriers } from '@/lib/data';
import { PROVIDER_STATUS, formatDateTime, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

// How many of the four verification documents a driver has sent. The list shows
// the number so an admin can see at a glance who is still half-submitted.
function docsCount(row) {
  return [row.selfie_path, row.id_photo_path, row.doc_vehicle_path, row.vehicle_papers_path].filter(Boolean).length;
}

export default async function CouriersPage() {
  const [couriers, board] = await Promise.all([listCouriers(), courierBoard()]);
  const pending = couriers.filter((row) => row.status === 'pending');

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">الطيارين</h1>
        <p className="text-xs text-muted">
          كل اللي سجّل توصيل، وحالته، ومكانه آخر مرة فتح الشغل. دوس على أي طيار تشوف صوره ومستنداته وتقرر.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="شغالين دلوقتي" value={board.online} hint="مفتوحين على لوحة الطيار" />
        <Stat label="مستنيين موافقة" value={pending.length} hint="لسه مش قادرين يستلموا طلبات" />
        <Stat label="طلبات النهاردة" value={board.delivered} hint={`${board.taken} اتاخدوا من الطيارين`} />
        <Stat label="مفتوحة من غير طيار" value={board.open} hint="مستنية حد يستلمها" />
      </div>

      {pending.length ? (
        <Card>
          <p className="mb-2 text-sm font-semibold">طلبات تسجيل جديدة</p>
          <div className="flex flex-col gap-2">
            {pending.map((row) => (
              <Link
                key={row.id}
                href={`/couriers/${row.id}`}
                className="flex items-center justify-between gap-3 rounded-lg bg-raised px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{row.full_name || row.name}</p>
                  <p className="text-[11px] text-muted">
                    {row.areas?.name || 'من غير منطقة'} · {row.vehicle_type === 'car' ? 'عربية' : 'توك توك'} ·{' '}
                    {row.phone || 'من غير رقم'} ·{' '}
                    {row.submitted_at ? `${docsCount(row)} مستندات` : 'مفيش مستندات'}
                  </p>
                </div>
                <span className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-[#0A0A0B]">
                  مراجعة الطلب
                </span>
              </Link>
            ))}
          </div>
        </Card>
      ) : null}

      <Table head={['الطيار', 'الموافقة', 'المركبة', 'المنطقة', 'الوردية', 'آخر تحديث موقع', 'الانضمام', 'إجراء']}>
        {couriers.length === 0 ? (
          <EmptyRow colSpan={8}>مفيش طيارين لسه</EmptyRow>
        ) : (
          couriers.map((row) => {
            const location = Array.isArray(row.driver_locations) ? row.driver_locations[0] : row.driver_locations;
            return (
              <tr key={row.id}>
                <td>
                  <Link href={`/couriers/${row.id}`} className="font-semibold text-accent">
                    {row.full_name || row.name}
                  </Link>
                  <p className="text-[11px] text-muted">{row.phone || '—'}</p>
                  <p className="text-[10px] text-faint">
                    {docsCount(row) ? `${docsCount(row)} مستندات مرفوعة` : 'مفيش مستندات'}
                  </p>
                </td>
                <td>
                  <Badge tone={statusTone(row.status)}>{PROVIDER_STATUS[row.status] || row.status}</Badge>
                </td>
                <td className="text-xs text-muted">{row.vehicle_type === 'car' ? 'عربية' : 'توك توك'}</td>
                <td className="text-xs text-muted">{row.areas?.name || '—'}</td>
                <td>
                  <Badge tone={location?.is_online ? 'ok' : 'neutral'}>{location?.is_online ? 'شغال' : 'مقفول'}</Badge>
                </td>
                <td className="text-xs text-muted">
                  {location?.updated_at ? formatDateTime(location.updated_at) : '—'}
                </td>
                <td className="text-xs text-muted">{formatDateTime(row.created_at)}</td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    <Link
                      href={`/couriers/${row.id}`}
                      className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-[#0A0A0B]"
                    >
                      مراجعة
                    </Link>
                    {row.status !== 'approved' ? (
                      <form action={setProviderStatus}>
                        <input type="hidden" name="id" value={row.id} />
                        <input type="hidden" name="status" value="approved" />
                        <SubmitButton>اعتماد</SubmitButton>
                      </form>
                    ) : null}
                    {row.status !== 'suspended' ? (
                      <form action={setProviderStatus}>
                        <input type="hidden" name="id" value={row.id} />
                        <input type="hidden" name="status" value="suspended" />
                        <SubmitButton variant="danger" confirmText="توقف الطيار ده؟">
                          إيقاف
                        </SubmitButton>
                      </form>
                    ) : null}
                    {row.phone ? (
                      <a
                        href={`tel:${row.phone}`}
                        className="rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink"
                      >
                        اتصال
                      </a>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </Table>
    </div>
  );
}
