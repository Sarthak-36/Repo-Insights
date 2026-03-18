export default function SearchForm({ repository, token, loading, error, onRepositoryChange, onTokenChange, onSubmit }) {
  return (
    <form
      className="control-panel"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label>
        Repository
        <input
          value={repository}
          onChange={(event) => onRepositoryChange(event.target.value)}
          placeholder="owner/repo"
        />
      </label>
      <label>
        GitHub Token (optional)
        <input
          value={token}
          onChange={(event) => onTokenChange(event.target.value)}
          type="password"
          placeholder="ghp_... or fine-grained token"
        />
      </label>
      <button type="submit" disabled={loading}>
        {loading ? "Analyzing..." : "Analyze Repository"}
      </button>
      <p className="helper-text">
        Most dashboard sections use GitHub stats endpoints, and file churn samples only a small set of recent commits to reduce API calls.
      </p>
      <p className="helper-text">
        Add a GitHub token for higher rate limits. The token is stored only in your browser local storage.
      </p>
      {error ? <p className="error-text">{error}</p> : null}
    </form>
  );
}