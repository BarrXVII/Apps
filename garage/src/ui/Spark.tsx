/** Piccolo grafico a linea senza assi, per mostrare l'andamento. */
export function Spark({ data, w = 90, h = 26 }: { data: number[]; w?: number; h?: number }) {
  const pts = data.slice(-24);
  if (pts.length < 2) return <svg className="spark" width={w} height={h} aria-hidden="true" />;
  const max = Math.max(...pts);
  const min = Math.min(...pts, 0);
  const span = max - min || 1;
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - 2 - ((v - min) / span) * (h - 4)}`).join(' ');
  return (
    <svg className="spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
