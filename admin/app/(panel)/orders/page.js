import Link from 'next/link';

import { Badge, EmptyRow, Table } from '@/components/ui';
import { listOrdersFiltered } from '@/lib/data';
import { ORDER_STATUS, formatDateTime, money, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

const STATUSES = ['', 'placed', 'accepted', 'preparing', 'picked_up', 'on_the_way', 'awaiting_confirmation', 'confirmed', 'delivered', 'rejected', 'cancelled', 'disputed'];

export default async function OrdersPage({ searchParams }) {
  const params = await searchParams;
  const status = STATUSES.includes(params?.status) ? params.status : '';
  const shop = String(params?.shop || '').trim();
  const number = String(params?.number || '').trim();

  const orders = await listOrdersFiltered({ status, shop, number });
  const revenue = orders
    .filter((order) => order.status === 'delivered')
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">الطلبات</h1>
        <p className="text-xs text-muted">
          {orders.length} طلب في الفلتر ده — المسلّم {money(revenue)}
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-2 rounded-xl border border-line bg-card p-3">
        <label className="flex flex-col gap-1 text-[11px] text-muted">
          رقم الطلب
          <input
            name="number"
            defaultValue={number}
            placeholder="الصق رقم الطلب"
            className="w-56 rounded-lg border border-line px-2 py-1.5 text-xs"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] text-muted">
          المحل
          <input
            name="shop"
            defaultValue={shop}
            placeholder="اسم المحل"
            className="w-40 rounded-lg border border-line px-2 py-1.5 text-xs"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] text-muted">
          الحالة
          <select
            name="status"
            defaultValue={status}
            className="w-40 rounded-lg border border-line px-2 py-1.5 text-xs"
          >
            {STATUSES.map((value) => (
              <option key={value || 'all'} value={value}>
                {value ? ORDER_STATUS[value] || value : 'كل الحالات'}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white">
          فلتر
        </button>
        <Link href="/orders" className="text-[11px] text-muted underline">
          شيل الفلتر
        </Link>
      </form>

      <Table head={['رقم الطلب', 'المحل', 'الحالة', 'الطيار', 'الإجمالي', 'العنوان', 'التاريخ']}>
        {orders.length === 0 ? (
          <EmptyRow colSpan={7}>مفيش طلبات في الفلتر ده</EmptyRow>
        ) : (
          orders.map((order) => (
            <tr key={order.id}>
              <td className="text-xs">
                <Link href={`/orders/${order.id}`} className="font-semibold text-accent underline">
                  #{String(order.id).slice(0, 6).toUpperCase()}
                </Link>
              </td>
              <td>{order.providers?.name || '—'}</td>
              <td>
                <Badge tone={statusTone(order.status)}>{ORDER_STATUS[order.status] || order.status}</Badge>
              </td>
              <td className="text-xs">
                {order.couriers?.name ? (
                  <span className="text-ink">{order.couriers.name}</span>
                ) : (
                  <span className="text-muted">من غير طيار</span>
                )}
              </td>
              <td>{money(order.total)}</td>
              <td className="max-w-72 text-xs">
                <div className="text-muted">{order.areas?.name || 'من غير منطقة'}</div>
                <div className="whitespace-pre-wrap text-ink">{order.address_note || 'من غير علامة'}</div>
              </td>
              <td className="text-xs text-muted">{formatDateTime(order.created_at)}</td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
}
