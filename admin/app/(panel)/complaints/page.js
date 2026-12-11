import Link from 'next/link';

import { assignComplaint, closeComplaint, replyToComplaint, saveComplaintNote, setComplaintStatus } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, EmptyRow, Table } from '@/components/ui';
import { listAdmins, listComplaints } from '@/lib/data';
import { COMPLAINT_STATUS, ROLE_LABELS, formatDateTime, screenLabel, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: '', label: 'الكل' },
  { value: 'open', label: 'مفتوحة' },
  { value: 'fixing', label: 'جاري الإصلاح' },
  { value: 'closed', label: 'اتقفلت' },
];

export default async function ComplaintsPage({ searchParams }) {
  const params = await searchParams;
  const status = FILTERS.some((item) => item.value && item.value === params?.status) ? params.status : '';
  const [complaints, admins] = await Promise.all([listComplaints(status), listAdmins()]);

  const open = complaints.filter((row) => row.status === 'open').length;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">الشكاوى</h1>
        <p className="text-xs text-muted">
          شكاوى العملاء والمحلات والطيارين من جوّه التطبيق — {complaints.length} تذكرة، منها {open} مفتوحة
        </p>
      </div>

      <div className="flex gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={filter.value ? `/complaints?status=${filter.value}` : '/complaints'}
            className={`rounded-full border px-3 py-1 text-xs ${
              status === filter.value ? 'border-accent bg-accent text-white' : 'border-line text-muted'
            }`}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <Table head={['مين', 'الشاشة', 'النوع', 'إيه اللي حصل', 'صورة', 'الحالة', 'التاريخ', 'إجراء']}>
        {complaints.length === 0 ? (
          <EmptyRow colSpan={8}>مفيش شكاوى في الفلتر ده</EmptyRow>
        ) : (
          complaints.map((row) => (
            <tr key={row.id}>
              <td>
                <div className="text-xs font-semibold">{row.profiles?.full_name || '—'}</div>
                <div className="text-[11px] text-muted">
                  {ROLE_LABELS[row.profiles?.role || row.role] || row.role} · {row.profiles?.phone || ''}
                </div>
              </td>
              <td className="text-xs text-muted">{screenLabel(row.screen)}</td>
              <td className="text-xs">{row.category || '—'}</td>
              <td className="max-w-96 text-xs">
                {/* what the person actually wrote, readable before anything else */}
                <div className="whitespace-pre-wrap rounded-lg bg-card px-2 py-1 text-[12px] leading-5">{row.body}</div>

                {row.admin_reply ? (
                  <div className="mt-1 rounded-lg border border-line px-2 py-1 text-[11px]">
                    <span className="text-muted">رد الفريق: </span>
                    {row.admin_reply}
                  </div>
                ) : null}

                {row.close_reason ? (
                  <div className="mt-1 text-[11px] text-muted">سبب الإغلاق: {row.close_reason}</div>
                ) : null}

                <form action={replyToComplaint} className="mt-2 flex flex-col gap-1">
                  <input type="hidden" name="id" value={row.id} />
                  <input
                    name="reply"
                    placeholder="ردك للعميل"
                    className="w-full rounded border border-line px-2 py-1.5 text-[11px]"
                  />
                  <SubmitButton>رد على العميل</SubmitButton>
                </form>

                <form action={saveComplaintNote} className="mt-1 flex gap-1">
                  <input type="hidden" name="id" value={row.id} />
                  <input
                    name="note"
                    defaultValue={row.admin_note || ''}
                    placeholder="ملاحظة داخلية للإصلاح"
                    className="w-full rounded border border-line px-2 py-1.5 text-[11px]"
                  />
                  <SubmitButton variant="ghost">حفظ الملاحظة</SubmitButton>
                </form>
              </td>
              <td>
                {row.photo_url ? (
                  <a href={row.photo_url} target="_blank" rel="noreferrer" className="text-xs text-accent underline">
                    الصورة
                  </a>
                ) : (
                  <span className="text-xs text-muted">—</span>
                )}
              </td>
              <td>
                <Badge tone={statusTone(row.status)}>{COMPLAINT_STATUS[row.status] || row.status}</Badge>
              </td>
              <td className="text-xs text-muted">{formatDateTime(row.created_at)}</td>
              <td>
                <div className="flex flex-col gap-1">
                  <form action={assignComplaint} className="flex gap-1">
                    <input type="hidden" name="id" value={row.id} />
                    <select
                      name="assigned_to"
                      defaultValue={row.assigned_to || ''}
                      className="w-28 rounded border border-line px-1 py-1 text-[11px]"
                    >
                      <option value="">مسند لـ…</option>
                      {admins.map((admin) => (
                        <option key={admin.id} value={admin.id}>
                          {admin.full_name || admin.phone}
                        </option>
                      ))}
                    </select>
                    <SubmitButton variant="ghost">حفظ</SubmitButton>
                  </form>
                  {row.status !== 'fixing' ? (
                    <form action={setComplaintStatus}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="status" value="fixing" />
                      <SubmitButton variant="ghost">جاري الإصلاح</SubmitButton>
                    </form>
                  ) : null}
                  {row.status !== 'closed' ? (
                    <form action={closeComplaint} className="flex flex-col gap-1">
                      <input type="hidden" name="id" value={row.id} />
                      <input
                        name="close_reason"
                        placeholder="سبب الإغلاق"
                        className="w-full rounded border border-line px-2 py-1.5 text-[11px]"
                      />
                      <SubmitButton confirmText="تقفل الشكوى دي؟">اتصلحت واتقفلت</SubmitButton>
                    </form>
                  ) : (
                    <form action={setComplaintStatus}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="status" value="open" />
                      <SubmitButton variant="ghost">إعادة فتح</SubmitButton>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
}
