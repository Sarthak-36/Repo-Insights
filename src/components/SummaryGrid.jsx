import SummaryCard from "./SummaryCard";

export default function SummaryGrid({ metrics }) {
  return (
    <section className="summary-grid">
      {metrics.map((metric) => (
        <SummaryCard key={metric.title} title={metric.title} value={metric.value} detail={metric.detail} />
      ))}
    </section>
  );
}