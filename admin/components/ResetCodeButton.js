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
        /* Pale panel, so the digits are given their own dark colour: the
           theme's ink is near-white and vanished on amber-50. */
        <span className="flex flex-col items-start gap-0.5 rounded-lg bg-amber-50 px-2.5 py-1.5">
          <span className="text-base font-bold tracking-[0.3em] text-[#1b1b1b]" dir="ltr">
            {state.code}
          </span>
          <span className="text-[11px] text-[#6b6257]">صالح ٣٠ دقيقة، يظهر مرة واحدة بس</span>
        </span>
      ) : null}
    </form>
  );
}
