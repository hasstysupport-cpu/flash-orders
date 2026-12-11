import Link from 'next/link';
import { notFound } from 'next/navigation';

import { setProviderStatus } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card, EmptyRow, Table } from '@/components/ui';
import { getProviderDetail } from '@/lib/data';
import {
  ORDER_STATUS,
  PROVIDER_STATUS,
  PROVIDER_TYPES,
  formatDateTime,
  money,
  statusTone,
} from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ProviderDetailPage({ params }) {
  const { id } = await params;
  const detail = await getProviderDetail(id);

  if (!detail) notFound();

  const { provider, listings, orders } = detail;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/providers" className="text-xs text-accent">
        ← رجوع للقائمة
      </Link>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold">{provider.name}</h1>
            <p className="text-xs text-muted">
              {PROVIDER_TYPES[provider.type]} · {provider.areas?.name || 'بدون منطقة'} ·{' '}
              {provider.categories?.name || 'بدون تصنيف'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={statusTone(provider.status)}>{PROVIDER_STATUS[provider.status]}</Badge>
            {provider.status !== 'approved' ? (
              <form action={setProviderStatus}>
                <input type="hidden" name="id" value={provider.id} />
                <input type="hidden" name="status" value="approved" />
                <SubmitButton>موافقة</SubmitButton>
              </form>
            ) : null}
            {provider.status !== 'suspended' ? (
              <form action={setProviderStatus}>
                <input type="hidden" name="id" value={provider.id} />
                <input type="hidden" name="status" value="suspended" />
                <SubmitButton variant="danger">إيقاف</SubmitButton>
              </form>
            ) : null}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-muted md:grid-cols-4">
          <p>التقييم: {Number(provider.rating || 0).toFixed(1)} ({provider.rating_count})</p>
          <p>مفتوح: {provider.is_open ? 'أيوه' : 'لأ'}</p>
          <p>تليفون: {provider.phone || '—'}</p>
          <p>اتعمل: {formatDateTime(provider.created_at)}</p>
        </div>

        {provider.bio ? <p className="mt-3 text-sm text-muted">{provider.bio}</p> : null}
      </Card>

      <div>
        <h2 className="mb-2 text-sm font-semibold">المنتجات ({listings.length})</h2>
        <Table head={['الاسم', 'النوع', 'السعر', 'متاح']}>
          {listings.length === 0 ? (
            <EmptyRow colSpan={4}>مفيش منتجات</EmptyRow>
          ) : (
            listings.map((listing) => (
              <tr key={listing.id}>
                <td>{listing.title}</td>
                <td className="text-xs text-muted">{listing.kind}</td>
                <td>{money(listing.price)}</td>
                <td>{listing.available ? 'أيوه' : 'لأ'}</td>
              </tr>
            ))
          )}
        </Table>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold">آخر الطلبات</h2>
        <Table head={['التاريخ', 'الحالة', 'الإجمالي']}>
          {orders.length === 0 ? (
            <EmptyRow colSpan={3}>مفيش طلبات</EmptyRow>
          ) : (
            orders.map((order) => (
              <tr key={order.id}>
                <td className="text-xs text-muted">{formatDateTime(order.created_at)}</td>
                <td>
                  <Badge tone={statusTone(order.status)}>{ORDER_STATUS[order.status]}</Badge>
                </td>
                <td>{money(order.total)}</td>
              </tr>
            ))
          )}
        </Table>
      </div>
    </div>
  );
}
