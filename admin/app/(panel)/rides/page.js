import { Badge, EmptyRow, Table } from '@/components/ui';
import { listRides } from '@/lib/data';
import { RIDE_STATUS, formatDateTime, money, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function RidesPage() {
  const rides = await listRides();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">المشاوير</h1>
        <p className="text-xs text-muted">آخر {rides.length} مشوار</p>
      </div>

      <Table head={['من', 'إلى', 'المركبة', 'الكابتن', 'المتفق عليه', 'الحالة', 'التاريخ']}>
        {rides.length === 0 ? (
          <EmptyRow colSpan={7}>مفيش مشاوير</EmptyRow>
        ) : (
          rides.map((ride) => (
            <tr key={ride.id}>
              <td className="text-xs">{ride.pickup_text || '—'}</td>
              <td className="text-xs">{ride.drop_text || '—'}</td>
              <td className="text-xs">{ride.vehicle === 'tuktuk' ? 'توك توك' : 'عربية'}</td>
              <td className="text-xs">{ride.providers?.name || 'لسه'}</td>
              <td>{ride.final_price ? money(ride.final_price) : 'بالاتفاق'}</td>
              <td>
                <Badge tone={statusTone(ride.status)}>{RIDE_STATUS[ride.status] || ride.status}</Badge>
              </td>
              <td className="text-xs text-muted">{formatDateTime(ride.created_at)}</td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
}
