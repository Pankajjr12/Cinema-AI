"use client";

import {
  Activity,
  Eye,
  Film,
  Heart,
  MessageSquare,
  Star,
  Users,
  Bookmark,
  RefreshCw,
} from "lucide-react";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminStatCard from "@/components/admin/AdminStatCard";
import AdminLoading from "@/components/admin/AdminLoading";
import AdminError from "@/components/admin/AdminError";
import { useAdminDashboard } from "@/hooks/useAdminDashboard";

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMonth(value: string) {
  if (!value) return "—";

  const date = new Date(`${value}-01T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex min-h-32 items-center justify-center text-sm text-gray-500">
      {message}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { data, loading, error, refresh } = useAdminDashboard();

  if (loading && !data) {
    return <AdminLoading message="Loading CINPLEX dashboard..." />;
  }

  if (error && !data) {
    return <AdminError message={error} onRetry={refresh} />;
  }

  if (!data) {
    return (
      <AdminError message="Dashboard data is unavailable." onRetry={refresh} />
    );
  }

  const stats = data.stats;

  const maxDailyViews = Math.max(
    ...data.dailyViews.map((item) => item.totalViews),
    1
  );

  const maxMonthlyUsers = Math.max(
    ...data.monthlyRegistrations.map((item) => item.totalUsers),
    1
  );

  const maxGenreMovies = Math.max(
    ...data.genres.map((item) => item.totalMovies),
    1
  );

  return (
    <div className="space-y-9">
      <AdminPageHeader
        title="Dashboard Overview"
        description="Monitor your CINPLEX platform, users, movies and engagement."
        action={
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.06] px-4 py-3 text-sm text-red-300">
          {error} Showing the previously loaded dashboard data.
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-5 flex items-center gap-2">
          <Activity size={18} className="text-red-400" />
          <h2 className="text-lg font-semibold text-white">
            Platform Statistics
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            title="Total Users"
            value={stats.totalUsers}
            description="Registered platform users"
            icon={Users}
            iconColor="text-blue-400"
          />

          <AdminStatCard
            title="Total Movies"
            value={stats.totalMovies}
            description="Movies available on CINPLEX"
            icon={Film}
            iconColor="text-red-400"
          />

          <AdminStatCard
            title="Total Reviews"
            value={stats.totalReviews}
            description="Reviews submitted by users"
            icon={MessageSquare}
            iconColor="text-yellow-400"
          />

          <AdminStatCard
            title="Movie Views"
            value={stats.totalMovieViews}
            description="Recorded movie views"
            icon={Eye}
            iconColor="text-purple-400"
          />

          <AdminStatCard
            title="Watchlist Entries"
            value={stats.totalWatchlistEntries}
            description="Movies saved to watchlists"
            icon={Bookmark}
            iconColor="text-cyan-400"
          />

          <AdminStatCard
            title="Favorites"
            value={stats.totalFavorites}
            description="Movies marked as favorites"
            icon={Heart}
            iconColor="text-pink-400"
          />

          <AdminStatCard
            title="Watch History"
            value={stats.totalWatchHistory}
            description="Recorded viewing history entries"
            icon={Activity}
            iconColor="text-green-400"
          />
        </div>
      </section>

      {/* Most Watched and Top Rated */}
      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.07] bg-[#11121a] p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Most-Watched Movies
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Movies with the highest recorded views
              </p>
            </div>
            <Eye size={20} className="text-red-400" />
          </div>

          {data.mostWatched.length === 0 ? (
            <EmptyState message="No movie view data available." />
          ) : (
            <div className="space-y-4">
              {data.mostWatched.slice(0, 5).map((movie, index) => (
                <div
                  key={movie.movieId ?? movie.id ?? movie.title}
                  className="flex items-center gap-4"
                >
                  <span className="w-5 text-sm font-bold text-gray-500">
                    {index + 1}
                  </span>

                  {movie.posterUrl ? (
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      className="h-14 w-11 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-11 items-center justify-center rounded-lg bg-white/5">
                      <Film size={18} className="text-gray-500" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {movie.title}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {movie.genre || "Uncategorized"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-semibold text-white">
                      {(movie.totalViews ?? 0).toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-gray-500">Views</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#11121a] p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Top-Rated Movies
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Highest-rated movies on the platform
              </p>
            </div>
            <Star size={20} className="text-yellow-400" />
          </div>

          {data.topRated.length === 0 ? (
            <EmptyState message="No movie ratings available." />
          ) : (
            <div className="space-y-4">
              {data.topRated.slice(0, 5).map((movie, index) => (
                <div
                  key={movie.id ?? movie.movieId ?? movie.title}
                  className="flex items-center gap-4"
                >
                  <span className="w-5 text-sm font-bold text-gray-500">
                    {index + 1}
                  </span>

                  {movie.posterUrl ? (
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      className="h-14 w-11 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-11 items-center justify-center rounded-lg bg-white/5">
                      <Film size={18} className="text-gray-500" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {movie.title}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {movie.genre || "Uncategorized"}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-sm font-semibold text-yellow-400">
                    <Star size={15} fill="currentColor" />
                    {Number(movie.rating ?? 0).toFixed(1)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Daily Views */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#11121a] p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white">
            Daily Movie Views
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Recorded viewing activity over time
          </p>
        </div>

        {data.dailyViews.length === 0 ? (
          <EmptyState message="No daily view data available." />
        ) : (
          <div className="flex h-64 items-end gap-3 overflow-x-auto pb-2">
            {data.dailyViews.map((item) => {
              const height = Math.max(
                (item.totalViews / maxDailyViews) * 100,
                3
              );

              return (
                <div
                  key={item.date}
                  className="flex h-full min-w-10 flex-1 flex-col items-center justify-end gap-2"
                  title={`${item.date}: ${item.totalViews} views`}
                >
                  <span className="text-[10px] font-semibold text-gray-400">
                    {item.totalViews}
                  </span>

                  <div className="flex h-full w-full items-end">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-red-700 to-red-400 transition-all hover:brightness-125"
                      style={{ height: `${height}%` }}
                    />
                  </div>

                  <span className="max-w-14 truncate text-[10px] text-gray-500">
                    {item.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Genre Distribution */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#11121a] p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white">Movies by Genre</h2>
          <p className="mt-1 text-xs text-gray-500">
            Distribution of movies across genres
          </p>
        </div>

        {data.genres.length === 0 ? (
          <EmptyState message="No genre data available." />
        ) : (
          <div className="space-y-5">
            {data.genres.map((genre, index) => (
              <div key={`${genre.genre ?? "unknown"}-${index}`}>
                <div className="mb-2 flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-gray-300">
                    {genre.genre || "Uncategorized"}
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {genre.totalMovies}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-400"
                    style={{
                      width: `${(genre.totalMovies / maxGenreMovies) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Monthly Registrations */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#11121a] p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white">
            Monthly Registrations
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            New user registrations by month
          </p>
        </div>

        {data.monthlyRegistrations.length === 0 ? (
          <EmptyState message="No registration data available." />
        ) : (
          <div className="space-y-5">
            {data.monthlyRegistrations.map((item) => (
              <div key={item.month}>
                <div className="mb-2 flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-gray-300">
                    {formatMonth(item.month)}
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {item.totalUsers}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-700 to-blue-400"
                    style={{
                      width: `${(item.totalUsers / maxMonthlyUsers) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Users */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#11121a]">
        <div className="border-b border-white/[0.07] p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Recent Users</h2>
              <p className="mt-1 text-xs text-gray-500">
                Latest users registered on CINPLEX
              </p>
            </div>
            <Users size={20} className="text-blue-400" />
          </div>
        </div>

        {data.recentUsers.length === 0 ? (
          <EmptyState message="No registered users available." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead>
                <tr className="border-b border-white/[0.06] text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-6 py-4 font-semibold">User</th>
                  <th className="px-6 py-4 font-semibold">Email</th>
                  <th className="px-6 py-4 font-semibold">Role</th>
                  <th className="px-6 py-4 font-semibold">Joined</th>
                </tr>
              </thead>

              <tbody>
                {data.recentUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600/15 text-sm font-bold text-red-400">
                          {user.name?.charAt(0)?.toUpperCase() || "U"}
                        </div>
                        <span className="text-sm font-medium text-white">
                          {user.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-400">
                      {user.email}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          user.role === "admin"
                            ? "bg-red-500/10 text-red-400"
                            : "bg-white/[0.06] text-gray-400"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-400">
                      {formatDate(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
