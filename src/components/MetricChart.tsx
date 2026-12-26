type Point = { label: string; value: number };

export function MetricChart({
  title,
  unit,
  points,
}: {
  title: string;
  unit: string;
  points: Point[];
}) {
  const width = 640;
  const height = 220;
  const padX = 28;
  const padY = 24;
  const max = Math.max(...points.map((point) => point.value), 1);
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const gap = points.length > 1 ? innerW / points.length : innerW;
  const barW = Math.max(10, Math.min(36, gap * 0.55));

  return (
    <section className="panel p-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h3 className="text-2xl font-bold">{title}</h3>
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">{unit}</p>
      </div>
      {points.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No data for this chart yet.</p>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full" role="img" aria-label={title}>
          {points.map((point, index) => {
            const x = padX + index * gap + (gap - barW) / 2;
            const barH = (point.value / max) * innerH;
            const y = padY + innerH - barH;
            return (
              <g key={`${point.label}-${index}`}>
                <rect x={x} y={y} width={barW} height={barH} fill="#c6f04d" rx="2" />
                <text
                  x={x + barW / 2}
                  y={height - 6}
                  textAnchor="middle"
                  fill="#9aa894"
                  fontSize="11"
                >
                  {point.label.slice(5)}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </section>
  );
}
