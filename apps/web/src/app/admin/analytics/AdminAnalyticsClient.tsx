"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CalendarDays,
  Clock,
  Film,
  Heart,
  MessageSquare,
  RefreshCw,
  Star,
  Users,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";
import { toast } from "sonner";

import AdminError from "@/components/admin/AdminError";
import AdminLoading from "@/components/admin/AdminLoading";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

import {
  ActivityType,
  DailyActivity,
  EngagementRankingsResponse,
  EngagementUser,
  RecentActivity,
  getActivitySummary,
  getDailyActivity,
  getEngagementRankings,
  getRecentActivity,
} from "@/lib/admin-analytics";

const PAGE_SIZE = 10;

const EMPTY_RANKINGS: EngagementRankingsResponse = {
  success: true,
  mostActiveUsers: [],
  highestWatchTimeUsers: [],
  mostReviewingUsers: [],
  mostFavoritedUsers: [],
};

const EMPTY_SUMMARY = {
  totalRegistrations: 0,
  totalMovieViews: 0,
  totalReviews: 0,
  totalFavorites: 0,
  totalWatchlist: 0,
};

function formatNumber(value: number) {
  return Number(value || 0).toLocaleString("en-IN");
}

function formatDuration(seconds: number) {
  const safeSeconds = Math.max(0, Number(seconds || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);

  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof Activity;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-400">{title}</p>
        <Icon size={21} className={color} />
      </div>

      <p className="mt-3 text-3xl font-bold text-white">
        {formatNumber(value)}
      </p>

      <p className="mt-1 text-xs text-gray-500">{description}</p>
    </div>
  );
}

