import { deleteArea, saveArea } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card, Table } from '@/components/ui';
import { listAreas } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function AreasPage() {
  const areas = await listAreas();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">المناطق</h1>
        <p className="text-xs text-muted">{areas.length} منطقة — التوصيل بيتحدد حسب المنطقة</p>
      </div>

      <Card>
        <p className="mb-3 text-sm font-semibold">ضيف منطقة</p>
        <form action={saveArea} className="grid grid-cols-2 gap-2 md:grid-cols-6">
          <input name="name" placeholder="الاسم" required />
          <input name="parent" placeholder="تابعة لـ" />
          <input name="zone" type="number" min="1" max="3" defaultValue="2" placeholder="المنطقة" />
          <input name="lat" type="number" step="0.000001" placeholder="lat" required />
          <input name="lng" type="number" step="0.000001" placeholder="lng" required />
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-xs">
              <input type="checkbox" name="active" defaultChecked className="w-auto" />
              نشطة
            </label>
            <SubmitButton>ضيف</SubmitButton>
          </div>
        </form>
      </Card>

      <Table head={['الاسم', 'التابعة', 'المنطقة', 'الإحداثيات', 'حالة', 'إجراء']}>
        {areas.map((area) => (
          <tr key={area.id}>
            <td>{area.name}</td>
            <td className="text-xs text-muted">{area.parent || '—'}</td>
            <td>{area.zone}</td>
            <td dir="ltr" className="text-xs text-muted">
              {Number(area.lat).toFixed(4)}, {Number(area.lng).toFixed(4)}
            </td>
            <td>
              <Badge tone={area.active ? 'ok' : 'neutral'}>{area.active ? 'نشطة' : 'مقفولة'}</Badge>
            </td>
            <td>
              <div className="flex items-center gap-2">
                <form action={saveArea}>
                  <input type="hidden" name="id" value={area.id} />
                  <input type="hidden" name="name" value={area.name} />
                  <input type="hidden" name="parent" value={area.parent || ''} />
                  <input type="hidden" name="zone" value={area.zone} />
                  <input type="hidden" name="lat" value={area.lat} />
                  <input type="hidden" name="lng" value={area.lng} />
                  <input type="hidden" name="active" value={area.active ? '' : 'on'} />
                  <SubmitButton variant="ghost">{area.active ? 'اقفلها' : 'افتحها'}</SubmitButton>
                </form>
                <form action={deleteArea}>
                  <input type="hidden" name="id" value={area.id} />
                  <SubmitButton variant="danger" confirmText="تمسح المنطقة دي؟">
                    امسح
                  </SubmitButton>
                </form>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
