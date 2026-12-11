import { Badge, EmptyRow, Table } from '@/components/ui';
import { listOrders } from '@/lib/data';
import { ORDER_STATUS, formatDateTime, money, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const orders = await listOrders();
  const revenue = orders
    .filter((order) => order.status === 'delivered')
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">الطلبات</h1>
        <p className="text-xs text-muted">
          آخر {orders.length} طلب — المسلّم {money(revenue)}
        </p>
      </div>

      <Table head={['المحل', 'الحالة', 'الطيار', 'الإجمالي', 'المنطقة', 'علامة', 'التاريخ']}>
        {orders.length === 0 ? (
          <EmptyRow colSpan={7}>مفيش طلبات</EmptyRow>
        ) : (
          orders.map((order) => (
            <tr key={order.id}>
              <td>{order.providers?.name || '—'}</td>
              <td>
                <Badge tone={statusTone(order.status)}>{ORDER_STATUS[order.status] || order.status}</Badge>
              </td>
              <td className="text-xs text-muted">{order.couriers?.name || 'لسه محدش استلم'}</td>
              <td>{money(order.total)}</td>
              <td className="text-xs text-muted">{order.areas?.name || '—'}</td>
              <td className="max-w-48 truncate text-xs text-muted">{order.address_note || '—'}</td>
              <td className="text-xs text-muted">{formatDateTime(order.created_at)}</td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
}
