import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Badge, Card, Table } from '@/components/ui';
import { getOrderDetail } from '@/lib/data';
import { ORDER_STATUS, formatDateTime, money, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

// Everything about one order on one page, because the question the admin gets
// is «طلب رقم كذا فين؟» and the list alone cannot answer it.
export default async function OrderDetailPage({ params }) {
  const { id } = await params;
  const detail = await getOrderDetail(id);
  if (!detail) notFound();

  const { order, events } = detail;
  const items = order.order_items || [];

  const timeline = [
    ['اتعمل', order.created_at],
    ['الطيار استلمه من المحل', order.courier_taken_at],
    ['اترفع من المحل', order.picked_up_at],
    ['اتسلّم للعميل', order.delivered_at],
    ['العميل أكد', order.confirmed_at],
    ['اتلغى', order.cancelled_at],
    ['اترفض', order.rejected_at],
    ['فيه مشكلة', order.disputed_at],
  ].filter(([, when]) => Boolean(when));

  return (
    <div className="flex max-w-5xl flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">طلب #{String(order.id).slice(0, 6).toUpperCase()}</h1>
          <p className="text-xs text-muted">
            {order.providers?.name} · {formatDateTime(order.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={statusTone(order.status)}>{ORDER_STATUS[order.status] || order.status}</Badge>
          <Link href="/orders" className="text-xs text-muted underline">
            رجوع للطلبات
          </Link>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card>
          <p className="text-[11px] text-muted">العميل</p>
          <p className="text-sm font-semibold">{order.customer?.full_name || '—'}</p>
          <p className="text-xs text-muted" dir="ltr">
            {order.customer?.phone || '—'}
          </p>
        </Card>
        <Card>
          <p className="text-[11px] text-muted">المحل</p>
          <p className="text-sm font-semibold">{order.providers?.name || '—'}</p>
          <p className="text-xs text-muted" dir="ltr">
            {order.providers?.phone || '—'}
          </p>
        </Card>
        <Card>
          <p className="text-[11px] text-muted">الطيار</p>
          <p className="text-sm font-semibold">{order.couriers?.name || 'من غير طيار'}</p>
          <p className="text-xs text-muted" dir="ltr">
            {order.couriers?.phone || '—'}
          </p>
        </Card>
      </div>

      <Card>
        <p className="mb-1 text-sm font-semibold">العنوان</p>
        <p className="text-xs text-muted">{order.areas?.name || 'من غير منطقة'}</p>
        <p className="whitespace-pre-wrap text-sm">{order.address_note || 'من غير علامة'}</p>
      </Card>

      <Card>
        <p className="mb-2 text-sm font-semibold">الأصناف</p>
        <Table head={['الصنف', 'الكمية', 'السعر', 'الإجمالي']}>
          {items.length === 0 ? (
            <tr>
              <td colSpan={4} className="text-xs text-muted">
                مفيش أصناف مسجلة
              </td>
            </tr>
          ) : (
            items.map((item, index) => (
              <tr key={`${item.title}-${index}`}>
                <td className="text-sm">{item.title}</td>
                <td className="text-sm">{item.qty}</td>
                <td className="text-sm">{money(item.price)}</td>
                <td className="text-sm">{money(Number(item.price) * item.qty)}</td>
              </tr>
            ))
          )}
        </Table>
        <div className="mt-3 grid gap-1 text-xs">
          <div className="flex justify-between">
            <span className="text-muted">قيمة الطلب</span>
            <span>{money(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">التوصيل</span>
            <span>{money(order.delivery_fee)}</span>
          </div>
          {Number(order.discount || 0) > 0 ? (
            <div className="flex justify-between text-green-700">
              <span>خصم {order.promo_code || ''}</span>
              <span>-{money(order.discount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between font-semibold">
            <span>الإجمالي</span>
            <span>{money(order.total)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>عمولة فلاش ({Number(order.commission_percent || 0)}%)</span>
            <span>{money(order.commission_amount)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>المحصّل كاش</span>
            <span>{order.collected_total ? money(order.collected_total) : '—'}</span>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <p className="mb-2 text-sm font-semibold">الوقت</p>
          <div className="flex flex-col gap-1 text-xs">
            {timeline.length === 0 ? (
              <span className="text-muted">لسه مفيش أحداث</span>
            ) : (
              timeline.map(([label, when]) => (
                <div key={label} className="flex justify-between">
                  <span className="text-muted">{label}</span>
                  <span>{formatDateTime(when)}</span>
                </div>
              ))
            )}
            {order.cancel_reason ? (
              <p className="mt-1 text-[11px] text-muted">سبب الإلغاء: {order.cancel_reason}</p>
            ) : null}
            {order.reject_reason ? (
              <p className="mt-1 text-[11px] text-muted">سبب الرفض: {order.reject_reason}</p>
            ) : null}
            {order.dispute_reason ? (
              <p className="mt-1 text-[11px] text-muted">سبب الاعتراض: {order.dispute_reason}</p>
            ) : null}
          </div>
        </Card>

        <Card>
          <p className="mb-2 text-sm font-semibold">سجل الحالة</p>
          <div className="flex max-h-64 flex-col gap-1 overflow-auto text-[11px]">
            {events.length === 0 ? (
              <span className="text-muted">مفيش سجل</span>
            ) : (
              events.map((event) => (
                <div key={event.id} className="flex justify-between gap-2 border-b border-line pb-1">
                  <span>
                    {ORDER_STATUS[event.status] || event.status}
                    {event.note ? ` — ${event.note}` : ''}
                  </span>
                  <span className="whitespace-nowrap text-muted">{formatDateTime(event.created_at)}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
