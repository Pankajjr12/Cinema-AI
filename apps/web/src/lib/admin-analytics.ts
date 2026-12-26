import { apiFetch } from "./api";

export interface EngagementUser {
  userId: string;
  name: string;
  email: string;
  totalWatchHistory?: number;
  totalWatchTimeSeconds?: number;
  totalReviews?: number;
  totalFavorites?: number;
}

export interface EngagementRankingsResponse {
  success: boolean;
  mostActiveUsers: EngagementUser[];
  highestWatchTimeUsers: EngagementUser[];
  mostReviewingUsers: EngagementUser[];
  mostFavoritedUsers: EngagementUser[];
}

export interface UserActivityAnalytics {
  totalReviews: number;
  totalWatchlistEntries: number;
  totalFavorites: number;
  totalWatchHistory: number;
  totalMovieViews: number;
  totalWatchTimeSeconds: number;
  totalWatchTimeMinutes: number;
  totalRecordedDurationSeconds: number;
}

export interface UserActivityAnalyticsResponse {
  success: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  analytics: UserActivityAnalytics;
}

export interface ActivitySummary {
  totalRegistrations: number;
  totalMovieViews: number;
  totalReviews: number;
  totalFavorites: number;
  totalWatchlist: number;
}

export interface ActivitySummaryResponse {
  success: boolean;
  message: string;
  filters: {
    fromDate: string | null;
    toDate: string | null;
  };
  summary: ActivitySummary;
}

export interface DailyActivity {
  date: string;
  totalRegistrations: number;
  totalMovieViews: number;
  totalReviews: number;
  totalFavorites: number;
  totalWatchlistAdditions: number;
}

export interface DailyActivityResponse {
  success: boolean;
  message: string;
  filters: {
    fromDate: string | null;
    toDate: string | null;
  };
  totals: {
    totalRegistrations: number;
    totalMovieViews: number;
    totalReviews: number;
    totalFavorites: number;
    totalWatchlistAdditions: number;
  };
  totalDays: number;
  dailyActivity: DailyActivity[];
}

export type ActivityType =
  | "USER_REGISTERED"
  | "MOVIE_VIEWED"
  | "REVIEW_SUBMITTED"
  | "FAVORITE_ADDED"
  | "WATCHLIST_ADDED";

export interface RecentActivity {
  id: string;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  movieId: string | null;
  movieTitle: string | null;
  activity: ActivityType;
  description: string;
  createdAt: string;
}

export interface RecentActivityResponse {
  success: boolean;
  pagination: {
    totalActivities: number;
    totalPages: number;
    currentPage: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  filters: {
    activity: string | null;
    userId: string | null;
    fromDate: string | null;
    toDate: string | null;
  };
  activities: RecentActivity[];
}

function buildDateQuery(fromDate?: string, toDate?: string) {
  const params = new URLSearchParams();

  if (fromDate) params.set("fromDate", fromDate);
  if (toDate) params.set("toDate", toDate);

  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function getEngagementRankings() {
  return apiFetch<EngagementRankingsResponse>(
    "/admin-dashboard/user-engagement-rankings",
  );
}

export async function getActivitySummary(
  fromDate?: string,
  toDate?: string,
) {
  return apiFetch<ActivitySummaryResponse>(
    `/admin-dashboard/activity-summary${buildDateQuery(fromDate, toDate)}`,
  );
}

export async function getDailyActivity(
  fromDate?: string,
  toDate?: string,
) {
  return apiFetch<DailyActivityResponse>(
    `/admin-dashboard/daily-activity${buildDateQuery(fromDate, toDate)}`,
  );
}

export async function getRecentActivity(
  page = 1,
  limit = 10,
  activity?: ActivityType | "",
  fromDate?: string,
  toDate?: string,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (activity) params.set("activity", activity);
  if (fromDate) params.set("fromDate", fromDate);
  if (toDate) params.set("toDate", toDate);

  return apiFetch<RecentActivityResponse>(
    `/admin-dashboard/recent-user-activity?${params.toString()}`,
  );
}

export async function getUserActivityAnalytics(userId: string) {
  return apiFetch<UserActivityAnalyticsResponse>(
    `/admin-dashboard/users/${encodeURIComponent(userId)}/activity-analytics`,
  );
}

