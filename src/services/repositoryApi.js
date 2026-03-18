function parseRepository(input) {
  const trimmed = input.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
  const [owner, repo] = trimmed.split("/");

  if (!owner || !repo) {
    throw new Error("Enter a repository in the form owner/repo.");
  }

  return { owner, repo };
}

export async function fetchRepositoryInsights(repository, token) {
  const { owner, repo } = parseRepository(repository);
  const response = await fetch(`/api/repositories/${owner}/${repo}/insights`, {
    headers: {
      ...(token ? { "x-github-token": token } : {}),
    },
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || "Unable to load repository insights.");
  }

  return payload;
}