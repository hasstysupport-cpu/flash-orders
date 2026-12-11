import { deleteCategory, saveCategory } from '@/app/actions/admin';
import SubmitButton from '@/components/SubmitButton';
import { Card, Table } from '@/components/ui';
import { listCategories } from '@/lib/data';

export const dynamic = 'force-dynamic';

const KINDS = {
  shop: 'محلات',
  restaurant: 'مطاعم',
  craft: 'حرف',
  subject: 'مواد دراسية',
};

export default async function CategoriesPage() {
  const categories = await listCategories();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">التصنيفات</h1>
        <p className="text-xs text-muted">{categories.length} تصنيف</p>
      </div>

      <Card>
        <p className="mb-3 text-sm font-semibold">ضيف تصنيف</p>
        <form action={saveCategory} className="grid grid-cols-2 gap-2 md:grid-cols-5">
          <select name="kind" defaultValue="shop">
            {Object.entries(KINDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <input name="name" placeholder="الاسم" required />
          <input name="icon" placeholder="أيقونة" />
          <input name="sort" type="number" defaultValue="10" placeholder="الترتيب" />
          <SubmitButton>ضيف</SubmitButton>
        </form>
      </Card>

      <Table head={['النوع', 'الاسم', 'الأيقونة', 'الترتيب', 'إجراء']}>
        {categories.map((category) => (
          <tr key={category.id}>
            <td className="text-xs text-muted">{KINDS[category.kind] || category.kind}</td>
            <td>{category.name}</td>
            <td className="text-xs text-muted">{category.icon || '—'}</td>
            <td>{category.sort}</td>
            <td>
              <form action={deleteCategory}>
                <input type="hidden" name="id" value={category.id} />
                <SubmitButton variant="danger" confirmText="تمسح التصنيف ده؟">
                  امسح
                </SubmitButton>
              </form>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
