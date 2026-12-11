'use client';

// A panel page that fails has to say so. Before this, a refused query rendered
// the page's own empty state («مفيش شكاوى في الفلتر ده») and looked like a quiet
// day instead of a broken screen.
export default function PanelError({ error, reset }) {
  return (
    <div className="flex max-w-xl flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
      <h2 className="text-base font-bold">الشاشة دي مش شغالة</h2>
      <p className="text-xs leading-5">
        القراءة من قاعدة البيانات فشلت، فاللي ظاهر مش «مفيش بيانات» — دي مشكلة لازم تتصلح. جرّب تاني، ولو فضلت
        قول للفريق الرسالة اللي تحت.
      </p>
      <pre className="overflow-auto rounded-lg bg-white/70 p-2 text-[11px] text-red-900" dir="ltr">
        {String(error?.message || error)}
      </pre>
      <button
        type="button"
        onClick={() => reset()}
        className="w-fit rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
      >
        جرّب تاني
      </button>
    </div>
  );
}
