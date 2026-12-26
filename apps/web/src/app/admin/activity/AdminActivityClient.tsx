"use client";
import AdminError from "@/components/admin/AdminError";
import AdminLoading from "@/components/admin/AdminLoading";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  ActivityOverview,
  AdminActivity,
  getAdminActivityOverview,
  getRecentAdminActivity,
} from "@/lib/admin-activity";
import {
  Activity,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";

const PAGE_SIZE = 20;
const EMPTY_OVERVIEW: ActivityOverview = {
  totalActivities: 0,
  moviesCreated: 0,
  moviesUpdated: 0,
  moviesDeleted: 0,
  usersUpdated: 0,
  userRolesUpdated: 0,
  usersDeleted: 0,
};

function formatDate(date?: string) {
  if (!date) return "-";
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getActivityStyle(activity: string) {
  const value = activity.toLowerCase();

  if (value.includes("delete")) {
    return {
      label: activity,
      className: "bg-red-500/10 text-red-400",
      icon: Trash2,
    };
  }

  if (value.includes("movie") || value.includes("film")) {
    return {
      label: activity,
      className: "bg-purple-500/10 text-purple-300",
      icon: Film,
    };
  }

  if (value.includes("role") || value.includes("admin")) {
    return {
      label: activity,
      className: "bg-amber-500/10 text-amber-400",
      icon: ShieldCheck,
    };
  }

  if (value.includes("user")) {
    return {
      label: activity,
      className: "bg-blue-500/10 text-blue-400",
      icon: Users,
    };
  }

  return {
    label: activity,
    className: "bg-gray-500/10 text-gray-300",
    icon: Activity,
  };
}

function ActivityRow({ item }: { item: AdminActivity }) {
  const style = getActivityStyle(item.activity || "Activity");
  const Icon = style.icon;

  return (
    <tr className="transition hover:bg-white/[0.025]">
      <td className="px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg bg-white/[0.05] p-2 text-gray-300">
            <Icon size={16} />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-medium text-white">
              {item.userName || "Unknown user"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {item.userEmail || item.userId || "No user information"}
            </p>
          </div>
        </div>
      </td>

      <td className="px-5 py-4">
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${style.className}`}
        >
          {style.label}
        </span>
      </td>

      <td className="max-w-sm px-5 py-4">
        <p className="text-sm text-gray-300">
          {item.description || "No description available"}
        </p>

        {item.movieTitle && (
          <p className="mt-1 text-xs text-gray-500">Movie: {item.movieTitle}</p>
        )}
      </td>

      <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-400">
        <span className="flex items-center gap-2">
          <Clock size={13} className="text-gray-500" />
          {formatDate(item.createdAt)}
        </span>
      </td>
    </tr>
  );
}

export default function AdminActivityPage() {
  const [overview, setOverview] = useState<ActivityOverview>(EMPTY_OVERVIEW);

  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalActivities, setTotalActivities] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadActivity = useCallback(
    async (requestedPage = page) => {
      try {
        setError("");

        const [overviewResponse, activityResponse] = await Promise.all([
          getAdminActivityOverview(),
          getRecentAdminActivity(requestedPage, PAGE_SIZE),
        ]);

        setOverview(overviewResponse.statistics ?? EMPTY_OVERVIEW);
        setActivities(activityResponse.activities ?? []);
        setTotalPages(
          Math.max(1, activityResponse.pagination?.totalPages ?? 1)
        );
        setTotalActivities(activityResponse.pagination?.totalActivities ?? 0);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to load activity logs.";

        setError(message);
        toast.error(message);
      }
    },
    [page]
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        setLoading(true);
        setError("");

        const [overviewResponse, activityResponse] = await Promise.all([
          getAdminActivityOverview(),
          getRecentAdminActivity(1, PAGE_SIZE),
        ]);

        if (!active) return;

        setOverview(overviewResponse.statistics ?? EMPTY_OVERVIEW);
        setActivities(activityResponse.activities ?? []);
        setTotalPages(
          Math.max(1, activityResponse.pagination?.totalPages ?? 1)
        );
        setTotalActivities(activityResponse.pagination?.totalActivities ?? 0);
      } catch (err) {
        if (!active) return;

        const message =
          err instanceof Error ? err.message : "Unable to load activity logs.";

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

  async function handleRefresh() {
    try {
      setRefreshing(true);
      await loadActivity(page);
    } finally {
      setRefreshing(false);
    }
  }

  async function handlePageChange(nextPage: number) {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) {
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await getRecentAdminActivity(nextPage, PAGE_SIZE);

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
    return <AdminLoading message="Loading activity logs..." />;
  }

  if (error && activities.length === 0) {
    return <AdminError message={error} onRetry={() => void handleRefresh()} />;
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Activity Logs"
        description="Monitor administrative actions and account activity across CINPLEX."
      />

      {/* Overview cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Total Activities</p>
            <Activity size={21} className="text-purple-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {overview.totalActivities}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Recorded administrative actions
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Movies Created</p>
            <Film size={21} className="text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {overview.moviesCreated}
          </p>
          <p className="mt-1 text-xs text-gray-500">New movie records</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Movies Updated</p>
            <Film size={21} className="text-blue-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {overview.moviesUpdated}
          </p>
          <p className="mt-1 text-xs text-gray-500">Movie record changes</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Users Deleted</p>
            <Trash2 size={21} className="text-red-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {overview.usersDeleted}
          </p>
          <p className="mt-1 text-xs text-gray-500">Deleted user accounts</p>
        </div>
      </div>

      {/* Additional statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <p className="text-xs text-gray-500">Movies Deleted</p>
          <p className="mt-2 text-2xl font-semibold text-white">
            {overview.moviesDeleted}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <p className="text-xs text-gray-500">Users Updated</p>
          <p className="mt-2 text-2xl font-semibold text-white">
            {overview.usersUpdated}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <p className="text-xs text-gray-500">Role Changes</p>
          <p className="mt-2 text-2xl font-semibold text-white">
            {overview.userRolesUpdated}
          </p>
        </div>
      </div>

      {/* Activity table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-semibold text-white">Recent Activity</h2>
            <p className="mt-1 text-xs text-gray-500">
              {totalActivities} recorded activities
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

        {error && (
          <div className="flex items-center gap-2 border-b border-red-500/20 bg-red-500/5 px-5 py-3 text-sm text-red-400">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {activities.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Activity size={36} className="mx-auto mb-3 text-gray-600" />
            <h3 className="font-medium text-white">No activity recorded</h3>
            <p className="mt-1 text-sm text-gray-500">
              Administrative actions will appear here when recorded.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">User</th>
                  <th className="px-5 py-4 font-medium">Action</th>
                  <th className="px-5 py-4 font-medium">Description</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.06]">
                {activities.map((item) => (
                  <ActivityRow key={item.id} item={item} />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
          <p className="text-xs text-gray-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePageChange(page - 1)}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:bg-white/10 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              type="button"
              onClick={() => void handlePageChange(page + 1)}
              disabled={page >= totalPages || loading}
              className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:bg-white/10 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
