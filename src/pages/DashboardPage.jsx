import RepositoryBanner from "../components/RepositoryBanner";
import SearchForm from "../components/SearchForm";
import SummaryGrid from "../components/SummaryGrid";
import Panel from "../components/Panel";
import BarChart from "../components/charts/BarChart";
import AreaChart from "../components/charts/AreaChart";
import DonutChart from "../components/charts/DonutChart";
import InsightsTable from "../components/InsightsTable";
import { useRepositoryInsights } from "../hooks/useRepositoryInsights";
import { formatNumber } from "../utils/formatters";

function formatHours(hours) {
  if (!hours) {
    return "N/A";
  }

  if (hours >= 24) {
    return `${(hours / 24).toFixed(1)} days`;
  }

  return `${hours.toFixed(1)} hours`;
}

export default function DashboardPage() {
  const {
    repository,
    setRepository,
    token,
    setToken,
    analytics,
    loading,
    error,
    metrics,
    analyzeRepository,
  } = useRepositoryInsights();

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">GitHub Repository Analytics Dashboard</p>
          <h1>Repo Insights</h1>
          <p className="hero-text">
            Analyze contributors, commit flow, language mix, file churn, pull requests, and code rework risk through a small server API that keeps the React client clean.
          </p>
        </div>

        <SearchForm
          repository={repository}
          token={token}
          loading={loading}
          error={error}
          onRepositoryChange={setRepository}
          onTokenChange={setToken}
          onSubmit={() => analyzeRepository()}
        />
      </section>

      {analytics ? (
        <>
          <RepositoryBanner repository={analytics.repository} />
          <SummaryGrid metrics={metrics} />

          <section className="dashboard-grid">
            <Panel
              eyebrow="Commit Volume"
              title="Commits Per Week"
              action={`${formatNumber(analytics.overview.commitSampleSize)} recent commits sampled for file analytics`}
              wide
              note={analytics.overview.usedStatsFallback ? "Large repository fallback is active, so this chart is based on the recent commit sample." : "Weekly volume is sourced from GitHub repository stats."}
            >
              <div className="source-badge-wrap">
                <span className={`source-badge ${analytics.overview.usedStatsFallback ? "source-badge-fallback" : "source-badge-stats"}`}>
                  {analytics.overview.usedStatsFallback ? "Using fallback sampled commits" : "Using GitHub weekly stats"}
                </span>
              </div>
              <AreaChart data={analytics.commitsPerWeek} />
            </Panel>

            <Panel eyebrow="Language Mix" title="Repository Languages">
              <DonutChart data={analytics.languageDistribution} />
            </Panel>

            <Panel eyebrow="Contributor Ranking" title="Top Contributors" note="Ranked by total commit count.">
              <BarChart data={analytics.topContributors} dataKey="commits" labelKey="name" />
            </Panel>

            <Panel eyebrow="Developer Coverage" title="Files Touched Per Developer" note="Highlights breadth of ownership across the sampled commit window.">
              <BarChart data={analytics.filesTouchedPerDeveloper.slice(0, 8)} dataKey="filesTouched" labelKey="name" />
            </Panel>
          </section>

          <section className="dashboard-grid">
            <Panel
              eyebrow="Pull Requests"
              title="PR Activity Snapshot"
              note={`${formatNumber(analytics.overview.pullRequestSampleSize)} recent pull requests sampled from GitHub.`}
            >
              <div className="pr-summary-grid">
                <div className="mini-stat">
                  <span>Open</span>
                  <strong>{formatNumber(analytics.pullRequestSummary.open)}</strong>
                </div>
                <div className="mini-stat">
                  <span>Merged</span>
                  <strong>{formatNumber(analytics.pullRequestSummary.merged)}</strong>
                </div>
                <div className="mini-stat">
                  <span>Closed</span>
                  <strong>{formatNumber(analytics.pullRequestSummary.closed)}</strong>
                </div>
                <div className="mini-stat">
                  <span>Avg Merge Time</span>
                  <strong>{formatHours(analytics.pullRequestSummary.averageMergeTimeHours)}</strong>
                </div>
              </div>
            </Panel>

            <Panel eyebrow="PR Authors" title="Pull Requests Per Author" note="Based on the recent sampled PR set.">
              <BarChart data={analytics.pullRequestsByAuthor} dataKey="pullRequests" labelKey="name" />
            </Panel>
          </section>

          <section className="table-grid">
            <Panel
              eyebrow="File Churn"
              title="File Level Modifications"
              note="Aggregated from a recent commit sample to keep API usage low."
            >
              <InsightsTable
                data={analytics.fileModifications}
                emptyMessage="No file-level modifications available."
                columns={[
                  { key: "filename", label: "File" },
                  { key: "changes", label: "Changes", render: (row) => formatNumber(row.changes) },
                  { key: "commits", label: "Commits" },
                  { key: "authors", label: "Authors" },
                ]}
              />
            </Panel>

            <Panel
              eyebrow="Code Rework"
              title="Rework Detection"
              note="Flags files touched repeatedly within a short window in the recent sampled commits."
            >
              <InsightsTable
                data={analytics.reworkCandidates}
                emptyMessage={`No rapid rework detected within ${analytics.overview.reworkLookbackDays} days.`}
                columns={[
                  { key: "filename", label: "File" },
                  { key: "revisions", label: "Revisions" },
                  { key: "quickRevisions", label: "Rapid Revisions" },
                  { key: "score", label: "Rework Score", render: (row) => formatNumber(row.score) },
                ]}
              />
            </Panel>
          </section>

          <section className="table-grid single-column-grid">
            <Panel
              eyebrow="Recent Pull Requests"
              title="Latest Pull Request Activity"
              note="Useful for spotting merge flow, open review load, and who is actively shipping changes."
            >
              <InsightsTable
                data={analytics.recentPullRequests}
                emptyMessage="No recent pull requests available."
                columns={[
                  {
                    key: "title",
                    label: "Pull Request",
                    render: (row) => (
                      <a href={row.url} target="_blank" rel="noreferrer">
                        #{row.number} {row.title}
                      </a>
                    ),
                  },
                  { key: "author", label: "Author" },
                  { key: "status", label: "Status" },
                ]}
              />
            </Panel>
          </section>
        </>
      ) : null}
    </main>
  );
}