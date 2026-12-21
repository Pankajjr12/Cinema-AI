
import { Controller, Get, Query, UseGuards, Param } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AdminUsersQueryDto } from "./dto/admin-users-query.dto.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";

import { AdminDashboardService } from "./admin-dashboard.service.js";

@ApiTags("Admin Dashboard")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin")
@Controller("admin-dashboard")
export class AdminDashboardController {
    constructor(
        private readonly adminDashboardService: AdminDashboardService,
    ) { }

    // 1. Dashboard Statistics
    @Get("stats")
    getDashboardStats() {
        return this.adminDashboardService.getDashboardStats();
    }

    // 2. Most Watched Movies
    @Get("most-watched")
    getMostWatchedMovies() {
        return this.adminDashboardService.getMostWatchedMovies();
    }

    // 3. Top Rated Movies
    @Get("top-rated")
    getTopRatedMovies() {
        return this.adminDashboardService.getTopRatedMovies();
    }

    // 4. Movies By Genre
    @Get("movies-by-genre")
    getMoviesByGenre() {
        return this.adminDashboardService.getMoviesByGenre();
    }

    // 5. Daily Movie Views
    @Get("daily-views")
    getDailyMovieViews() {
        return this.adminDashboardService.getDailyMovieViews();
    }

    // 6. Recent Users
    @Get("recent-users")
    getRecentUsers() {
        return this.adminDashboardService.getRecentUsers();
    }

    // 7. Monthly User Registrations
    @Get("monthly-registrations")
    getMonthlyUserRegistrations() {
        return this.adminDashboardService.getMonthlyUserRegistrations();
    }

    // 8. Get All Users
    @Get("users")
    getAllUsers(@Query() query: AdminUsersQueryDto) {
        const verifiedFilter =
            query.emailVerified === undefined
                ? undefined
                : query.emailVerified === "true";

        return this.adminDashboardService.getAllUsers(
            query.page,
            query.limit,
            query.search,
            query.role ?? "",
            verifiedFilter,
            query.fromDate,
            query.toDate,
            query.sortBy,
            query.sortOrder,
        );
    }

    // 9. Get User Details
    @Get("users/:userId")
    getUserDetails(
        @Param("userId") userId: string,
    ) {
        return this.adminDashboardService.getUserDetails(userId);
    }

    @Get("users/:userId/reviews")
    getUserReviews(
        @Param("userId") userId: string,
        @Query("page") page = "1",
        @Query("limit") limit = "10",
    ) {
        return this.adminDashboardService.getUserReviews(
            userId,
            Number(page),
            Number(limit),
        );
    }

    // 11. Get User Watch History
    @Get("users/:userId/watch-history")
    getUserWatchHistory(
        @Param("userId") userId: string,
        @Query("page") page = "1",
        @Query("limit") limit = "10",
    ) {
        return this.adminDashboardService.getUserWatchHistory(
            userId,
            Number(page),
            Number(limit),
        );
    }

    // 12. Get User Watchlist
    @Get("users/:userId/watchlist")
    getUserWatchlist(
        @Param("userId") userId: string,
        @Query("page") page = "1",
        @Query("limit") limit = "10",
    ) {
        return this.adminDashboardService.getUserWatchlist(
            userId,
            Number(page),
            Number(limit),
        );
    }

    // 13. Get User Favorites
    @Get("users/:userId/favorites")
    getUserFavorites(
        @Param("userId") userId: string,
        @Query("page") page = "1",
        @Query("limit") limit = "10",
    ) {
        return this.adminDashboardService.getUserFavorites(
            userId,
            Number(page),
            Number(limit),
        );
    }


    // 14. Admin Activity Overview
    @Get("activity-overview")
    getAdminActivityOverview() {
        return this.adminDashboardService.getAdminActivityOverview();
    }


    // 15. User Activity Analytics
    @Get("users/:userId/activity-analytics")
    getUserActivityAnalytics(
        @Param("userId") userId: string,
    ) {
        return this.adminDashboardService.getUserActivityAnalytics(userId);
    }

    // 16. User Engagement Rankings
    @Get("user-engagement-rankings")
    getUserEngagementRankings() {
        return this.adminDashboardService.getUserEngagementRankings();
    }


    @Get("recent-user-activity")
    getRecentUserActivity(
        @Query("limit") limit?: string,
        @Query("activity") activity?: string,
        @Query("userId") userId?: string,
        @Query("fromDate") fromDate?: string,
        @Query("toDate") toDate?: string,
        @Query("page") page?: string,
    ) {
        return this.adminDashboardService.getRecentUserActivity(
            limit ? Number(limit) : 30,
            activity,
            userId,
            fromDate,
            toDate,
            page ? Number(page) : 1,
        );
    }

    //Get Summary Controller
    @Get("activity-summary")
    getActivitySummary(
        @Query("fromDate") fromDate?: string,
        @Query("toDate") toDate?: string,
    ) {
        return this.adminDashboardService.getActivitySummary(fromDate, toDate);
    }

    @Get("daily-activity")
    getDailyActivityBreakdown(
        @Query("fromDate") fromDate?: string,
        @Query("toDate") toDate?: string,
    ) {
        return this.adminDashboardService.getDailyActivityBreakdown(
            fromDate,
            toDate,
        );
    }
}
