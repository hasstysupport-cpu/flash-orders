import Link from 'next/link';
import { notFound } from 'next/navigation';

import { reviewDriver } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card } from '@/components/ui';
import { getDriverApplication } from '@/lib/data';
import { PROVIDER_STATUS, formatDateTime, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

const VEHICLES = { car: 'عربية', tuktuk: 'توك توك' };

// A complete application carries all four. Three of them are the documents he
// named for verification (selfie, ID card, vehicle papers); the vehicle photo is
// the one the customer is allowed to see. The panel says which are missing
// instead of implying a half-submitted application is complete.
const REQUIRED = [
  { key: 'selfie', label: 'الصورة الشخصية' },
  { key: 'id_card', label: 'بطاقة الرقم القومي' },
  { key: 'papers', label: 'أوراق المركبة' },
  { key: 'vehicle', label: 'صورة المركبة' },
];

function Photo({ item }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-line bg-raised">
      <div className="flex h-56 items-center justify-center bg-black sm:h-44">
        {item.url ? (
          <a href={item.url} target="_blank" rel="noreferrer" className="block h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.url} alt={item.label} className="h-full w-full object-contain" />
          </a>
        ) : (
          <span className="px-3 text-center text-[11px] text-faint">مفيش صورة مرفوعة</span>
        )}
      </div>
      <figcaption className="px-2 py-2">
        <p className="text-[11px] font-semibold text-ink">{item.label}</p>
        {item.hint ? <p className="text-[10px] text-muted">{item.hint}</p> : null}
      </figcaption>
    </figure>
  );
}

export default async function DriverReviewPage({ params }) {
  const { id } = await params;
  const application = await getDriverApplication(id);

  if (!application) notFound();

  const { provider, idNumber, submittedAt, documents, customerPhotos } = application;
  const uploaded = documents.filter((item) => item.url).length;
  const missing = REQUIRED.filter((item) => !documents.find((doc) => doc.key === item.key)?.url);
  const decided = provider.status === 'approved' || provider.status === 'rejected';

  return (
    <div className="flex flex-col gap-4">
      <Link href="/couriers" className="text-xs text-accent">
        ← رجوع للطيارين
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{provider.full_name || provider.name}</h1>
              <Badge tone={statusTone(provider.status)}>{PROVIDER_STATUS[provider.status] || provider.status}</Badge>
            </div>
            <p className="mt-1 text-xs text-muted">
              {VEHICLES[provider.vehicle_type] || provider.vehicle_type || 'مركبة مش محددة'}
              {provider.plate ? ` · لوحة ${provider.plate}` : ''}
              {provider.areas?.name ? ` · ${provider.areas.name}` : ''}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              اشتغل باسم: {provider.name} · اتسجل {formatDateTime(provider.created_at)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {provider.phone ? (
              <a
                href={`tel:${provider.phone}`}
                dir="ltr"
                className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-[#0A0A0B]"
              >
                {provider.phone}
              </a>
            ) : (
              <span className="text-xs text-red-500">مفيش رقم</span>
            )}
            <p className="text-[11px] text-muted">
              {submittedAt ? `المستندات وصلت ${formatDateTime(submittedAt)}` : 'لسه مفيش مستندات مرفوعة'}
            </p>
          </div>
        </div>

        {provider.status === 'rejected' && provider.reject_reason ? (
          <p className="mt-3 rounded-lg bg-[var(--flash-danger-soft)] px-3 py-2 text-[11px] text-danger">
            مرفوض: {provider.reject_reason}
          </p>
        ) : null}
      </Card>

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold">المستندات اللي بعتها</p>
          <p className="text-[11px] text-muted">{uploaded} من 4 مرفوعين</p>
        </div>

        {missing.length ? (
          <p className="mb-2 rounded-lg bg-[var(--flash-warning-soft)] px-3 py-2 text-[11px] text-warning">
            الطلب ناقص: {missing.map((item) => item.label).join('، ')}.
            {missing.some((item) => item.key === 'papers')
              ? ' التطبيق لسه بيبعت السيلفي والبطاقة وصورة المركبة، وأوراق المركبة مش بتتبعت منه دلوقتي.'
              : ''}
          </p>
        ) : null}

        {uploaded === 0 ? (
          <p className="rounded-lg bg-raised px-3 py-3 text-[11px] text-muted">
            الطيار ده اتسجل قبل ما نطلب الصور، فمفيش مستندات للمراجعة. لو عايزه يرفعها، ارفض الطلب بسبب واضح
            وهو يقدر يبعت تاني من التطبيق.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {documents.map((item) => (
              <Photo key={item.key} item={item} />
            ))}
          </div>
        )}

        <div className="mt-3 rounded-lg border border-line bg-raised px-3 py-2">
          <p className="text-[11px] text-muted">الرقم القومي</p>
          <p dir="ltr" className="mt-1 font-mono text-sm tracking-wider text-ink">
            {idNumber || '—'}
          </p>
          <p className="mt-1 text-[10px] text-faint">
            مخزّن مشفّر، وبيتفك بس لجلسة إدارة — وكل فتح بيتسجل في سجل الإدارة.
          </p>
        </div>
      </Card>

      <Card>
        <p className="mb-2 text-sm font-semibold">اللي العميل بيشوفه</p>
        <p className="mb-2 text-[11px] text-muted">
          صورته وصورة المركبة بس. البطاقة والأوراق والرقم القومي مش بيوصلوا للتطبيق خالص.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {customerPhotos.map((item) => (
            <Photo key={item.key} item={item} />
          ))}
        </div>
      </Card>

      <Card>
        <p className="mb-2 text-sm font-semibold">{decided ? 'تغيير القرار' : 'القرار'}</p>
        <div className="flex flex-wrap items-start gap-3">
          <form action={reviewDriver}>
            <input type="hidden" name="id" value={provider.id} />
            <input type="hidden" name="decision" value="approved" />
            <SubmitButton>
              {provider.status === 'approved' ? 'معتمد بالفعل' : 'اعتماد الطيار'}
            </SubmitButton>
          </form>

          <form action={reviewDriver} className="flex flex-1 flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={provider.id} />
            <input type="hidden" name="decision" value="rejected" />
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[11px] text-muted">
              سبب الرفض (لازم)
              <input
                name="reason"
                required
                placeholder="مثال: صورة البطاقة مش واضحة، أو الرقم القومي مش مطابق"
                className="rounded-lg border border-line bg-card px-2 py-1.5 text-xs text-ink"
              />
            </label>
            <SubmitButton variant="danger" confirmText="ترفض الطلب ده؟ الطيار هيشوف السبب في التطبيق.">
              رفض الطلب
            </SubmitButton>
          </form>
        </div>

        <p className="mt-3 text-[10px] text-faint">
          الاعتماد بيفتح له لوحة الطيار ويخليه يستلم طلبات. القرار بيتسجل باسمك في سجل الإدارة.
        </p>
      </Card>
    </div>
  );
}
