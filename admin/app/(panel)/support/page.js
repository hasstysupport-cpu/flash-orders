import { replyToSupportTicket, setTicketStatus } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, EmptyRow, Table } from '@/components/ui';
import { listSupportMessages, listSupportTickets } from '@/lib/data';
import { ROLE_LABELS, TICKET_STATUS, formatDateTime, statusTone } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function SupportPage() {
  const tickets = await listSupportTickets();
  const messages = await listSupportMessages(tickets.map((ticket) => ticket.id));

  const byTicket = messages.reduce((map, message) => {
    map[message.ticket_id] = [...(map[message.ticket_id] || []), message];
    return map;
  }, {});

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">الدعم</h1>
        <p className="text-xs text-muted">
          محادثات الدعم من التطبيق — {tickets.length} تذكرة. الشكاوى في تبويب لوحدها.
        </p>
      </div>

      <Table head={['مين', 'الموضوع', 'المحادثة', 'الحالة', 'آخر حركة', 'إجراء']}>
        {tickets.length === 0 ? (
          <EmptyRow colSpan={6}>مفيش تذاكر دعم</EmptyRow>
        ) : (
          tickets.map((ticket) => {
            const thread = byTicket[ticket.id] || [];
            return (
              <tr key={ticket.id}>
                <td>
                  <div className="text-xs font-semibold">{ticket.profiles?.full_name || '—'}</div>
                  <div className="text-[11px] text-muted">
                    {ROLE_LABELS[ticket.profiles?.role] || '—'} · {ticket.profiles?.phone || ''}
                  </div>
                </td>
                <td className="text-xs">{ticket.subject}</td>
                <td className="max-w-96">
                  <div className="flex max-h-56 flex-col gap-1 overflow-auto">
                    {thread.length === 0 ? (
                      <span className="text-[11px] text-muted">مفيش رسائل</span>
                    ) : (
                      thread.map((message) => (
                        <div
                          key={message.id}
                          className={`rounded-lg px-2 py-1 text-[11px] ${
                            message.sender_role === 'admin' ? 'bg-card border border-line text-ink' : 'bg-card border border-line'
                          }`}
                        >
                          <span className="text-muted">
                            {message.sender_role === 'admin' ? 'الفريق' : 'العميل'} · {formatDateTime(message.created_at)}
                          </span>
                          <div className="whitespace-pre-wrap">{message.body}</div>
                          {message.photo_url ? (
                            <a href={message.photo_url} target="_blank" rel="noreferrer" className="text-accent underline">
                              صورة مرفقة
                            </a>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                  <form action={replyToSupportTicket} className="mt-2 flex gap-1">
                    <input type="hidden" name="ticket_id" value={ticket.id} />
                    <input
                      name="body"
                      placeholder="ردك…"
                      className="w-48 rounded border border-line px-2 py-1 text-[11px]"
                    />
                    <SubmitButton>رد</SubmitButton>
                  </form>
                </td>
                <td>
                  <Badge tone={statusTone(ticket.status)}>{TICKET_STATUS[ticket.status] || ticket.status}</Badge>
                </td>
                <td className="text-xs text-muted">{formatDateTime(ticket.updated_at)}</td>
                <td>
                  <div className="flex flex-col gap-1">
                    {ticket.status !== 'closed' ? (
                      <form action={setTicketStatus}>
                        <input type="hidden" name="ticket_id" value={ticket.id} />
                        <input type="hidden" name="status" value="closed" />
                        <SubmitButton variant="ghost">اقفل التذكرة</SubmitButton>
                      </form>
                    ) : (
                      <form action={setTicketStatus}>
                        <input type="hidden" name="ticket_id" value={ticket.id} />
                        <input type="hidden" name="status" value="open" />
                        <SubmitButton variant="ghost">إعادة فتح</SubmitButton>
                      </form>
                    )}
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
