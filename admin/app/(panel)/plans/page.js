import { savePlan } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Card, EmptyRow, Stat, Table } from '@/components/ui';
import { listPlans, platformEarnings } from '@/lib/data';
import { money } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function PlansPage() {
  const [{ plans, unassigned }, earnings] = await Promise.all([listPlans(), platformEarnings()]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">الاشتراكات والعمولة</h1>
        <p className="text-xs text-muted">
          الطريقتين اللي البائع بيدفع بيهم لفلاش: عمولة على كل طلب، أو اشتراك شهري. فلوس الطلب نفسه بتتقبض كاش وبتفضل
          بين البائع والعميل.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="عمولة الشهر" value={money(Math.round(earnings.commission))} hint={`${earnings.deliveredThisMonth} طلب مكتمل`} />
        <Stat label="اشتراكات ثابتة" value={money(earnings.monthly)} hint="من المتاجر المشتركة شهرياً" />
        <Stat label="متاجر من غير خطة" value={unassigned} hint="بيظهرولها عمولة افتراضية" />
      </div>

      <Table head={['الخطة', 'الكود', 'الدورة', 'السعر والعمولة', 'عدد المتاجر']}>
        {plans.length === 0 ? (
          <EmptyRow colSpan={5}>مفيش خطط</EmptyRow>
        ) : (
          plans.map((plan) => (
            <tr key={plan.id}>
              <td className="font-semibold">{plan.name}</td>
              <td className="text-xs text-muted">{plan.code}</td>
              <td className="text-xs text-muted">{plan.period === 'month' ? 'كل شهر' : 'كل طلب'}</td>
              <td>
                <form action={savePlan} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={plan.id} />
                  <label className="flex items-center gap-1 text-[11px] text-muted">
                    السعر
                    <input
                      name="price"
                      defaultValue={Number(plan.price)}
                      className="w-20 rounded-lg border border-line bg-paper px-2 py-1 text-sm"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-muted">
                    العمولة %
                    <input
                      name="commission_pct"
                      defaultValue={Number(plan.commission_pct)}
                      className="w-16 rounded-lg border border-line bg-paper px-2 py-1 text-sm"
                    />
                  </label>
                  <SubmitButton>حفظ</SubmitButton>
                </form>
              </td>
              <td className="text-xs text-muted">{plan.sellers} متجر</td>
            </tr>
          ))
        )}
      </Table>

      <Card>
        <p className="mb-1 text-sm font-semibold">إزاي الحساب ده بيطلع</p>
        <p className="text-xs leading-6 text-muted">
          العمولة = إجمالي الطلبات المسلّمة الشهر ده × نسبة الخطة. الاشتراك = عدد المتاجر على خطة الاشتراك × سعرها. مفيش
          فلوس بتتحول على فلاش أوتوماتيك: البائع بيدفع، والإدارة بتسجّل.
        </p>
      </Card>
    </div>
  );
}
