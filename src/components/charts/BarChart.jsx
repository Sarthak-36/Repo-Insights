import { formatNumber } from "../../utils/formatters";

export default function BarChart({ data, dataKey, labelKey, valueFormatter = formatNumber }) {
  const max = Math.max(...data.map((item) => item[dataKey]), 1);

  return (
    <div className="bar-chart">
      {data.map((item) => (
        <div className="bar-row" key={item[labelKey]}>
          <div className="bar-labels">
            <span>{item[labelKey]}</span>
            <strong>{valueFormatter(item[dataKey])}</strong>
          </div>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ width: `${(item[dataKey] / max) * 100}%`, background: item.color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}