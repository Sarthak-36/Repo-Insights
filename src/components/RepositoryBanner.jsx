import { formatRelativeDate } from "../utils/formatters";

export default function RepositoryBanner({ repository }) {
  return (
    <section className="repository-banner">
      <div>
        <p className="eyebrow">Active Repository</p>
        <h2>{repository.fullName}</h2>
        <p>{repository.description || "No description provided."}</p>
      </div>
      <div className="repo-meta">
        <span>Primary language: {repository.primaryLanguage}</span>
        <span>Last pushed: {formatRelativeDate(repository.lastPushedAt)}</span>
        <a href={repository.url} target="_blank" rel="noreferrer">
          View on GitHub
        </a>
      </div>
    </section>
  );
}