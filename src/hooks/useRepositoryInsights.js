import { useEffect, useMemo, useRef, useState } from "react";
import { fetchRepositoryInsights } from "../services/repositoryApi";
import { getStoredToken, saveStoredToken } from "../utils/storage";
import { formatNumber } from "../utils/formatters";

const DEFAULT_REPOSITORY = "facebook/react";

export function useRepositoryInsights() {
  const [repository, setRepository] = useState(DEFAULT_REPOSITORY);
  const [token, setToken] = useState(getStoredToken);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const hasInitialized = useRef(false);

  async function analyzeRepository(nextRepository = repository) {
    setLoading(true);
    setError("");

    try {
      const data = await fetchRepositoryInsights(nextRepository, token.trim());
      setAnalytics(data);
    } catch (requestError) {
      setAnalytics(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    saveStoredToken(token);
  }, [token]);

  useEffect(() => {
    if (hasInitialized.current) {
      return;
    }

    hasInitialized.current = true;
    analyzeRepository(DEFAULT_REPOSITORY);
  }, []);

  const metrics = useMemo(() => {
    if (!analytics) {
      return [];
    }

    return [
      {
        title: "Contributors",
        value: analytics.overview.contributorsCount,
        detail: analytics.overview.usedStatsFallback
          ? "Estimated from a recent commit sample for large repositories"
          : "Contributors derived from GitHub contributor stats",
      },
      {
        title: "Stars",
        value: analytics.repository.stars,
        detail: "Current repository stars",
      },
      {
        title: "Forks",
        value: analytics.repository.forks,
        detail: "Current repository forks",
      },
      {
        title: "Lines Added / Deleted",
        value: `${formatNumber(analytics.overview.additions)} / ${formatNumber(analytics.overview.deletions)}`,
        detail: analytics.overview.usedStatsFallback
          ? `${formatNumber(analytics.overview.netLines)} net lines from fallback analytics`
          : `${formatNumber(analytics.overview.netLines)} net lines across contributor stats`,
      },
    ];
  }, [analytics]);

  return {
    repository,
    setRepository,
    token,
    setToken,
    analytics,
    loading,
    error,
    metrics,
    analyzeRepository,
  };
}