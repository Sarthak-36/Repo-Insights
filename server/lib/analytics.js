import {
  getChartPalette,
  getFileChurnLimit,
  getReworkLookbackDays,
} from "./github.js";

const FILE_CHURN_LIMIT = getFileChurnLimit();
const REWORK_LOOKBACK_DAYS = getReworkLookbackDays();
const RECENT_PULL_REQUEST_LIMIT = 30;
const chartPalette = getChartPalette();

function weekKeyFromUnix(epochSeconds) {
  const date = new Date(epochSeconds * 1000);
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function weekKeyFromIso(dateString) {
  return weekKeyFromUnix(Math.floor(new Date(dateString).getTime() / 1000));
}

function hoursBetween(start, end) {
  return Math.max((new Date(end) - new Date(start)) / 3600000, 0);
}

export function buildInsights({
  repoData,
  languagesData,
  contributorStats,
  codeFrequency,
  commitActivity,
  recentCommitDetails,
  contributorFallback,
  recentPullRequests,
}) {
  const contributorMap = new Map();
  const fileMap = new Map();
  const reworkMap = new Map();
  const commitsPerWeekMap = new Map();

  (contributorStats || []).forEach((contributor) => {
    const additions = contributor.weeks.reduce((sum, week) => sum + week.a, 0);
    const deletions = contributor.weeks.reduce((sum, week) => sum + Math.abs(week.d), 0);
    const name = contributor.author?.login || "Unknown";
    contributorMap.set(name, {
      name,
      commits: contributor.total || 0,
      additions,
      deletions,
      filesTouched: 0,
    });
  });

  (contributorFallback || []).forEach((contributor) => {
    const name = contributor.login || contributor.name || "Unknown";
    if (!contributorMap.has(name)) {
      contributorMap.set(name, {
        name,
        commits: contributor.contributions || 0,
        additions: 0,
        deletions: 0,
        filesTouched: 0,
      });
    }
  });

  let sampleAdditions = 0;
  let sampleDeletions = 0;

  recentCommitDetails.forEach((commit) => {
    const author =
      commit.author?.login ||
      commit.commit?.author?.name ||
      commit.committer?.login ||
      "Unknown";
    const commitDate = commit.commit?.author?.date || commit.commit?.committer?.date;
    const files = commit.files || [];
    const stats = commit.stats || {};
    const weekKey = weekKeyFromIso(commitDate);

    sampleAdditions += stats.additions || 0;
    sampleDeletions += stats.deletions || 0;
    commitsPerWeekMap.set(weekKey, (commitsPerWeekMap.get(weekKey) || 0) + 1);

    if (!contributorMap.has(author)) {
      contributorMap.set(author, {
        name: author,
        commits: 0,
        additions: 0,
        deletions: 0,
        filesTouched: 0,
      });
    }

    const contributor = contributorMap.get(author);
    if (!contributorStats) {
      contributor.commits += 1;
      contributor.additions += stats.additions || 0;
      contributor.deletions += stats.deletions || 0;
    }

    const touchedFiles = new Set();

    files.forEach((file) => {
      touchedFiles.add(file.filename);
      const existing = fileMap.get(file.filename) || {
        filename: file.filename,
        changes: 0,
        additions: 0,
        deletions: 0,
        commits: 0,
        authors: new Set(),
      };

      existing.changes += file.changes || 0;
      existing.additions += file.additions || 0;
      existing.deletions += file.deletions || 0;
      existing.commits += 1;
      existing.authors.add(author);
      fileMap.set(file.filename, existing);

      const history = reworkMap.get(file.filename) || [];
      history.push({
        date: commitDate,
        author,
        changes: file.changes || 0,
      });
      reworkMap.set(file.filename, history);
    });

    contributor.filesTouched += touchedFiles.size;
  });

  const statsAdditions = (contributorStats || []).reduce(
    (sum, contributor) => sum + contributor.weeks.reduce((weekSum, week) => weekSum + week.a, 0),
    0,
  );
  const statsDeletions = (contributorStats || []).reduce(
    (sum, contributor) => sum + contributor.weeks.reduce((weekSum, week) => weekSum + Math.abs(week.d), 0),
    0,
  );
  const codeFrequencyAdditions = (codeFrequency || []).reduce((sum, week) => sum + Math.max(week[1], 0), 0);
  const codeFrequencyDeletions = (codeFrequency || []).reduce((sum, week) => sum + Math.abs(Math.min(week[2], 0)), 0);
  const totalAdditions = statsAdditions || codeFrequencyAdditions || sampleAdditions;
  const totalDeletions = statsDeletions || codeFrequencyDeletions || sampleDeletions;

  const commitsPerWeek = commitActivity?.length
    ? commitActivity
        .map((week) => ({
          week: weekKeyFromUnix(week.week),
          commits: week.total,
        }))
        .filter((week) => week.commits > 0)
    : [...commitsPerWeekMap.entries()]
        .map(([week, commits]) => ({ week, commits }))
        .sort((left, right) => left.week.localeCompare(right.week));

  const rankedContributors = [...contributorMap.values()].sort((left, right) => right.commits - left.commits);

  const topContributors = rankedContributors.slice(0, 8).map((contributor, index) => ({
    ...contributor,
    color: chartPalette[index % chartPalette.length],
  }));

  const filesTouchedPerDeveloper = rankedContributors
    .slice()
    .sort((left, right) => right.filesTouched - left.filesTouched)
    .map((contributor, index) => ({
      name: contributor.name,
      filesTouched: contributor.filesTouched,
      color: chartPalette[index % chartPalette.length],
    }));

  const totalLanguageBytes = Object.values(languagesData).reduce((sum, value) => sum + value, 0);
  const languageDistribution = Object.entries(languagesData)
    .map(([language, bytes], index) => ({
      language,
      bytes,
      share: totalLanguageBytes ? (bytes / totalLanguageBytes) * 100 : 0,
      color: chartPalette[index % chartPalette.length],
    }))
    .sort((left, right) => right.bytes - left.bytes);

  const fileModifications = [...fileMap.values()]
    .map((file) => ({
      ...file,
      authors: file.authors.size,
    }))
    .sort((left, right) => right.changes - left.changes)
    .slice(0, FILE_CHURN_LIMIT);

  const reworkCandidates = [...reworkMap.entries()]
    .map(([filename, history]) => {
      const ordered = [...history].sort((left, right) => new Date(left.date) - new Date(right.date));
      let quickRevisions = 0;
      for (let index = 1; index < ordered.length; index += 1) {
        const previous = new Date(ordered[index - 1].date);
        const current = new Date(ordered[index].date);
        const elapsedDays = (current - previous) / 86400000;
        if (elapsedDays <= REWORK_LOOKBACK_DAYS) {
          quickRevisions += 1;
        }
      }

      const totalChanges = ordered.reduce((sum, item) => sum + item.changes, 0);
      return {
        filename,
        revisions: ordered.length,
        quickRevisions,
        totalChanges,
        score: quickRevisions * 10 + totalChanges,
      };
    })
    .filter((candidate) => candidate.quickRevisions > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 10);

  const pullRequests = recentPullRequests || [];
  const mergedPullRequests = pullRequests.filter((pr) => Boolean(pr.merged_at));
  const closedUnmergedPullRequests = pullRequests.filter((pr) => pr.state === "closed" && !pr.merged_at);
  const openPullRequests = pullRequests.filter((pr) => pr.state === "open");
  const averageMergeTimeHours = mergedPullRequests.length
    ? mergedPullRequests.reduce((sum, pr) => sum + hoursBetween(pr.created_at, pr.merged_at), 0) / mergedPullRequests.length
    : 0;
  const pullRequestAuthorMap = new Map();

  pullRequests.forEach((pr) => {
    const author = pr.user?.login || "Unknown";
    pullRequestAuthorMap.set(author, (pullRequestAuthorMap.get(author) || 0) + 1);
  });

  const pullRequestsByAuthor = [...pullRequestAuthorMap.entries()]
    .map(([name, pullRequestsCount], index) => ({
      name,
      pullRequests: pullRequestsCount,
      color: chartPalette[index % chartPalette.length],
    }))
    .sort((left, right) => right.pullRequests - left.pullRequests)
    .slice(0, 8);

  const recentPullRequestTable = pullRequests.slice(0, 8).map((pr) => ({
    id: pr.id,
    title: pr.title,
    number: pr.number,
    author: pr.user?.login || "Unknown",
    status: pr.merged_at ? "Merged" : pr.state === "open" ? "Open" : "Closed",
    createdAt: pr.created_at,
    url: pr.html_url,
  }));

  return {
    repository: {
      fullName: repoData.full_name,
      description: repoData.description,
      stars: repoData.stargazers_count,
      forks: repoData.forks_count,
      primaryLanguage: repoData.language || "Unknown",
      lastPushedAt: repoData.pushed_at,
      url: repoData.html_url,
    },
    overview: {
      contributorsCount: rankedContributors.length,
      additions: totalAdditions,
      deletions: totalDeletions,
      netLines: totalAdditions - totalDeletions,
      commitSampleSize: recentCommitDetails.length,
      reworkLookbackDays: REWORK_LOOKBACK_DAYS,
      usedStatsFallback: !contributorStats || !commitActivity || !codeFrequency,
      pullRequestSampleSize: pullRequests.length,
    },
    contributors: rankedContributors,
    topContributors,
    commitsPerWeek,
    filesTouchedPerDeveloper,
    languageDistribution,
    fileModifications,
    reworkCandidates,
    pullRequestSummary: {
      open: openPullRequests.length,
      merged: mergedPullRequests.length,
      closed: closedUnmergedPullRequests.length,
      averageMergeTimeHours,
    },
    pullRequestsByAuthor,
    recentPullRequests: recentPullRequestTable,
  };
}