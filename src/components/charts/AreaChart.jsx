export default function AreaChart({ data }) {
  if (!data.length) {
    return <div className="empty-chart">No commit history available.</div>;
  }

  const width = 760;
  const height = 260;
  const padding = 24;
  const max = Math.max(...data.map((item) => item.commits), 1);
  const stepX = data.length === 1 ? 0 : (width - padding * 2) / (data.length - 1);
  const points = data.map((item, index) => {
    const x = padding + index * stepX;
    const y = height - padding - ((item.commits / max) * (height - padding * 2));
    return { ...item, x, y };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${padding},${height - padding} ${line} ${width - padding},${height - padding}`;

  return (
    <div className="area-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Commits per week">
        <defs>
          <linearGradient id="commitGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b6e4f" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#0b6e4f" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#commitGradient)" />
        <polyline points={line} fill="none" stroke="#0b6e4f" strokeWidth="4" strokeLinejoin="round" />
        {points.map((point) => (
          <circle cx={point.x} cy={point.y} r="4" fill="#0b6e4f" key={point.week} />
        ))}
      </svg>
      <div className="area-chart-axis">
        {points.map((point) => (
          <span key={point.week}>{point.week}</span>
        ))}
      </div>
    </div>
  );
}