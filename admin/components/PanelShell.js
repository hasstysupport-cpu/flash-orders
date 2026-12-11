'use client';

// Phone-first shell for the panel: a sticky top bar with a menu button, the
// navigation in a drawer that slides in from the start side (the right in RTL),
// and the content in a flex child that is allowed to shrink. Without min-w-0 on
// the content column the whole page grows to the widest table and a phone gets
// a zoomed-out desktop layout, which is what we are fixing here.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function PanelShell({ links, profile, signOut, children }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the drawer whenever the route changes, so a tap on a link does not
  // leave it covering the page it just opened.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const current = (href) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-card/95 px-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="القائمة"
          aria-expanded={open}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-ink"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-accent">فلاش</p>
          <p className="truncate text-[11px] text-muted">لوحة التحكم</p>
        </div>
      </header>

      {open ? (
        <button
          type="button"
          aria-label="إغلاق القائمة"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      ) : null}

      <div className="lg:flex">
        <aside
          className={`fixed inset-y-0 start-0 z-50 w-72 max-w-[85vw] overflow-y-auto border-e border-line bg-card p-4 transition-transform duration-200 lg:static lg:z-auto lg:w-60 lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:transition-none ${
            open ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-lg font-bold text-accent">فلاش</p>
              <p className="text-xs text-muted">لوحة التحكم</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink lg:hidden"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <nav className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current(link.href) ? 'page' : undefined}
                className={`flex min-h-11 items-center rounded-lg px-3 text-sm ${
                  current(link.href) ? 'bg-accentsoft font-semibold text-accent' : 'text-ink hover:bg-paper'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-6 border-t border-line pt-4">
            <p className="text-xs font-semibold">{profile.full_name || 'مشرف'}</p>
            <p className="text-[11px] text-muted">{profile.phone}</p>
            <form action={signOut} className="mt-3">
              <button
                type="submit"
                className="flex min-h-11 w-full items-center rounded-lg px-2 text-xs font-semibold text-red-700"
              >
                تسجيل خروج
              </button>
            </form>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-3 sm:p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
