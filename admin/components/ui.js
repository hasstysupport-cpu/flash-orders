// Small server-safe presentational pieces shared by the panel pages.

export function Card({ children, className = '' }) {
  return <div className={`rounded-xl border border-line bg-card p-4 ${className}`}>{children}</div>;
}

export function Stat({ label, value, hint }) {
  return (
    <Card>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}

const TONES = {
  ok: 'bg-emerald-500/15 text-emerald-300',
  warn: 'bg-amber-500/15 text-amber-300',
  danger: 'bg-red-500/15 text-red-300',
  accent: 'bg-accentsoft text-accent',
  neutral: 'bg-paper text-muted',
};

export function Badge({ children, tone = 'neutral' }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONES[tone] || TONES.neutral}`}>
      {children}
    </span>
  );
}

export function Table({ head, children }) {
  return (
    <div className="table-scroll rounded-xl border border-line bg-card">
      <table>
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell}>{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyRow({ colSpan, children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-6 text-center text-xs text-muted">
        {children}
      </td>
    </tr>
  );
}

// Seven day bar chart, plain SVG so the admin bundle stays small.
export function WeekChart({ data }) {
  const max = Math.max(1, ...data.map((row) => row.orders));
  const width = 40;
  const gap = 18;
  const height = 120;

  return (
    <svg
      viewBox={`0 0 ${data.length * (width + gap)} ${height + 34}`}
      className="h-40 w-full"
      role="img"
      aria-label="طلبات آخر ٧ أيام"
    >
      {data.map((row, index) => {
        const barHeight = Math.round((row.orders / max) * height);
        const x = index * (width + gap);
        return (
          <g key={row.day}>
            <rect
              x={x}
              y={height - barHeight}
              width={width}
              height={Math.max(barHeight, row.orders > 0 ? 4 : 1)}
              rx={6}
              fill="#FDBD03"
              opacity={row.orders === 0 ? 0.15 : 0.9}
            />
            <text x={x + width / 2} y={height + 14} textAnchor="middle" fontSize="10" fill="#A3A3AB">
              {row.day.slice(5)}
            </text>
            <text x={x + width / 2} y={height + 28} textAnchor="middle" fontSize="10" fill="#6E6E78">
              {row.orders}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
