import Link from 'next/link';

import { setProviderStatus } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, EmptyRow, Table } from '@/components/ui';
import { listProviders } from '@/lib/data';
import { PROVIDER_STATUS, PROVIDER_TYPES, formatDateTime, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

const TYPES = ['', 'shop', 'restaurant', 'craftsman', 'teacher', 'driver'];
const STATUSES = ['', 'pending', 'approved', 'suspended'];

export default async function ProvidersPage({ searchParams }) {
  const params = await searchParams;
  const type = params?.type || '';
  const status = params?.status || '';

  const providers = await listProviders({ type: type || undefined, status: status || undefined });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">مقدمين الخدمة</h1>
        <p className="text-xs text-muted">{providers.length} نتيجة</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TYPES.map((value) => (
          <Link
            key={value || 'all'}
            href={`/providers?type=${value}&status=${status}`}
            className={`rounded-full border px-3 py-1 text-xs ${
              type === value ? 'border-accent bg-accent text-white' : 'border-line bg-card'
            }`}
          >
            {value ? PROVIDER_TYPES[value] : 'كل الأنواع'}
          </Link>
        ))}
        {STATUSES.map((value) => (
          <Link
            key={value || 'all-status'}
            href={`/providers?type=${type}&status=${value}`}
            className={`rounded-full border px-3 py-1 text-xs ${
              status === value ? 'border-accent bg-accentsoft text-accent' : 'border-line bg-card'
            }`}
          >
            {value ? PROVIDER_STATUS[value] : 'كل الحالات'}
          </Link>
        ))}
      </div>

      <Table head={['الاسم', 'النوع', 'المنطقة', 'التقييم', 'الحالة', 'تاريخ', 'إجراءات']}>
        {providers.length === 0 ? (
          <EmptyRow colSpan={7}>مفيش نتائج</EmptyRow>
        ) : (
          providers.map((provider) => (
            <tr key={provider.id}>
              <td>
                <Link href={`/providers/${provider.id}`} className="font-semibold text-accent">
                  {provider.name}
                </Link>
                {provider.is_bot ? <span className="mr-2 text-[10px] text-muted">(بوت)</span> : null}
              </td>
              <td>{PROVIDER_TYPES[provider.type] || provider.type}</td>
              <td>{provider.areas?.name || '—'}</td>
              <td>
                {Number(provider.rating || 0).toFixed(1)} ({provider.rating_count})
              </td>
              <td>
                <Badge tone={statusTone(provider.status)}>{PROVIDER_STATUS[provider.status]}</Badge>
              </td>
              <td className="text-xs text-muted">{formatDateTime(provider.created_at)}</td>
              <td>
                <div className="flex gap-2">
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
                      <SubmitButton variant="danger" confirmText="توقف النشاط ده؟">
                        إيقاف
                      </SubmitButton>
                    </form>
                  ) : null}
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
}
