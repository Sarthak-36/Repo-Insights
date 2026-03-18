import { formatNumber } from "../utils/formatters";

export default function SummaryCard({ title, value, detail }) {
  return (
    <article className="summary-card">
      <p>{title}</p>
      <strong>{typeof value === "number" ? formatNumber(value) : value}</strong>
      <span>{detail}</span>
    </article>
  );
}