function RankingCard({
  title,
  description,
  users,
  metric,
  icon: Icon,
  formatMetric,
}: {
  title: string;
  description: string;
  users: EngagementUser[];
  metric: keyof EngagementUser;
  icon: typeof Activity;
  formatMetric?: (value: number) => string;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
        <div className="rounded-xl bg-red-500/10 p-2 text-red-400">
          <Icon size={19} />
        </div>

        <div>
          <h2 className="font-semibold text-white">{title}</h2>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>
      </div>

      {users.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-gray-500">
          No ranking data available yet.
        </p>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          {users.map((user, index) => {
            const value = Number(user[metric] || 0);

            return (
              <div
                key={user.userId}
                className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-white/[0.025]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-xs font-bold text-gray-400">
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">
                    {user.name || "Unknown user"}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {user.email}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-semibold text-red-400">
                    {formatMetric ? formatMetric(value) : formatNumber(value)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function ActivityBadge({ activity }: { activity: ActivityType }) {
  const styles: Record<ActivityType, string> = {
    USER_REGISTERED: "bg-blue-500/10 text-blue-400",
    MOVIE_VIEWED: "bg-purple-500/10 text-purple-300",
    REVIEW_SUBMITTED: "bg-amber-500/10 text-amber-400",
    FAVORITE_ADDED: "bg-pink-500/10 text-pink-400",
    WATCHLIST_ADDED: "bg-emerald-500/10 text-emerald-400",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${styles[activity] || "bg-gray-500/10 text-gray-300"}`}
    >
      {activity.replaceAll("_", " ")}
    </span>
  );
}

function DailyActivityChart({ data }: { data: DailyActivity[] }) {
  const metrics = [
    {
      key: "totalRegistrations" as const,
      label: "Registrations",
      color: "bg-blue-500",
    },
    {
      key: "totalMovieViews" as const,
      label: "Movie views",
      color: "bg-purple-500",
    },
    {
      key: "totalReviews" as const,
      label: "Reviews",
      color: "bg-amber-500",
    },
    {
      key: "totalFavorites" as const,
      label: "Favorites",
      color: "bg-pink-500",
    },
    {
      key: "totalWatchlistAdditions" as const,
      label: "Watchlist",
      color: "bg-emerald-500",
    },
  ];

  const maximum = Math.max(
    1,
    ...data.flatMap((day) => metrics.map((metric) => day[metric.key]))
  );

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="mb-5">
        <h2 className="font-semibold text-white">Daily Activity Breakdown</h2>
        <p className="mt-1 text-xs text-gray-500">
          Daily platform activity within the selected date range.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-x-5 gap-y-2">
        {metrics.map((metric) => (
          <div key={metric.key} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${metric.color}`} />
            <span className="text-xs text-gray-400">{metric.label}</span>
          </div>
        ))}
      </div>

      {data.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-500">
          No daily activity found for this date range.
        </div>
      ) : (
        <div className="space-y-5">
          {data.map((day) => (
            <div key={day.date}>
              <p className="mb-2 text-xs font-medium text-gray-400">
                {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </p>

              <div className="space-y-2">
                {metrics.map((metric) => {
                  const value = day[metric.key];
                  const width = (value / maximum) * 100;

                  return (
                    <div
                      key={metric.key}
                      className="flex items-center gap-3"
                    >
                      <span className="w-20 shrink-0 text-[10px] text-gray-500">
                        {metric.label}
                      </span>

                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className={`h-full rounded-full ${metric.color}`}
                          style={{ width: `${width}%` }}
                        />
                      </div>

                      <span className="w-10 text-right text-xs tabular-nums text-gray-300">
                        {value}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function AdminAnalyticsClient() {
  const [rankings, setRankings] =
    useState<EngagementRankingsResponse>(EMPTY_RANKINGS);

  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [dailyActivity, setDailyActivity] = useState<DailyActivity[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [activityFilter, setActivityFilter] = useState<ActivityType | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalActivities, setTotalActivities] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(
    async (requestedPage = 1) => {
      try {
        setError("");

        if (fromDate && toDate && fromDate > toDate) {
          throw new Error("Start date cannot be later than end date.");
        }

        const [
          rankingsResponse,
          summaryResponse,
          dailyResponse,
          activityResponse,
        ] = await Promise.all([
          getEngagementRankings(),
          getActivitySummary(fromDate || undefined, toDate || undefined),
          getDailyActivity(fromDate || undefined, toDate || undefined),
          getRecentActivity(
            requestedPage,
            PAGE_SIZE,
            activityFilter,
            fromDate || undefined,
            toDate || undefined
          ),
        ]);

        setRankings(rankingsResponse);
        setSummary(summaryResponse.summary ?? EMPTY_SUMMARY);
        setDailyActivity(dailyResponse.dailyActivity ?? []);
        setActivities(activityResponse.activities ?? []);
        setTotalPages(
          Math.max(1, activityResponse.pagination?.totalPages ?? 1)
        );
        setTotalActivities(
          activityResponse.pagination?.totalActivities ?? 0
        );
        setPage(requestedPage);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to load analytics.";

        setError(message);
        toast.error(message);
      }
    },
    [fromDate, toDate, activityFilter]
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        setLoading(true);
        setError("");

        const [
          rankingsResponse,
          summaryResponse,
          dailyResponse,
          activityResponse,
        ] = await Promise.all([
          getEngagementRankings(),
          getActivitySummary(),
          getDailyActivity(),
          getRecentActivity(1, PAGE_SIZE),
        ]);

        if (!active) return;

        setRankings(rankingsResponse);
        setSummary(summaryResponse.summary ?? EMPTY_SUMMARY);
        setDailyActivity(dailyResponse.dailyActivity ?? []);
        setActivities(activityResponse.activities ?? []);
        setTotalPages(
          Math.max(1, activityResponse.pagination?.totalPages ?? 1)
        );
        setTotalActivities(
          activityResponse.pagination?.totalActivities ?? 0
        );
      } catch (err) {
        if (!active) return;

        const message =
          err instanceof Error ? err.message : "Unable to load analytics.";

        setError(message);
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  async function handleApplyFilters() {
    try {
      setLoading(true);
      await loadAnalytics(1);
    } finally {
      setLoading(false);
    }
  }

  async function handleRefresh() {
    try {
      setRefreshing(true);
      await loadAnalytics(page);
    } finally {
      setRefreshing(false);
    }
  }

  async function handlePageChange(nextPage: number) {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;

    try {
      setLoading(true);
      setError("");

      const response = await getRecentActivity(
        nextPage,
        PAGE_SIZE,
        activityFilter,
        fromDate || undefined,
        toDate || undefined
      );

      setActivities(response.activities ?? []);
      setTotalPages(Math.max(1, response.pagination?.totalPages ?? 1));
      setTotalActivities(response.pagination?.totalActivities ?? 0);
      setPage(nextPage);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load this page.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  if (loading && activities.length === 0 && !error) {
    return <AdminLoading message="Loading platform analytics..." />;
  }

  if (error && activities.length === 0) {
    return <AdminError message={error} onRetry={() => void handleRefresh()} />;
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Platform Analytics"
        description="Explore user engagement, viewing activity, and platform growth across CINPLEX."
      />

      {/* Date filters */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={19} className="text-red-400" />
          <h2 className="font-semibold text-white">Analytics Date Range</h2>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 space-y-2">
            <span className="text-xs text-gray-400">From date</span>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => setFromDate(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#15161d] px-4 py-3 text-sm text-white outline-none focus:border-red-500"
            />
          </label>

          <label className="flex-1 space-y-2">
            <span className="text-xs text-gray-400">To date</span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => setToDate(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#15161d] px-4 py-3 text-sm text-white outline-none focus:border-red-500"
            />
          </label>

          <button
            type="button"
            onClick={() => void handleApplyFilters()}
            disabled={loading}
            className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
          >
            Apply Filters
          </button>

          <button
            type="button"
            onClick={() => {
              setFromDate("");
              setToDate("");
              setActivityFilter("");
              setPage(1);
              setLoading(true);
              void (async () => {
                try {
                  setError("");

                  const [
                    summaryResponse,
                    dailyResponse,
                    activityResponse,
                  ] = await Promise.all([
                    getActivitySummary(),
                    getDailyActivity(),
                    getRecentActivity(1, PAGE_SIZE),
                  ]);

                  setSummary(summaryResponse.summary ?? EMPTY_SUMMARY);
                  setDailyActivity(dailyResponse.dailyActivity ?? []);
                  setActivities(activityResponse.activities ?? []);
                  setTotalPages(
                    Math.max(1, activityResponse.pagination?.totalPages ?? 1)
                  );
                  setTotalActivities(
                    activityResponse.pagination?.totalActivities ?? 0
                  );
                } catch (err) {
                  const message =
                    err instanceof Error
                      ? err.message
                      : "Unable to reset analytics filters.";
                  setError(message);
                  toast.error(message);
                } finally {
                  setLoading(false);
                }
              })();
            }}
            disabled={loading}
            className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </section>

      {/* Summary metrics */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Platform Overview</h2>
          <p className="mt-1 text-xs text-gray-500">
            Activity totals for the selected date range.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            title="Registrations"
            value={summary.totalRegistrations}
            description="New user accounts"
            icon={Users}
            color="text-blue-400"
          />
          <MetricCard
            title="Movie Views"
            value={summary.totalMovieViews}
            description="Recorded movie views"
            icon={Eye}
            color="text-purple-400"
          />
          <MetricCard
            title="Reviews"
            value={summary.totalReviews}
            description="Submitted reviews"
            icon={MessageSquare}
            color="text-amber-400"
          />
          <MetricCard
            title="Favorites"
            value={summary.totalFavorites}
            description="Favorite additions"
            icon={Heart}
            color="text-pink-400"
          />
          <MetricCard
            title="Watchlist"
            value={summary.totalWatchlist}
            description="Watchlist additions"
            icon={Bookmark}
            color="text-emerald-400"
          />
        </div>
      </section>

      {/* Daily activity chart */}
      <DailyActivityChart data={dailyActivity} />

      {/* Engagement rankings */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-white">User Engagement Rankings</h2>
          <p className="mt-1 text-xs text-gray-500">
            Top ten users in each engagement category.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <RankingCard
            title="Most Active Users"
            description="Ranked by watch history entries"
            users={rankings.mostActiveUsers}
            metric="totalWatchHistory"
            icon={Activity}
          />

          <RankingCard
            title="Highest Recorded Watch Progress"
            description="Ranked by summed watch-history progress"
            users={rankings.highestWatchTimeUsers}
            metric="totalWatchTimeSeconds"
            icon={Clock}
            formatMetric={formatDuration}
          />

          <RankingCard
            title="Most Reviews"
            description="Users with the most submitted reviews"
            users={rankings.mostReviewingUsers}
            metric="totalReviews"
            icon={Star}
          />

          <RankingCard
            title="Most Favorites"
            description="Users with the most favorite entries"
            users={rankings.mostFavoritedUsers}
            metric="totalFavorites"
            icon={Heart}
          />
        </div>
      </section>

      {/* Recent user activity */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-semibold text-white">Recent User Activity</h2>
            <p className="mt-1 text-xs text-gray-500">
              {formatNumber(totalActivities)} matching activities
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing || loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-4">
          <label className="text-xs text-gray-400" htmlFor="activity-filter">
            Activity type
          </label>

          <select
            id="activity-filter"
            value={activityFilter}
            onChange={(event) => {
              setActivityFilter(event.target.value as ActivityType | "");
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#15161d] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
          >
            <option value="">All activities</option>
            <option value="USER_REGISTERED">User registered</option>
            <option value="MOVIE_VIEWED">Movie viewed</option>
            <option value="REVIEW_SUBMITTED">Review submitted</option>
            <option value="FAVORITE_ADDED">Favorite added</option>
            <option value="WATCHLIST_ADDED">Watchlist added</option>
          </select>

          <button
            type="button"
            onClick={() => void handleApplyFilters()}
            disabled={loading}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-medium text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
          >
            Apply Activity Filter
          </button>
        </div>

        {error && (
          <p className="border-b border-red-500/20 bg-red-500/5 px-5 py-3 text-sm text-red-400">
            {error}
          </p>
        )}

        {activities.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Activity size={35} className="mx-auto mb-3 text-gray-600" />
            <h3 className="font-medium text-white">No activity found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Try changing the selected dates or activity type.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">User</th>
                  <th className="px-5 py-4 font-medium">Activity</th>
                  <th className="px-5 py-4 font-medium">Description</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.06]">
                {activities.map((item) => (
                  <tr key={`${item.activity}-${item.id}-${item.createdAt}`}>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-white">
                        {item.userName || "Unknown user"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.userEmail || item.userId || "-"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <ActivityBadge activity={item.activity} />
                    </td>

                    <td className="max-w-sm px-5 py-4 text-sm text-gray-300">
                      {item.description || "No description"}
                      {item.movieTitle && (
                        <p className="mt-1 text-xs text-gray-500">
                          Movie: {item.movieTitle}
                        </p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-400">
                      {formatDate(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
          <p className="text-xs text-gray-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePageChange(page - 1)}
              disabled={page <= 1 || loading}
              aria-label="Previous page"
              className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:bg-white/10 disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              type="button"
              onClick={() => void handlePageChange(page + 1)}
              disabled={page >= totalPages || loading}
              aria-label="Next page"
              className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:bg-white/10 disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
