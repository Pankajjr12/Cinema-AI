
import { apiFetch } from "./api";

export interface AdminActivity {
    id: string;
    userId?: string | null;
    userName?: string | null;
    userEmail?: string | null;
    movieId?: string | null;
    movieTitle?: string | null;
    activity: string;
    description?: string | null;
    createdAt: string;
}

export interface ActivityPagination {
    totalActivities: number;
    totalPages: number;
    currentPage: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface RecentActivityResponse {
    success: boolean;
    pagination: ActivityPagination;
    filters?: Record<string, unknown>;
    activities: AdminActivity[];
}

export interface ActivityOverview {
    totalActivities: number;
    moviesCreated: number;
    moviesUpdated: number;
    moviesDeleted: number;
    usersUpdated: number;
    userRolesUpdated: number;
    usersDeleted: number;
}

export interface ActivityActionCount {
    action: string;
    totalActivities: number;
}

export interface ActivityOverviewResponse {
    success: boolean;
    statistics: ActivityOverview;
    recentActivity: AdminActivity[];
    activityByAction: ActivityActionCount[];
}

export async function getRecentAdminActivity(
    page = 1,
    limit = 20
): Promise<RecentActivityResponse> {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });

    return apiFetch<RecentActivityResponse>(
        `/admin-dashboard/recent-user-activity?${params.toString()}`
    );
}

export async function getAdminActivityOverview(): Promise<ActivityOverviewResponse> {
    return apiFetch<ActivityOverviewResponse>(
        "/admin-dashboard/activity-overview"
    );
}
