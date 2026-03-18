export default function Panel({ eyebrow, title, action, children, wide = false, note = "" }) {
  return (
    <article className={`panel${wide ? " panel-wide" : ""}`}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h3>{title}</h3>
        </div>
        {action ? <span>{action}</span> : null}
      </div>
      {note ? <p className="panel-note">{note}</p> : null}
      {children}
    </article>
  );
}