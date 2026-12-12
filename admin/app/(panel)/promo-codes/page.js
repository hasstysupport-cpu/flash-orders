import { deletePromoCode, savePromoCode, togglePromoCode } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card, EmptyRow, Table } from '@/components/ui';
import { listPromoCodeShops, listPromoCodes } from '@/lib/data';
import { PROMO_KIND, formatDateTime, money, promoValueLabel } from '@/lib/format';

export const dynamic = 'force-dynamic';

// One row's standing, worked out the same way the app works it out: off, not
// started, finished, used up, or live. The panel says which, so an admin can see
// why a customer's code was refused without opening the app.
function codeState(row) {
  const now = Date.now();
  if (!row.active) return { label: 'مقفول', tone: 'neutral' };
  if (row.starts_at && new Date(row.starts_at).getTime() > now) return { label: 'لسه ما بدأش', tone: 'warn' };
  if (row.ends_at && new Date(row.ends_at).getTime() < now) return { label: 'انتهى', tone: 'danger' };
  if (row.max_uses !== null && row.uses >= row.max_uses) return { label: 'خلص عدده', tone: 'danger' };
  return { label: 'شغال', tone: 'ok' };
}

function windowLabel(row) {
  if (!row.starts_at && !row.ends_at) return 'من غير مدة';
  const from = row.starts_at ? formatDateTime(row.starts_at) : 'من الأول';
  const to = row.ends_at ? formatDateTime(row.ends_at) : 'لحد ما يتقفل';
  return `${from} → ${to}`;
}

const ERRORS = {
  code: 'الكود لازم يكون من ٣ لـ ٢٤ حرف إنجليزي أو رقم، ومن غير مسافات',
  kind: 'اختار نوع الخصم',
  value: 'القيمة لازم تكون أكبر من صفر، والنسبة مش أكتر من ١٠٠',
  min: 'أقل سلة مش ممكن تكون بالسالب',
  uses: 'أقصى عدد استخدامات لازم يكون رقم صحيح أكبر من صفر، أو سيبها فاضية',
  window: 'تاريخ النهاية لازم يكون بعد تاريخ البداية',
  duplicate: 'الكود ده موجود بالفعل — غيّر الاسم أو عدّل الكود القديم',
  save: 'الكود ما اتحفظش، جرب تاني',
};

