import ResetCodeButton from '@/components/ResetCodeButton';
import { Badge, EmptyRow, Table } from '@/components/ui';
import { listUsers } from '@/lib/data';
import { formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const users = await listUsers();
  const humans = users.filter((user) => !user.is_bot).length;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">المستخدمين</h1>
        <p className="text-xs text-muted">
          {users.length} حساب — {humans} حقيقي و{users.length - humans} بوت
        </p>
      </div>

      <Table head={['الاسم', 'الموبايل', 'الدور', 'نوع', 'تاريخ', 'استرجاع']}>
        {users.length === 0 ? (
          <EmptyRow colSpan={6}>مفيش مستخدمين</EmptyRow>
        ) : (
          users.map((user) => (
            <tr key={user.id}>
              <td>{user.full_name || 'بدون اسم'}</td>
              <td dir="ltr" className="text-xs">
                {user.phone || '—'}
              </td>
              <td>
                <Badge tone={user.role === 'admin' ? 'accent' : 'neutral'}>
                  {user.role === 'admin' ? 'مشرف' : 'عميل'}
                </Badge>
              </td>
              <td className="text-xs text-muted">{user.is_bot ? 'بوت' : 'حقيقي'}</td>
              <td className="text-xs text-muted">{formatDateTime(user.created_at)}</td>
              <td>
                <ResetCodeButton
                  phone={user.phone || ''}
                  disabled={!user.phone || user.role === 'admin' || user.is_bot}
                />
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
}
