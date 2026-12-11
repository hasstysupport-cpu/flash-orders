import Link from 'next/link';

import { PRIVACY, UPDATED } from '../../lib/legal';

export const metadata = {
  title: 'سياسة الخصوصية — Flash',
  description: 'سياسة خصوصية تطبيق Flash بالعربي',
};

// A public page: no panel, no login, nothing that needs a session.
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10 leading-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <Link href="/terms" className="text-sm font-semibold text-accent underline">
          شروط الاستخدام
        </Link>
        <span className="text-xs text-muted">آخر تحديث: {UPDATED}</span>
      </div>

      <h1 className="text-2xl font-bold">{PRIVACY.title}</h1>
      <p className="mt-4 text-[15px]">{PRIVACY.intro}</p>

      {PRIVACY.sections.map((section) => (
        <section key={section.h} className="mt-8">
          <h2 className="text-lg font-bold">{section.h}</h2>

          {(section.p || []).map((line) => (
            <p key={line} className="mt-3 text-[15px]">
              {line}
            </p>
          ))}

          {(section.groups || []).map((group) => (
            <div key={group.h} className="mt-4 rounded-xl border border-line p-4">
              <h3 className="font-semibold">{group.h}</h3>
              <ul className="mt-2 list-disc pr-5 text-[15px]">
                {group.items.map((item) => (
                  <li key={item} className="mt-1">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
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

          {(section.p2 || []).map((line) => (
            <p key={line} className="mt-3 text-[15px]">
              {line}
            </p>
          ))}
        </section>
      ))}

      <section className="mt-8 rounded-xl border border-line p-4">
        <h2 className="text-lg font-bold">١٢. تكلم معانا</h2>
        <p className="mt-2 text-[15px]">
          لأي سؤال عن الخصوصية أو بياناتك، أو لو عايز تحذف حسابك أو تصححه: من جوه التطبيق
          (حسابي ← تواصل معنا).
        </p>
      </section>

      <footer className="mt-10 border-t border-line pt-5 text-xs text-muted">
        Flash — نسخة تجريبية للعرض. <Link href="/terms" className="underline">شروط الاستخدام</Link>
      </footer>
    </main>
  );
}