export default async function PromoCodesPage({ searchParams }) {
  const params = await searchParams;
  const error = String(params?.error || '');
  const [codes, shops] = await Promise.all([listPromoCodes(), listPromoCodeShops()]);
  const live = codes.filter((row) => codeState(row).label === 'شغال').length;
  const used = codes.reduce((sum, row) => sum + Number(row.uses || 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">أكواد الخصم</h1>
        <p className="text-xs text-muted">
          {codes.length} كود، {live} منهم شغال، واتستخدموا {used} مرة — الكود بيتحسب على قيمة الطلب من غير التوصيل
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {ERRORS[error] || 'الكود ما اتحفظش، راجع البيانات وجرب تاني'}
        </div>
      ) : null}

      <Card>
        <p className="mb-3 text-sm font-semibold">ضيف كود</p>
        <form action={savePromoCode} className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <label className="flex flex-col gap-1 text-[11px] text-muted">
            الكود (حروف إنجليزي وأرقام)
            <input
              name="code"
              placeholder="FLASH10"
              required
              dir="ltr"
              pattern="[A-Za-z0-9_-]{3,24}"
              title="من ٣ لـ ٢٤ حرف إنجليزي أو رقم أو - أو _"
              className="uppercase"
            />
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-muted">
            نوع الخصم
            <select name="kind" defaultValue="percent">
              <option value="percent">نسبة من الطلب %</option>
              <option value="amount">مبلغ ثابت بالجنيه</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-muted">
            القيمة (نسبة ١–١٠٠ أو مبلغ بالجنيه)
            <input name="value" type="number" min="0.01" max="100000" step="0.01" defaultValue="10" required />
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-muted">
            أقل قيمة للسلة (جنيه، ٠ = من غير حد)
            <input name="min_order" type="number" min="0" step="0.5" defaultValue="0" />
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-muted">
            أقصى عدد استخدامات (سيبه فاضي = مفتوح)
            <input name="max_uses" type="number" min="1" step="1" placeholder="من غير حد" />
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-muted">
            الكود لمحل معيّن؟
            <select name="provider_id" defaultValue="">
              <option value="">كل المحلات</option>
              {shops.map((shop) => (
                <option key={shop.id} value={shop.id}>
                  {shop.name}
                  {shop.status === 'approved' ? '' : ' (مش مقبول)'}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-muted">
            يبدأ امتى (اختياري)
            <input name="starts_at" type="datetime-local" />
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-muted">
            يخلص امتى (اختياري)
            <input name="ends_at" type="datetime-local" />
          </label>

          <label className="flex flex-col gap-1 text-[11px] text-muted">
            ملاحظة داخلية
            <input name="note" placeholder="مثال: حملة رمضان" />
          </label>

          <div className="flex items-center gap-3 md:col-span-3">
            <label className="flex items-center gap-1 text-xs">
              <input type="checkbox" name="active" defaultChecked className="w-auto" />
              شغال
            </label>
            <SubmitButton>ضيف الكود</SubmitButton>
          </div>
        </form>
        <p className="mt-2 text-[11px] text-muted">
          الخصم بيتحسب على مجموع السلة قبل التوصيل، والتوصيل بيتحسب كامل. الكود اللي لمحل معيّن ما ينفعش على محل تاني،
          والعداد بيزيد لوحده مع كل طلب استخدمه.
        </p>
      </Card>

      <Table head={['الكود', 'الخصم', 'أقل سلة', 'الاستخدام', 'المحل', 'المدة', 'حالة', 'إجراء']}>
        {codes.length === 0 ? (
          <EmptyRow colSpan={8}>مفيش أكواد لسه — أول كود تضيفه من الفورم فوق</EmptyRow>
        ) : (
          codes.map((row) => {
            const state = codeState(row);
            return (
              <tr key={row.id}>
                <td>
                  <div className="font-semibold" dir="ltr">
                    {row.code}
                  </div>
                  {row.note ? <div className="text-[11px] text-muted">{row.note}</div> : null}
                </td>
                <td className="text-xs">
                  {promoValueLabel(row)}
                  <div className="text-[10px] text-muted">{PROMO_KIND[row.kind] || row.kind}</div>
                </td>
                <td className="text-xs">{row.min_order ? money(row.min_order) : 'من غير حد'}</td>
                <td className="text-xs">
                  {row.uses}
                  {row.max_uses !== null ? ` / ${row.max_uses}` : ' مرة'}
                </td>
                <td className="text-xs">{row.providers?.name || 'كل المحلات'}</td>
                <td className="max-w-64 text-[11px] text-muted">{windowLabel(row)}</td>
                <td>
                  <Badge tone={state.tone}>{state.label}</Badge>
                </td>
                <td>
                  <div className="flex items-center gap-2">
                    <form action={togglePromoCode}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="active" value={row.active ? '' : 'on'} />
                      <SubmitButton variant="ghost">{row.active ? 'اقفله' : 'شغّله'}</SubmitButton>
                    </form>
                    <form action={deletePromoCode}>
                      <input type="hidden" name="id" value={row.id} />
                      <SubmitButton variant="danger" confirmText="تمسح الكود ده؟ الطلبات اللي استخدمته مش هتتأثر.">
                        امسح
                      </SubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </Table>

      <p className="text-[11px] text-muted">
        الأكواد اللي اتلغت أو خلص عددها بتفضل في الجدول علشان تشوف استعمالها، لكن التطبيق مش بيعرضها للعميل.
      </p>
    </div>
  );
}
