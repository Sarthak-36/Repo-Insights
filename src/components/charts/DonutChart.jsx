export default function DonutChart({ data }) {
  if (!data.length) {
    return <div className="empty-chart">No language breakdown returned by GitHub.</div>;
  }

  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut-layout">
      <svg viewBox="0 0 220 220" className="donut-chart" role="img" aria-label="Language distribution">
        <g transform="translate(110 110) rotate(-90)">
          {data.map((segment) => {
            const dash = (segment.share / 100) * circumference;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={segment.language}
                r={radius}
                cx="0"
                cy="0"
                fill="transparent"
                stroke={segment.color}
                strokeWidth="28"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-currentOffset}
              />
            );
          })}
        </g>
        <text x="50%" y="48%" textAnchor="middle" className="donut-total">
          {data.length}
        </text>
        <text x="50%" y="58%" textAnchor="middle" className="donut-caption">
          Languages
        </text>
      </svg>
      <div className="legend-list">
        {data.map((segment) => (
          <div className="legend-item" key={segment.language}>
            <span className="legend-swatch" style={{ background: segment.color }} />
            <span>{segment.language}</span>
            <strong>{segment.share.toFixed(1)}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}