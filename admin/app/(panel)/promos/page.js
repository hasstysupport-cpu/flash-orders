import { deletePromo, savePromo } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card, Table } from '@/components/ui';
import { listPromos, listPromoTargets } from '@/lib/data';

export const dynamic = 'force-dynamic';

const TYPE_LABEL = {
  screen: 'شاشة في التطبيق',
  provider: 'مقدم خدمة',
  category: 'تصنيف',
};

const ICONS = [
  'pricetag-outline',
  'bicycle-outline',
  'car-sport-outline',
  'car-outline',
  'basket-outline',
  'fast-food-outline',
  'construct-outline',
  'school-outline',
  'medkit-outline',
  'flame-outline',
];

function targetLabel(promo, providers, categories) {
  if (promo.target_type === 'provider') {
    const found = providers.find((row) => row.id === promo.target_id);
    return found ? `مقدم خدمة: ${found.name}` : 'مقدم خدمة محذوف';
  }
  if (promo.target_type === 'category') {
    const found = categories.find((row) => row.id === promo.target_id);
    return found ? `تصنيف: ${found.name}` : 'تصنيف محذوف';
  }
  return promo.target_path || '—';
}

export default async function PromosPage() {
  const [promos, targets] = await Promise.all([listPromos(), listPromoTargets()]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">البانرات والعروض</h1>
        <p className="text-xs text-muted">
          {promos.length} بانر — البانر بيظهر في أول الرئيسية وفي تاب العروض، وتقدر تحط صورة وتحدد يفتح فين
        </p>
      </div>

      <Card>
        <p className="mb-3 text-sm font-semibold">ضيف بانر</p>
        <form action={savePromo} className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <input name="title" placeholder="العنوان (مطلوب)" required />
          <input name="subtitle" placeholder="سطر تحت العنوان" />
          <input name="kicker" placeholder="التاج الصغير (مثال: أول أوردر)" />
          <div className="flex items-center gap-2">
            <input name="bg_color" type="color" defaultValue="#0F766E" className="h-10 w-14" />
            <select name="icon" defaultValue="pricetag-outline" className="flex-1">
              {ICONS.map((icon) => (
                <option key={icon} value={icon}>
                  {icon}
                </option>
              ))}
            </select>
          </div>

          <label className="flex flex-col gap-1 text-xs">
            صورة البانر (اختياري — من غيرها بيترسم بلون وأيقونة)
            <input name="image" type="file" accept="image/*" className="text-xs" />
          </label>

          <div className="flex flex-col gap-2">
            <select name="target_type" defaultValue="screen" className="w-full">
              <option value="screen">يفتح شاشة في التطبيق</option>
              <option value="provider">يفتح مقدم خدمة</option>
              <option value="category">يفتح تصنيف</option>
            </select>
            <input name="target_path" placeholder="مسار الشاشة، مثال: /search?type=restaurant" dir="ltr" />
            <select name="target_id" defaultValue="" className="w-full">
              <option value="">— اختار مقدم خدمة أو تصنيف —</option>
              <optgroup label="مقدمين الخدمة">
                {targets.providers.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="التصنيفات">
                {targets.categories.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <input name="sort" type="number" defaultValue={promos.length + 1} placeholder="الترتيب" className="w-24" />
            <label className="flex items-center gap-1 text-xs">
              <input type="checkbox" name="active" defaultChecked className="w-auto" />
              ظاهر
            </label>
            <SubmitButton>ضيف</SubmitButton>
          </div>
        </form>
        <p className="mt-2 text-[11px] text-muted">
          لو اخترت شاشة اكتب المسار، ولو اخترت مقدم خدمة أو تصنيف اختار من القايمة وسيب المسار فاضي.
        </p>
      </Card>

      <Table head={['الصورة', 'العنوان', 'يفتح فين', 'الترتيب', 'حالة', 'إجراء']}>
        {promos.map((promo) => (
          <tr key={promo.id}>
            <td>
              {promo.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={promo.image_url} alt="" className="h-10 w-16 rounded object-cover" />
              ) : (
                <div
                  className="h-10 w-16 rounded"
                  style={{ backgroundColor: promo.bg_color || '#0F766E' }}
                  title={promo.icon || ''}
                />
              )}
            </td>
            <td>
              <div className="font-semibold">{promo.title}</div>
              <div className="text-[11px] text-muted">{promo.subtitle || '—'}</div>
            </td>
            <td className="text-xs text-muted" dir="auto">
              <div>{TYPE_LABEL[promo.target_type] || promo.target_type}</div>
              <div className="text-[11px]">{targetLabel(promo, targets.providers, targets.categories)}</div>
            </td>
            <td>{promo.sort}</td>
            <td>
              <Badge tone={promo.active ? 'ok' : 'neutral'}>{promo.active ? 'ظاهر' : 'مقفول'}</Badge>
            </td>
            <td>
              <div className="flex items-center gap-2">
                <form action={savePromo}>
                  <input type="hidden" name="id" value={promo.id} />
                  <input type="hidden" name="title" value={promo.title} />
                  <input type="hidden" name="subtitle" value={promo.subtitle || ''} />
                  <input type="hidden" name="kicker" value={promo.kicker || ''} />
                  <input type="hidden" name="image_url" value={promo.image_url || ''} />
                  <input type="hidden" name="icon" value={promo.icon || 'pricetag-outline'} />
                  <input type="hidden" name="bg_color" value={promo.bg_color || '#0F766E'} />
                  <input type="hidden" name="target_type" value={promo.target_type} />
                  <input type="hidden" name="target_id" value={promo.target_id || ''} />
                  <input type="hidden" name="target_path" value={promo.target_path || ''} />
                  <input type="hidden" name="sort" value={promo.sort} />
                  <input type="hidden" name="active" value={promo.active ? '' : 'on'} />
                  <SubmitButton variant="ghost">{promo.active ? 'اقفله' : 'ظهره'}</SubmitButton>
                </form>
                <form action={deletePromo}>
                  <input type="hidden" name="id" value={promo.id} />
                  <SubmitButton variant="danger" confirmText="تمسح البانر ده؟">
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
