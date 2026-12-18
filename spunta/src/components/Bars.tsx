import { fmtMoney } from '../lib/money';

export function Bars({ series, height = 150 }: { series: { label: string; income: number; expense: number }[]; height?: number }) {
  const max = Math.max(1, ...series.flatMap((s) => [s.income, s.expense]));
  return (
    <div className="chart" style={{ height }} role="img" aria-label={series.map((s) => `${s.label}: entrate ${fmtMoney(s.income)}, uscite ${fmtMoney(s.expense)}`).join('; ')}>
      {series.map((s, i) => (
        <div className="b" key={i}>
          <div className="bars">
            <i style={{ height: `${(s.income / max) * 100}%`, background: 'var(--in)' }} />
            <i style={{ height: `${(s.expense / max) * 100}%`, background: 'var(--out)' }} />
          </div>
          <span className="lab">{s.label}</span>
        </div>
      ))}
    </div>
  );
}
