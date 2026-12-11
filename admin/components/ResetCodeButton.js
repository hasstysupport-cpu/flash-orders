'use client';

import { useActionState } from 'react';

import { issuePasswordReset } from '@/app/actions/admin';

// One-time recovery code. It is shown here and nowhere else: it is not stored
// in the clear and it cannot be read back from the database afterwards.
export default function ResetCodeButton({ phone, disabled }) {
  const [state, action, pending] = useActionState(issuePasswordReset, null);

  if (disabled) {
    return <span className="text-xs text-muted">—</span>;
  }

  return (
    <form action={action} className="flex flex-col items-start gap-1">
      <input type="hidden" name="phone" value={phone} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-line bg-card px-2.5 py-1 text-[11px] font-semibold text-ink disabled:opacity-50"
      >
        {pending ? '...' : 'كود استرجاع'}
      </button>
      {state?.error ? (
        <span className="text-[11px] font-semibold text-red-600">{state.error}</span>
      ) : null}
      {state?.code ? (
        <span className="flex flex-col gap-0.5 rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-ink">
          <span className="font-bold" dir="ltr">
            {state.code}
          </span>
          <span className="text-muted">صالح ٣٠ دقيقة، يظهر مرة واحدة بس</span>
        </span>
      ) : null}
    </form>
  );
}
