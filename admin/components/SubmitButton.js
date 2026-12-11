'use client';

import { useFormStatus } from 'react-dom';

export default function SubmitButton({ children, variant = 'primary', confirmText }) {
  const { pending } = useFormStatus();

  const styles =
    variant === 'danger'
      ? 'bg-red-50 text-red-700 border border-red-200'
      : variant === 'ghost'
        ? 'bg-card text-ink border border-line'
        : 'bg-accent text-white';

  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}
      className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${styles}`}
    >
      {pending ? '...' : children}
    </button>
  );
}
