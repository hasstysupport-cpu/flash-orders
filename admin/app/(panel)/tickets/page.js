import Link from 'next/link';

import { setRideReportStatus } from '@/app/actions/ride-support';
import SubmitButton from '@/components/SubmitButton';
import { Badge, EmptyRow, Table } from '@/components/ui';
import { listRideSupportReports, rideSupportReportCounts } from '@/lib/data';
import { RIDE_REPORT_CATEGORY, RIDE_REPORT_STATUS, formatDateTime, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: '', label: 'الكل' },
  { value: 'open', label: 'وصلنا' },
  { value: 'fixing', label: 'بنشتغل عليه' },
  { value: 'closed', label: 'اتحل' },
];

// What the next step is from where the ticket stands now.
const NEXT = {
  open: [
    { value: 'fixing', label: 'بنشتغل عليه' },
    { value: 'closed', label: 'اتحل' },
  ],
  fixing: [{ value: 'closed', label: 'اتحل' }],
  closed: [{ value: 'open', label: 'رجّعه' }],
};

export default async function RideTicketsPage({ searchParams }) {
  const params = await searchParams;
  const status = FILTERS.some((item) => item.value && item.value === params?.status) ? params.status : '';
  const [tickets, counts] = await Promise.all([listRideSupportReports(status), rideSupportReportCounts()]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">بلاغات المشاوير</h1>
        <p className="text-xs text-muted">
          اللي العملاء والسواقين بيبعتوه من تطبيق المشاوير — {counts.open} جديد، {counts.fixing} شغال عليه،{' '}
          {counts.closed} اتحل. الحالة بتظهر لصاحب البلاغ في التطبيق.
        </p>
        <div className="mt-2 flex gap-2">
          {FILTERS.map((filter) => (
            <Link
              key={filter.label}
              href={filter.value ? `/tickets?status=${filter.value}` : '/tickets'}
              className={`rounded-lg border border-line px-2 py-1 text-[11px] ${
                status === filter.value ? 'bg-accent text-white' : 'bg-card text-muted'
              }`}
            >
              {filter.label}
            </Link>
          ))}
        </div>
      </div>

      <Table head={['الحالة', 'صاحب البلاغ', 'النوع', 'الكلام', 'ملاحظة للعميل', 'التاريخ']}>
        {tickets.length === 0 ? (
          <EmptyRow colSpan={6}>مفيش بلاغات</EmptyRow>
        ) : (
          tickets.map((ticket) => (
            <tr key={ticket.id}>
              <td>
                <Badge tone={statusTone(ticket.status)}>{RIDE_REPORT_STATUS[ticket.status] || ticket.status}</Badge>
                <form action={setRideReportStatus} className="mt-2 flex flex-col gap-1">
                  <input type="hidden" name="id" value={ticket.id} />
                  <input
                    name="note"
                    defaultValue={ticket.status_note || ''}
                    placeholder="ملاحظة تظهر له"
                    className="w-40 rounded border border-line px-2 py-1 text-[11px]"
                  />
                  <div className="flex gap-1">
                    {(NEXT[ticket.status] || NEXT.open).map((step) => (
                      <span key={step.value}>
                        <input type="hidden" name="status" value={step.value} />
                        <SubmitButton>{step.label}</SubmitButton>
                      </span>
                    ))}
                  </div>
                </form>
              </td>
              <td className="text-xs">
                <div className="font-semibold">{ticket.person?.full_name || '—'}</div>
                <div className="text-[11px] text-muted">{ticket.person?.phone || ''}</div>
                <div className="text-[11px] text-muted">{ticket.role === 'driver' ? 'سواق' : 'عميل'}</div>
              </td>
              <td className="text-xs text-muted">{RIDE_REPORT_CATEGORY[ticket.category] || ticket.category}</td>
              <td className="max-w-72 text-xs">
                {ticket.message}
                {ticket.ride_id ? (
                  <div className="mt-1 text-[10px] text-muted">مشوار {ticket.ride_id.slice(0, 8)}</div>
                ) : null}
              </td>
              <td className="max-w-48 text-xs text-muted">{ticket.status_note || '—'}</td>
              <td className="text-xs text-muted">{formatDateTime(ticket.created_at)}</td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
}
