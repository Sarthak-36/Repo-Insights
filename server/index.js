import http from "http";
import { URL } from "url";
import { buildInsights } from "./lib/analytics.js";
import { fetchGitHubJson, fetchOptionalStatsJson, getRecentCommitLimit } from "./lib/github.js";

const PORT = Number(process.env.PORT || 3001);
const RECENT_COMMIT_LIMIT = getRecentCommitLimit();
const RECENT_PULL_REQUEST_LIMIT = 30;

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, x-github-token",
  });
  response.end(JSON.stringify(payload));
}

async function handleInsightsRequest(response, owner, repo, token) {
  const [repoData, languagesData, recentCommits, contributorStats, codeFrequency, commitActivity, contributorFallback, recentPullRequests] = await Promise.all([
    fetchGitHubJson(`/repos/${owner}/${repo}`, token),
    fetchGitHubJson(`/repos/${owner}/${repo}/languages`, token),
    fetchGitHubJson(`/repos/${owner}/${repo}/commits?per_page=${RECENT_COMMIT_LIMIT}&page=1`, token),
    fetchOptionalStatsJson(`/repos/${owner}/${repo}/stats/contributors`, token),
    fetchOptionalStatsJson(`/repos/${owner}/${repo}/stats/code_frequency`, token),
    fetchOptionalStatsJson(`/repos/${owner}/${repo}/stats/commit_activity`, token),
    fetchGitHubJson(`/repos/${owner}/${repo}/contributors?per_page=100&anon=1`, token),
    fetchGitHubJson(`/repos/${owner}/${repo}/pulls?state=all&sort=updated&direction=desc&per_page=${RECENT_PULL_REQUEST_LIMIT}&page=1`, token),
  ]);

  const recentCommitDetails = await Promise.all(
    recentCommits.map((commit) => fetchGitHubJson(`/repos/${owner}/${repo}/commits/${commit.sha}`, token)),
  );

  const payload = buildInsights({
    repoData,
    languagesData,
    contributorStats,
    codeFrequency,
    commitActivity,
    recentCommitDetails,
    contributorFallback,
    recentPullRequests,
  });

  sendJson(response, 200, payload);
}

const server = http.createServer(async (request, response) => {
  if (!request.url) {
    sendJson(response, 400, { error: "Missing request URL." });
    return;
  }

  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, x-github-token",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
    });
    response.end();
    return;
  }

  const url = new URL(request.url, `http://${request.headers.host}`);
  const match = url.pathname.match(/^\/api\/repositories\/([^/]+)\/([^/]+)\/insights$/);

  if (!match) {
    sendJson(response, 404, { error: "Route not found." });
    return;
  }

  const [, owner, repo] = match;
  const token = request.headers["x-github-token"] || "";

  try {
    await handleInsightsRequest(response, owner, repo, token);
  } catch (error) {
    sendJson(response, 500, { error: error.message || "Unexpected server error." });
  }
});

server.listen(PORT, () => {
  console.log(`Repo Insights server listening on http://localhost:${PORT}`);
});