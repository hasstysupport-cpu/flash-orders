'use client';

// Two steps, deliberately. The first screen shows what would go and what would
// stay; nothing is deleted from it. The second screen restates the counts and
// needs a typed word before the button unlocks, because this is the only action
// in the panel that cannot be undone.

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const CONFIRM_WORD = 'تصفير';

export default function ResetPanel({ preview }) {
  const router = useRouter();
  const [step, setStep] = useState('preview');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const blocked = preview.liveOrders.length > 0;

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/reset-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: typed }),
      });
      const body = await response.json();
      setResult(body);
      if (!body.ok) setError(body.message || 'التصفير ما اشتغلش');
      else {
        setStep('done');
        router.refresh();
      }
    } catch (failure) {
      setError(String(failure.message || failure));
    } finally {
      setBusy(false);
    }
  }

  if (step === 'done' && result?.ok) {
    const removed = Object.entries(result.deleted).filter(([, row]) => row.count > 0);
    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <p className="text-sm font-bold text-emerald-300">تم التصفير</p>
          <p className="mt-1 text-xs text-emerald-200/80">
            اتشال {result.removed} صف من {removed.length} جدول. المناطق والمعالم والمرشحين والخطط والمستخدمين زي ما هما.
          </p>
          {result.run?.created_at ? (
            <p className="mt-2 text-[11px] text-emerald-200/60">
              السجل: {new Date(result.run.created_at).toLocaleString('ar-EG')} — رقم {String(result.run.id).slice(0, 8)}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-line bg-card p-4">
          <p className="text-sm font-semibold">اللي اتشال فعليًا</p>
          <ul className="mt-2 flex flex-col gap-1 text-xs">
            {Object.entries(result.deleted).map(([table, row]) => (
              <li key={table} className="flex items-center justify-between border-b border-line/60 pb-1 last:border-0">
                <span className="text-muted">{row.label}</span>
                <span className={row.count > 0 ? 'font-bold text-ink' : 'text-muted'}>
                  {row.count > 0 ? row.count : 'صفر (مافيش حاجة)'}
                </span>
              </li>
            ))}
          </ul>
          {result.removed === 0 ? (
            <p className="mt-2 text-[11px] text-muted">التصفير آمن يتكرر: التشغيل التاني مالاقاش حاجة يمسحها.</p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => {
            setStep('preview');
            setResult(null);
            setTyped('');
            router.refresh();
          }}
          className="self-start rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink"
        >
          رجوع للمعاينة
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {blocked ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4">
          <p className="text-sm font-bold text-red-300">مش هينفع نصفر دلوقتي</p>
          <p className="mt-1 text-xs text-red-200/80">
            فيه {preview.liveOrders.length} طلب لسه شغال. التصفير بيتوقف لحد ما الطلب يقفل أو يتلغي، عشان ما نمسحش
            طلب عميل وطيار بيتابعوه دلوقتي.
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-[11px] text-red-200/70">
            {preview.liveOrders.map((order) => (
              <li key={order.id}>
                طلب {String(order.id).slice(0, 8)} — {order.status} — {order.total} جنيه
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-xl border border-line bg-card p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">المعاينة: اللي هيتشال</p>
          <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-300">
            {preview.total} صف
          </span>
        </div>
        <ul className="mt-2 flex flex-col gap-1 text-xs">
          {preview.deleted.map((row) => (
            <li key={row.table} className="flex items-center justify-between border-b border-line/60 pb-1 last:border-0">
              <span className="text-muted">{row.label}</span>
              <span className={row.count > 0 ? 'font-bold text-ink' : 'text-muted'}>{row.count}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-line bg-card p-4">
        <p className="text-sm font-semibold">اللي مش هيتلمس</p>
        <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
          {preview.kept.map((row) => (
            <span key={row.table} className="rounded-full bg-paper px-2 py-0.5 text-muted">
              {row.label} <span className="font-semibold text-ink">{row.count}</span>
            </span>
          ))}
        </div>
      </div>

      {step === 'preview' ? (
        <button
          type="button"
          disabled={blocked}
          onClick={() => setStep('confirm')}
          className="self-start rounded-lg bg-accent px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          التالي: تأكيد الحذف
        </button>
      ) : (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
          <p className="text-sm font-bold text-red-300">خطوة التأكيد</p>
          <p className="mt-1 text-xs text-muted">
            هيتشال {preview.total} صف نهائيًا من {preview.deleted.filter((row) => row.count > 0).length} جدول. مفيش رجوع
            بعد كده. عشان تفتح الزرار اكتب كلمة «{CONFIRM_WORD}».
          </p>
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={CONFIRM_WORD}
            className="mt-3 w-40 rounded-lg border border-line bg-paper px-3 py-1.5 text-sm text-ink"
          />
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              disabled={typed.trim() !== CONFIRM_WORD || busy || blocked}
              onClick={run}
              className="rounded-lg bg-red-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              {busy ? 'بيتصفر...' : 'امسح بيانات التجربة'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('preview');
                setTyped('');
              }}
              className="rounded-lg border border-line bg-card px-3 py-2 text-xs font-semibold text-ink"
            >
              إلغاء
            </button>
          </div>
          {error ? <p className="mt-2 text-xs text-red-300">{error}</p> : null}
        </div>
      )}
    </div>
  );
}
