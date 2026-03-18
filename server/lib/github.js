const GITHUB_API_BASE = "https://api.github.com";
const RECENT_COMMIT_LIMIT = 15;
const REWORK_LOOKBACK_DAYS = 14;
const FILE_CHURN_LIMIT = 12;
const CHART_PALETTE = [
  "#0b6e4f",
  "#d97706",
  "#2563eb",
  "#dc2626",
  "#0891b2",
  "#7c3aed",
  "#b45309",
  "#4338ca",
];

function normalizeGitHubError(message) {
  if (!message) {
    return "GitHub request failed.";
  }

  if (message.toLowerCase().includes("api rate limit exceeded")) {
    return "GitHub API rate limit exceeded. Add a personal access token to continue with a higher request limit.";
  }

  return message;
}

function isLargeRepositoryStatsError(message) {
  return message?.toLowerCase().includes("fewer than 10000 commits");
}

function getHeaders(token) {
  return {
    Accept: "application/vnd.github+json",
    "User-Agent": "repo-insights-dashboard",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchGitHubJson(path, token) {
  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    headers: getHeaders(token),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(normalizeGitHubError(payload.message || `GitHub request failed with ${response.status}.`));
  }

  return response.json();
}

function delay(durationMs) {
  return new Promise((resolve) => setTimeout(resolve, durationMs));
}

export async function fetchStatsJson(path, token, retries = 4) {
  for (let attempt = 0; attempt < retries; attempt += 1) {
    const response = await fetch(`${GITHUB_API_BASE}${path}`, {
      headers: getHeaders(token),
    });

    if (response.status === 202) {
      await delay(700 * (attempt + 1));
      continue;
    }

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(normalizeGitHubError(payload.message || `GitHub stats request failed with ${response.status}.`));
    }

    return response.json();
  }

  return null;
}

export async function fetchOptionalStatsJson(path, token) {
  try {
    return await fetchStatsJson(path, token);
  } catch (error) {
    if (isLargeRepositoryStatsError(error.message)) {
      return null;
    }

    throw error;
  }
}

export function getRecentCommitLimit() {
  return RECENT_COMMIT_LIMIT;
}

export function getReworkLookbackDays() {
  return REWORK_LOOKBACK_DAYS;
}

export function getFileChurnLimit() {
  return FILE_CHURN_LIMIT;
}

export function getChartPalette() {
  return CHART_PALETTE;
}