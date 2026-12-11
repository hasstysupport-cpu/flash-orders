'use client';

import { useActionState } from 'react';

import { signIn } from '@/app/actions/auth';

const initialState = { error: '' };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">رقم الموبايل</span>
        <input name="phone" inputMode="numeric" maxLength={11} placeholder="01xxxxxxxxx" required />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">الباسورد</span>
        <input name="password" type="password" placeholder="••••••" required />
      </label>

      {state?.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{state.error}</p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? 'بندخلك...' : 'دخول'}
      </button>
    </form>
  );
}
