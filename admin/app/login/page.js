import LoginForm from './LoginForm';

export const metadata = { title: 'دخول الإدارة — فلاش' };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 px-5">
      <div>
        <h1 className="text-2xl font-bold text-accent">فلاش</h1>
        <p className="mt-1 text-sm text-muted">لوحة تحكم فلاش — للمشرفين بس</p>
      </div>

      <div className="rounded-xl border border-line bg-card p-5">
        <LoginForm />
      </div>

      <p className="text-xs text-muted">
        نفس رقم الموبايل والباسورد بتاع التطبيق. الحساب لازم يكون دوره admin.
      </p>
    </main>
  );
}
