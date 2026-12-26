import { apiFetch } from "./api";

export interface AdminDashboardStats {
    totalUsers: number;
    totalMovies: number;
    totalReviews: number;
    totalWatchlistEntries: number;
    totalFavorites: number;
    totalMovieViews: number;
    totalWatchHistory: number;
}

export interface AdminMovie {
    id?: string;
    movieId?: string;
    title: string;
    posterUrl?: string | null;
    genre?: string | null;
    rating?: number | string | null;
    totalViews?: number;
}

export interface AdminGenre {
    genre: string | null;
    totalMovies: number;
}

export interface AdminDailyView {
    date: string;
    totalViews: number;
}

export interface AdminRecentUser {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
}

export interface AdminMonthlyRegistration {
    month: string;
    totalUsers: number;
}

export interface AdminDashboardData {
    stats: AdminDashboardStats;
    mostWatched: AdminMovie[];
    topRated: AdminMovie[];
    genres: AdminGenre[];
    dailyViews: AdminDailyView[];
    recentUsers: AdminRecentUser[];
    monthlyRegistrations: AdminMonthlyRegistration[];
}

interface StatsResponse {
    success: boolean;
    statistics: AdminDashboardStats;
}

interface MoviesResponse {
    success: boolean;
    count: number;
    movies: AdminMovie[];
}

interface GenreResponse {
    success: boolean;
    count: number;
    genres: AdminGenre[];
}

interface DailyViewsResponse {
    success: boolean;
    count: number;
    dailyViews: AdminDailyView[];
}

interface RecentUsersResponse {
    success: boolean;
    count: number;
    users: AdminRecentUser[];
}

interface MonthlyRegistrationsResponse {
    success: boolean;
    data: AdminMonthlyRegistration[];
}

export async function getAdminDashboard(): Promise<AdminDashboardData> {
    const [
        statsResponse,
        mostWatchedResponse,
        topRatedResponse,
        genresResponse,
        dailyViewsResponse,
        recentUsersResponse,
        monthlyRegistrationsResponse,
    ] = await Promise.all([
        apiFetch<StatsResponse>("/admin-dashboard/stats"),
        apiFetch<MoviesResponse>("/admin-dashboard/most-watched"),
        apiFetch<MoviesResponse>("/admin-dashboard/top-rated"),
        apiFetch<GenreResponse>("/admin-dashboard/movies-by-genre"),
        apiFetch<DailyViewsResponse>("/admin-dashboard/daily-views"),
        apiFetch<RecentUsersResponse>("/admin-dashboard/recent-users"),
        apiFetch<MonthlyRegistrationsResponse>("/admin-dashboard/monthly-registrations"),
    ]);

    return {
        stats: statsResponse.statistics,
        mostWatched: mostWatchedResponse.movies,
        topRated: topRatedResponse.movies,
        genres: genresResponse.genres,
        dailyViews: dailyViewsResponse.dailyViews,
        recentUsers: recentUsersResponse.users,
        monthlyRegistrations: monthlyRegistrationsResponse.data,
    };
}
