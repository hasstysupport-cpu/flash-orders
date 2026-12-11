import Link from 'next/link';

import { TERMS, UPDATED } from '../../lib/legal';

export const metadata = {
  title: 'شروط الاستخدام — Flash',
  description: 'شروط استخدام تطبيق Flash بالعربي',
};

// A public page: no panel, no login.
export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10 leading-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <Link href="/privacy" className="text-sm font-semibold text-accent underline">
          سياسة الخصوصية
        </Link>
        <span className="text-xs text-muted">آخر تحديث: {UPDATED}</span>
      </div>

      <h1 className="text-2xl font-bold">{TERMS.title}</h1>

      <p className="mt-4 rounded-xl border-2 border-accent bg-accentsoft p-4 text-[15px] font-semibold">
        {TERMS.demoLine}
      </p>

      <p className="mt-4 text-[15px]">{TERMS.intro}</p>

      {TERMS.sections.map((section) => (
        <section key={section.h} className="mt-8">
          <h2 className="text-lg font-bold">{section.h}</h2>

          {(section.p || []).map((line) => (
            <p key={line} className="mt-3 text-[15px]">
              {line}
            </p>
          ))}

          {section.items ? (
            <ul className="mt-3 list-disc pr-5 text-[15px]">
              {section.items.map((item) => (
                <li key={item} className="mt-1">
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}

      <section className="mt-8 rounded-xl border border-line p-4">
        <h2 className="text-lg font-bold">١١. تكلم معانا</h2>
        <p className="mt-2 text-[15px]">
          لأي سؤال عن الشروط أو حسابك: من جوه التطبيق (حسابي ← تواصل معنا).
        </p>
      </section>

      <footer className="mt-10 border-t border-line pt-5 text-xs text-muted">
        Flash — نسخة تجريبية للعرض. <Link href="/privacy" className="underline">سياسة الخصوصية</Link>
      </footer>
    </main>
  );
}
