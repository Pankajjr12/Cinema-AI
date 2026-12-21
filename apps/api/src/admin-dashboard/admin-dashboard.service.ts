
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import {
    and,
    asc,
    count,
    desc,
    eq,
    gte,
    like,
    lte,
    or,
    sql,
} from "drizzle-orm";

import { DatabaseService } from "../database/database.service.js";

import {
    adminActivityLogs,
    favorites,
    movies,
    movieViews,
    reviews,
    users,
    watchHistory,
    watchlist,
} from "../database/schema.js";

@Injectable()
export class AdminDashboardService {
    constructor(private readonly database: DatabaseService) { }

    // ==========================================
    // 1. DASHBOARD OVERVIEW STATISTICS
    // ==========================================

    async getDashboardStats() {
        const [
            usersCount,
            moviesCount,
            reviewsCount,
            watchlistCount,
            favoritesCount,
            movieViewsCount,
            watchHistoryCount,
        ] = await Promise.all([
            this.database.db.select({ total: count() }).from(users),
            this.database.db.select({ total: count() }).from(movies),
            this.database.db.select({ total: count() }).from(reviews),
            this.database.db.select({ total: count() }).from(watchlist),
            this.database.db.select({ total: count() }).from(favorites),
            this.database.db.select({ total: count() }).from(movieViews),
            this.database.db.select({ total: count() }).from(watchHistory),
        ]);

        return {
            success: true,
            statistics: {
                totalUsers: Number(usersCount[0]?.total ?? 0),
                totalMovies: Number(moviesCount[0]?.total ?? 0),
                totalReviews: Number(reviewsCount[0]?.total ?? 0),
                totalWatchlistEntries: Number(watchlistCount[0]?.total ?? 0),
                totalFavorites: Number(favoritesCount[0]?.total ?? 0),
                totalMovieViews: Number(movieViewsCount[0]?.total ?? 0),
                totalWatchHistory: Number(watchHistoryCount[0]?.total ?? 0),
            },
        };
    }

    // ==========================================
    // 2. MOST WATCHED MOVIES
    // ==========================================

    async getMostWatchedMovies() {
        const result = await this.database.db
            .select({
                movieId: movies.id,
                title: movies.title,
                posterUrl: movies.posterUrl,
                genre: movies.genre,
                totalViews: count(movieViews.id),
            })
            .from(movieViews)
            .innerJoin(movies, eq(movieViews.movieId, movies.id))
            .groupBy(
                movies.id,
                movies.title,
                movies.posterUrl,
                movies.genre,
            )
            .orderBy(desc(count(movieViews.id)))
            .limit(10);

        return {
            success: true,
            count: result.length,
            movies: result.map((movie) => ({
                ...movie,
                totalViews: Number(movie.totalViews),
            })),
        };
    }

    // ==========================================
    // 3. TOP RATED MOVIES
    // ==========================================

    async getTopRatedMovies() {
        const result = await this.database.db
            .select({
                id: movies.id,
                title: movies.title,
                posterUrl: movies.posterUrl,
                genre: movies.genre,
                rating: movies.rating,
            })
            .from(movies)
            .orderBy(desc(movies.rating))
            .limit(10);

        return {
            success: true,
            count: result.length,
            movies: result,
        };
    }

    // ==========================================
    // 4. MOVIES BY GENRE
    // ==========================================

    async getMoviesByGenre() {
        const result = await this.database.db
            .select({
                genre: movies.genre,
                totalMovies: count(),
            })
            .from(movies)
            .groupBy(movies.genre)
            .orderBy(desc(count()));

        return {
            success: true,
            count: result.length,
            genres: result.map((item) => ({
                genre: item.genre,
                totalMovies: Number(item.totalMovies),
            })),
        };
    }

    // ==========================================
    // 5. DAILY MOVIE VIEWS
    // ==========================================

    async getDailyMovieViews() {
        const result = await this.database.db
            .select({
                date: sql<string>`DATE(${movieViews.viewedAt})`,
                totalViews: count(),
            })
            .from(movieViews)
            .groupBy(sql`DATE(${movieViews.viewedAt})`)
            .orderBy(sql`DATE(${movieViews.viewedAt})`);

        return {
            success: true,
            count: result.length,
            dailyViews: result.map((item) => ({
                date: item.date,
                totalViews: Number(item.totalViews),
            })),
        };
    }

    // ==========================================
    // 6. RECENT REGISTERED USERS
    // ==========================================

    async getRecentUsers() {
        const result = await this.database.db
            .select({
                id: users.id,
                name: users.name,
                email: users.email,
                role: users.role,
                createdAt: users.createdAt,
            })
            .from(users)
            .orderBy(desc(users.createdAt))
            .limit(10);

        return {
            success: true,
            count: result.length,
            users: result,
        };
    }

    // ==========================================
    // 7. MONTHLY USER REGISTRATIONS
    // ==========================================

    async getMonthlyUserRegistrations() {
        const result = await this.database.db
            .select({
                month: sql<string>`DATE_FORMAT(${users.createdAt}, '%Y-%m')`,
                totalUsers: count(),
            })
            .from(users)
            .groupBy(sql`DATE_FORMAT(${users.createdAt}, '%Y-%m')`)
            .orderBy(sql`DATE_FORMAT(${users.createdAt}, '%Y-%m')`);

        return {
            success: true,
            count: result.length,
            monthlyRegistrations: result.map((item) => ({
                month: item.month,
                totalUsers: Number(item.totalUsers),
            })),
        };
    }


    // ==========================================
    // 8. ADMIN USER MANAGEMENT - GET ALL USERS
    // ==========================================

    async getAllUsers(
        page = 1,
        limit = 10,
        search = "",
        role = "",
        emailVerified?: boolean,
        fromDate?: string,
        toDate?: string,
        sortBy = "createdAt",
        sortOrder = "desc",
    ) {
        const currentPage = Math.max(1, page);
        const pageSize = Math.min(100, Math.max(1, limit));
        const offset = (currentPage - 1) * pageSize;

        const conditions = [];

        // Search by name or email
        if (search.trim()) {
            conditions.push(
                or(
                    like(users.name, `%${search.trim()}%`),
                    like(users.email, `%${search.trim()}%`),
                )!,
            );
        }

        // Filter by role
        if (role.trim()) {
            conditions.push(eq(users.role, role.trim()));
        }

        // Filter by email verification
        if (emailVerified !== undefined) {
            conditions.push(eq(users.emailVerified, emailVerified));
        }

        // Filter by registration start date
        if (fromDate) {
            const startDate = new Date(`${fromDate}T00:00:00.000Z`);

            if (Number.isNaN(startDate.getTime())) {
                throw new BadRequestException("Invalid fromDate");
            }

            conditions.push(gte(users.createdAt, startDate));
        }

        // Filter by registration end date
        if (toDate) {
            const endDate = new Date(`${toDate}T23:59:59.999Z`);

            if (Number.isNaN(endDate.getTime())) {
                throw new BadRequestException("Invalid toDate");
            }

            conditions.push(lte(users.createdAt, endDate));
        }

        // Validate date range
        if (fromDate && toDate && fromDate > toDate) {
            throw new BadRequestException(
                "fromDate cannot be later than toDate",
            );
        }

        const whereCondition =
            conditions.length > 0 ? and(...conditions) : undefined;

        // Count users
        const [totalResult] = await this.database.db
            .select({ total: count() })
            .from(users)
            .where(whereCondition);

        // Sorting
        const sortColumns = {
            name: users.name,
            email: users.email,
            createdAt: users.createdAt,
        };

        const sortColumn =
            sortColumns[sortBy as keyof typeof sortColumns] ?? users.createdAt;

        const sortDirection =
            sortOrder === "asc" ? asc : desc;

        // Get users
        const result = await this.database.db
            .select({
                id: users.id,
                name: users.name,
                email: users.email,
                role: users.role,
                emailVerified: users.emailVerified,
                createdAt: users.createdAt,
            })
            .from(users)
            .where(whereCondition)
            .orderBy(sortDirection(sortColumn))
            .limit(pageSize)
            .offset(offset);

        const total = Number(totalResult?.total ?? 0);

        return {
            success: true,
            pagination: {
                total,
                page: currentPage,
                limit: pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
            filters: {
                search,
                role,
                emailVerified,
                fromDate,
                toDate,
                sortBy,
                sortOrder,
            },
            users: result,
        };
    }

    // ==========================================
    // 9. GET USER DETAILS
    // ==========================================

    async getUserDetails(userId: string) {
        const [user] = await this.database.db
            .select({
                id: users.id,
                name: users.name,
                email: users.email,
                role: users.role,
                emailVerified: users.emailVerified,
                createdAt: users.createdAt,
            })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1);

        if (!user) {
            throw new NotFoundException("User not found");
        }

        const [
            reviewsCount,
            watchlistCount,
            favoritesCount,
            watchHistoryCount,
        ] = await Promise.all([
            this.database.db.select({ total: count() })
                .from(reviews)
                .where(eq(reviews.userId, userId)),

            this.database.db.select({ total: count() })
                .from(watchlist)
                .where(eq(watchlist.userId, userId)),

            this.database.db.select({ total: count() })
                .from(favorites)
                .where(eq(favorites.userId, userId)),

            this.database.db.select({ total: count() })
                .from(watchHistory)
                .where(eq(watchHistory.userId, userId)),
        ]);

        return {
            success: true,
            user,
            activity: {
                totalReviews: Number(reviewsCount[0]?.total ?? 0),
                totalWatchlistEntries: Number(watchlistCount[0]?.total ?? 0),
                totalFavorites: Number(favoritesCount[0]?.total ?? 0),
                totalWatchHistory: Number(watchHistoryCount[0]?.total ?? 0),
            },
        };
    }

    async getUserReviews(
        userId: string,
        page = 1,
        limit = 10,
    ) {
        const currentPage = Math.max(1, page);
        const pageSize = Math.min(100, Math.max(1, limit));
        const offset = (currentPage - 1) * pageSize;

        const [user] = await this.database.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1);

        if (!user) {
            throw new NotFoundException("User not found");
        }

        const [totalResult] = await this.database.db
            .select({ total: count() })
            .from(reviews)
            .where(eq(reviews.userId, userId));

        const result = await this.database.db
            .select({
                reviewId: reviews.id,
                rating: reviews.rating,
                reviewText: reviews.reviewText,
                createdAt: reviews.createdAt,
                updatedAt: reviews.updatedAt,
                movie: {
                    id: movies.id,
                    title: movies.title,
                    posterUrl: movies.posterUrl,
                    genre: movies.genre,
                },
            })
            .from(reviews)
            .innerJoin(movies, eq(reviews.movieId, movies.id))
            .where(eq(reviews.userId, userId))
            .orderBy(desc(reviews.createdAt))
            .limit(pageSize)
            .offset(offset);

        const total = Number(totalResult?.total ?? 0);

        return {
            success: true,
            pagination: {
                total,
                page: currentPage,
                limit: pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
            reviews: result,
        };
    }

    // ==========================================
    // 11. GET USER WATCH HISTORY
    // ==========================================

    async getUserWatchHistory(
        userId: string,
        page = 1,
        limit = 10,
    ) {
        const currentPage = Math.max(1, page);
        const pageSize = Math.min(100, Math.max(1, limit));
        const offset = (currentPage - 1) * pageSize;

        const [user] = await this.database.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1);

        if (!user) {
            throw new NotFoundException("User not found");
        }

        const [totalResult] = await this.database.db
            .select({ total: count() })
            .from(watchHistory)
            .where(eq(watchHistory.userId, userId));

        const result = await this.database.db
            .select({
                id: watchHistory.id,
                progress: watchHistory.progress,
                duration: watchHistory.duration,
                watchedAt: watchHistory.watchedAt,
                createdAt: watchHistory.createdAt,
                movie: {
                    id: movies.id,
                    title: movies.title,
                    posterUrl: movies.posterUrl,
                    genre: movies.genre,
                    duration: movies.duration,
                },
            })
            .from(watchHistory)
            .innerJoin(movies, eq(watchHistory.movieId, movies.id))
            .where(eq(watchHistory.userId, userId))
            .orderBy(desc(watchHistory.watchedAt))
            .limit(pageSize)
            .offset(offset);

        const total = Number(totalResult?.total ?? 0);

        return {
            success: true,
            pagination: {
                total,
                page: currentPage,
                limit: pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
            watchHistory: result,
        };
    }

    // ==========================================
    // 12. GET USER WATCHLIST
    // ==========================================

    async getUserWatchlist(
        userId: string,
        page = 1,
        limit = 10,
    ) {
        const currentPage = Math.max(1, page);
        const pageSize = Math.min(100, Math.max(1, limit));
        const offset = (currentPage - 1) * pageSize;

        const [user] = await this.database.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1);

        if (!user) {
            throw new NotFoundException("User not found");
        }

        const [totalResult] = await this.database.db
            .select({ total: count() })
            .from(watchlist)
            .where(eq(watchlist.userId, userId));

        const result = await this.database.db
            .select({
                watchlistId: watchlist.id,
                addedAt: watchlist.createdAt,
                movie: {
                    id: movies.id,
                    title: movies.title,
                    posterUrl: movies.posterUrl,
                    genre: movies.genre,
                    rating: movies.rating,
                    duration: movies.duration,
                },
            })
            .from(watchlist)
            .innerJoin(movies, eq(watchlist.movieId, movies.id))
            .where(eq(watchlist.userId, userId))
            .orderBy(desc(watchlist.createdAt))
            .limit(pageSize)
            .offset(offset);

        const total = Number(totalResult?.total ?? 0);

        return {
            success: true,
            pagination: {
                total,
                page: currentPage,
                limit: pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
            watchlist: result,
        };
    }

    // ==========================================
    // 13. GET USER FAVORITES
    // ==========================================

    async getUserFavorites(
        userId: string,
        page = 1,
        limit = 10,
    ) {
        const currentPage = Math.max(1, page);
        const pageSize = Math.min(100, Math.max(1, limit));
        const offset = (currentPage - 1) * pageSize;

        const [user] = await this.database.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1);

        if (!user) {
            throw new NotFoundException("User not found");
        }

        const [totalResult] = await this.database.db
            .select({ total: count() })
            .from(favorites)
            .where(eq(favorites.userId, userId));

        const result = await this.database.db
            .select({
                favoriteId: favorites.id,
                addedAt: favorites.createdAt,
                movie: {
                    id: movies.id,
                    title: movies.title,
                    posterUrl: movies.posterUrl,
                    genre: movies.genre,
                    rating: movies.rating,
                    duration: movies.duration,
                },
            })
            .from(favorites)
            .innerJoin(movies, eq(favorites.movieId, movies.id))
            .where(eq(favorites.userId, userId))
            .orderBy(desc(favorites.createdAt))
            .limit(pageSize)
            .offset(offset);

        const total = Number(totalResult?.total ?? 0);

        return {
            success: true,
            pagination: {
                total,
                page: currentPage,
                limit: pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
            favorites: result,
        };
    }


    // ==========================================
    // 14. ADMIN ACTIVITY OVERVIEW
    // ==========================================

    async getAdminActivityOverview() {
        const [
            totalResult,
            moviesCreated,
            moviesUpdated,
            moviesDeleted,
            usersUpdated,
            userRolesUpdated,
            usersDeleted,
            recentActivity,
            activityByAction,
        ] = await Promise.all([
            // Total activities
            this.database.db
                .select({ total: count() })
                .from(adminActivityLogs),

            // Movies created
            this.database.db
                .select({ total: count() })
                .from(adminActivityLogs)
                .where(eq(adminActivityLogs.action, "CREATE_MOVIE")),

            // Movies updated
            this.database.db
                .select({ total: count() })
                .from(adminActivityLogs)
                .where(eq(adminActivityLogs.action, "UPDATE_MOVIE")),

            // Movies deleted
            this.database.db
                .select({ total: count() })
                .from(adminActivityLogs)
                .where(eq(adminActivityLogs.action, "DELETE_MOVIE")),

            // Users updated
            this.database.db
                .select({ total: count() })
                .from(adminActivityLogs)
                .where(eq(adminActivityLogs.action, "UPDATE_USER")),

            // User roles updated
            this.database.db
                .select({ total: count() })
                .from(adminActivityLogs)
                .where(eq(adminActivityLogs.action, "UPDATE_USER_ROLE")),

            // Users deleted
            this.database.db
                .select({ total: count() })
                .from(adminActivityLogs)
                .where(eq(adminActivityLogs.action, "DELETE_USER")),

            // Latest 10 activities
            this.database.db
                .select({
                    id: adminActivityLogs.id,
                    adminUserId: adminActivityLogs.adminUserId,
                    adminName: users.name,
                    action: adminActivityLogs.action,
                    entityType: adminActivityLogs.entityType,
                    entityId: adminActivityLogs.entityId,
                    description: adminActivityLogs.description,
                    createdAt: adminActivityLogs.createdAt,
                })
                .from(adminActivityLogs)
                .leftJoin(
                    users,
                    eq(adminActivityLogs.adminUserId, users.id),
                )
                .orderBy(desc(adminActivityLogs.createdAt))
                .limit(10),

            // Activities grouped by action
            this.database.db
                .select({
                    action: adminActivityLogs.action,
                    totalActivities: count(),
                })
                .from(adminActivityLogs)
                .groupBy(adminActivityLogs.action)
                .orderBy(desc(count())),
        ]);

        return {
            success: true,

            statistics: {
                totalActivities: Number(totalResult[0]?.total ?? 0),

                moviesCreated: Number(moviesCreated[0]?.total ?? 0),
                moviesUpdated: Number(moviesUpdated[0]?.total ?? 0),
                moviesDeleted: Number(moviesDeleted[0]?.total ?? 0),

                usersUpdated: Number(usersUpdated[0]?.total ?? 0),
                userRolesUpdated: Number(userRolesUpdated[0]?.total ?? 0),
                usersDeleted: Number(usersDeleted[0]?.total ?? 0),
            },

            recentActivity,

            activityByAction: activityByAction.map((item) => ({
                action: item.action,
                totalActivities: Number(item.totalActivities),
            })),
        };
    }



    // ==========================================
    // 15. USER ACTIVITY ANALYTICS
    // ==========================================

    async getUserActivityAnalytics(userId: string) {
        const [user] = await this.database.db
            .select({
                id: users.id,
                name: users.name,
                email: users.email,
                role: users.role,
            })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1);

        if (!user) {
            throw new NotFoundException("User not found");
        }

        const [
            reviewsCount,
            watchlistCount,
            favoritesCount,
            watchHistoryCount,
            movieViewsCount,
            watchTimeResult,
        ] = await Promise.all([
            this.database.db
                .select({ total: count() })
                .from(reviews)
                .where(eq(reviews.userId, userId)),

            this.database.db
                .select({ total: count() })
                .from(watchlist)
                .where(eq(watchlist.userId, userId)),

            this.database.db
                .select({ total: count() })
                .from(favorites)
                .where(eq(favorites.userId, userId)),

            this.database.db
                .select({ total: count() })
                .from(watchHistory)
                .where(eq(watchHistory.userId, userId)),

            this.database.db
                .select({ total: count() })
                .from(movieViews)
                .where(eq(movieViews.userId, userId)),

            this.database.db
                .select({
                    totalProgress: sql<number>`COALESCE(SUM(${watchHistory.progress}), 0)`,
                    totalDuration: sql<number>`COALESCE(SUM(${watchHistory.duration}), 0)`,
                })
                .from(watchHistory)
                .where(eq(watchHistory.userId, userId)),
        ]);

        const totalWatchTimeSeconds = Number(
            watchTimeResult[0]?.totalProgress ?? 0,
        );

        return {
            success: true,
            user,
            analytics: {
                totalReviews: Number(reviewsCount[0]?.total ?? 0),
                totalWatchlistEntries: Number(watchlistCount[0]?.total ?? 0),
                totalFavorites: Number(favoritesCount[0]?.total ?? 0),
                totalWatchHistory: Number(watchHistoryCount[0]?.total ?? 0),
                totalMovieViews: Number(movieViewsCount[0]?.total ?? 0),
                totalWatchTimeSeconds,
                totalWatchTimeMinutes: Math.floor(
                    totalWatchTimeSeconds / 60,
                ),
                totalRecordedDurationSeconds: Number(
                    watchTimeResult[0]?.totalDuration ?? 0,
                ),
            },
        };
    }


    // ==========================================
    // 16. USER ENGAGEMENT RANKINGS
    // ==========================================

    async getUserEngagementRankings() {
        const [
            mostActiveUsers,
            highestWatchTimeUsers,
            mostReviewingUsers,
            mostFavoritedUsers,
        ] = await Promise.all([
            this.database.db
                .select({
                    userId: users.id,
                    name: users.name,
                    email: users.email,
                    totalWatchHistory: count(watchHistory.id),
                })
                .from(watchHistory)
                .innerJoin(users, eq(watchHistory.userId, users.id))
                .groupBy(users.id, users.name, users.email)
                .orderBy(desc(count(watchHistory.id)))
                .limit(10),

            this.database.db
                .select({
                    userId: users.id,
                    name: users.name,
                    email: users.email,
                    totalWatchTimeSeconds: sql<number>`COALESCE(SUM(${watchHistory.progress}), 0)`,
                })
                .from(watchHistory)
                .innerJoin(users, eq(watchHistory.userId, users.id))
                .groupBy(users.id, users.name, users.email)
                .orderBy(
                    desc(sql`COALESCE(SUM(${watchHistory.progress}), 0)`),
                )
                .limit(10),

            this.database.db
                .select({
                    userId: users.id,
                    name: users.name,
                    email: users.email,
                    totalReviews: count(reviews.id),
                })
                .from(reviews)
                .innerJoin(users, eq(reviews.userId, users.id))
                .groupBy(users.id, users.name, users.email)
                .orderBy(desc(count(reviews.id)))
                .limit(10),

            this.database.db
                .select({
                    userId: users.id,
                    name: users.name,
                    email: users.email,
                    totalFavorites: count(favorites.id),
                })
                .from(favorites)
                .innerJoin(users, eq(favorites.userId, users.id))
                .groupBy(users.id, users.name, users.email)
                .orderBy(desc(count(favorites.id)))
                .limit(10),
        ]);

        return {
            success: true,
            mostActiveUsers: mostActiveUsers.map((item) => ({
                ...item,
                totalWatchHistory: Number(item.totalWatchHistory),
            })),
            highestWatchTimeUsers: highestWatchTimeUsers.map((item) => ({
                ...item,
                totalWatchTimeSeconds: Number(item.totalWatchTimeSeconds),
            })),
            mostReviewingUsers: mostReviewingUsers.map((item) => ({
                ...item,
                totalReviews: Number(item.totalReviews),
            })),
            mostFavoritedUsers: mostFavoritedUsers.map((item) => ({
                ...item,
                totalFavorites: Number(item.totalFavorites),
            })),
        };
    }

    // ==========================================
    // 17. RECENT USER ACTIVITY TIMELINE
    // ==========================================



    async getRecentUserActivity(
        limit = 30,
        activity?: string,
        userId?: string,
        fromDate?: string,
        toDate?: string,
        page = 1,
    ) {
        // ==========================================
        // 1. PAGINATION
        // ==========================================

        const safeLimit = Math.min(
            Math.max(Number(limit) || 30, 1),
            100,
        );

        const safePage = Math.max(
            Number(page) || 1,
            1,
        );

        // Fetch enough records to calculate the requested page.
        const fetchLimit = Math.min(
            safeLimit * safePage,
            5000,
        );

        // ==========================================
        // 2. DATE VALIDATION
        // ==========================================

        const from = fromDate ? new Date(fromDate) : undefined;
        const to = toDate ? new Date(toDate) : undefined;

        if (from && Number.isNaN(from.getTime())) {
            throw new BadRequestException("Invalid fromDate");
        }

        if (to && Number.isNaN(to.getTime())) {
            throw new BadRequestException("Invalid toDate");
        }

        // Include the complete ending date for YYYY-MM-DD.
        if (
            to &&
            toDate &&
            /^\d{4}-\d{2}-\d{2}$/.test(toDate)
        ) {
            to.setUTCHours(23, 59, 59, 999);
        }

        if (from && to && from > to) {
            throw new BadRequestException(
                "fromDate cannot be later than toDate",
            );
        }

        // ==========================================
        // 3. ACTIVITY VALIDATION
        // ==========================================

        const allowedActivities = [
            "USER_REGISTERED",
            "MOVIE_VIEWED",
            "REVIEW_SUBMITTED",
            "FAVORITE_ADDED",
            "WATCHLIST_ADDED",
        ];

        if (
            activity &&
            !allowedActivities.includes(activity)
        ) {
            throw new BadRequestException(
                "Invalid activity type",
            );
        }

        // ==========================================
        // 4. FETCH ACTIVITY DATA
        // ==========================================

        const [
            registrations,
            movieViewsData,
            reviewsData,
            favoritesData,
            watchlistData,
        ] = await Promise.all([

            // USER REGISTRATIONS
            this.database.db
                .select({
                    id: users.id,
                    userId: users.id,
                    userName: users.name,
                    userEmail: users.email,
                    movieId: sql<string | null>`NULL`,
                    movieTitle: sql<string | null>`NULL`,
                    activity: sql<string>`'USER_REGISTERED'`,
                    description: sql<string>`'New user registered'`,
                    createdAt: users.createdAt,
                })
                .from(users)
                .where(
                    userId ? eq(users.id, userId) : undefined,
                )
                .orderBy(desc(users.createdAt))
                .limit(fetchLimit),

            // MOVIE VIEWS
            this.database.db
                .select({
                    id: movieViews.id,
                    userId: movieViews.userId,
                    userName: users.name,
                    userEmail: users.email,
                    movieId: movies.id,
                    movieTitle: movies.title,
                    activity: sql<string>`'MOVIE_VIEWED'`,
                    description: sql<string>`CONCAT('Watched ', ${movies.title})`,
                    createdAt: movieViews.viewedAt,
                })
                .from(movieViews)
                .innerJoin(
                    movies,
                    eq(movieViews.movieId, movies.id),
                )
                .leftJoin(
                    users,
                    eq(movieViews.userId, users.id),
                )
                .where(
                    userId
                        ? eq(movieViews.userId, userId)
                        : undefined,
                )
                .orderBy(desc(movieViews.viewedAt))
                .limit(fetchLimit),

            // REVIEWS
            this.database.db
                .select({
                    id: reviews.id,
                    userId: users.id,
                    userName: users.name,
                    userEmail: users.email,
                    movieId: movies.id,
                    movieTitle: movies.title,
                    activity: sql<string>`'REVIEW_SUBMITTED'`,
                    description: sql<string>`CONCAT('Reviewed ', ${movies.title})`,
                    createdAt: reviews.createdAt,
                })
                .from(reviews)
                .innerJoin(
                    users,
                    eq(reviews.userId, users.id),
                )
                .innerJoin(
                    movies,
                    eq(reviews.movieId, movies.id),
                )
                .where(
                    userId ? eq(reviews.userId, userId) : undefined,
                )
                .orderBy(desc(reviews.createdAt))
                .limit(fetchLimit),

            // FAVORITES
            this.database.db
                .select({
                    id: favorites.id,
                    userId: users.id,
                    userName: users.name,
                    userEmail: users.email,
                    movieId: movies.id,
                    movieTitle: movies.title,
                    activity: sql<string>`'FAVORITE_ADDED'`,
                    description: sql<string>`CONCAT('Added ', ${movies.title}, ' to favorites')`,
                    createdAt: favorites.createdAt,
                })
                .from(favorites)
                .innerJoin(
                    users,
                    eq(favorites.userId, users.id),
                )
                .innerJoin(
                    movies,
                    eq(favorites.movieId, movies.id),
                )
                .where(
                    userId ? eq(favorites.userId, userId) : undefined,
                )
                .orderBy(desc(favorites.createdAt))
                .limit(fetchLimit),

            // WATCHLIST
            this.database.db
                .select({
                    id: watchlist.id,
                    userId: users.id,
                    userName: users.name,
                    userEmail: users.email,
                    movieId: movies.id,
                    movieTitle: movies.title,
                    activity: sql<string>`'WATCHLIST_ADDED'`,
                    description: sql<string>`CONCAT('Added ', ${movies.title}, ' to watchlist')`,
                    createdAt: watchlist.createdAt,
                })
                .from(watchlist)
                .innerJoin(
                    users,
                    eq(watchlist.userId, users.id),
                )
                .innerJoin(
                    movies,
                    eq(watchlist.movieId, movies.id),
                )
                .where(
                    userId ? eq(watchlist.userId, userId) : undefined,
                )
                .orderBy(desc(watchlist.createdAt))
                .limit(fetchLimit),
        ]);

        // ==========================================
        // 5. COMBINE ALL ACTIVITIES
        // ==========================================

        const allActivities = [
            ...registrations,
            ...movieViewsData,
            ...reviewsData,
            ...favoritesData,
            ...watchlistData,
        ];

        // ==========================================
        // 6. APPLY FILTERS AND SORT
        // ==========================================

        const activities = allActivities
            .filter((item) => {
                const itemDate = new Date(
                    item.createdAt,
                ).getTime();

                if (
                    activity &&
                    item.activity !== activity
                ) {
                    return false;
                }

                if (
                    from &&
                    itemDate < from.getTime()
                ) {
                    return false;
                }

                if (
                    to &&
                    itemDate > to.getTime()
                ) {
                    return false;
                }

                return true;
            })
            .sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
            );

        // ==========================================
        // 7. PAGINATION RESULTS
        // ==========================================

        const totalActivities = activities.length;

        const totalPages = Math.ceil(
            totalActivities / safeLimit,
        );

        const paginatedActivities = activities.slice(
            (safePage - 1) * safeLimit,
            safePage * safeLimit,
        );

        // ==========================================
        // 8. RESPONSE
        // ==========================================

        return {
            success: true,

            pagination: {
                totalActivities,
                totalPages,
                currentPage: safePage,
                limit: safeLimit,
                hasNextPage: safePage < totalPages,
                hasPreviousPage: safePage > 1,
            },

            filters: {
                activity: activity ?? null,
                userId: userId ?? null,
                fromDate: fromDate ?? null,
                toDate: toDate ?? null,
            },

            activities: paginatedActivities,
        };
    }

    //Get Summary Details From Activities
    async getActivitySummary(fromDate?: string, toDate?: string) {

        //validate dates
        const from = fromDate ? new Date(fromDate) : undefined;
        const to = toDate ? new Date(toDate) : undefined;

        if (from && Number.isNaN(from.getTime())) {
            throw new BadRequestException("Invalid from Date")
        }

        if (to && Number.isNaN(to.getTime())) {
            throw new BadRequestException("Invalid to Date")
        }

        if (
            to &&
            toDate &&
            /^\d{4}-\d{2}-\d{2}$/.test(toDate) //yyyy - mm - dd format
        ) {
            to.setUTCHours(23, 59, 59, 999);
        }

        if (from && to && from > to) {
            throw new BadRequestException(
                "fromDate cannot be later than toDate",
            );
        }

        //Date Filter
        const dateFilter = (value: any) =>
            and(
                from ? gte(value, from) : undefined,
                to ? lte(value, to) : undefined,
            )

        //count registrations
        const [registrations, movieViewsCount, reviewsCount, favoritesCount, watchlistCount] = await Promise.all([
            this.database.db
                .select({ total: count() })
                .from(users)
                .where(dateFilter(users.createdAt)),

            this.database.db
                .select({ total: count() })
                .from(movieViews)
                .where(dateFilter(movieViews.viewedAt)),

            this.database.db
                .select({ total: count() })
                .from(reviews)
                .where(dateFilter(reviews.createdAt)),

            this.database.db
                .select({ total: count() })
                .from(favorites)
                .where(dateFilter(favorites.createdAt)),

            this.database.db
                .select({ total: count() })
                .from(watchlist)
                .where(dateFilter(watchlist.createdAt)),
        ]);

        const summary = {
            totalRegistrations: Number(registrations[0]?.total ?? 0),
            totalMovieViews: Number(movieViewsCount[0]?.total ?? 0),
            totalReviews: Number(reviewsCount[0]?.total ?? 0),
            totalFavorites: Number(favoritesCount[0]?.total ?? 0),
            totalWatchlist: Number(watchlistCount[0]?.total ?? 0),
        };

        return {
            success: true,
            message: "Activity summary retrieved successfuly.",
            filters: {
                fromDate: fromDate ?? null,
                toDate: toDate ?? null,
            },
            summary
        }
    }

    //Get Daily Acitvity in Chunks
    // ==========================================
    // 19. DAILY ACTIVITY BREAKDOWN
    // ==========================================

    async getDailyActivityBreakdown(
        fromDate?: string,
        toDate?: string,
    ) {
        // ==========================================
        // 1. DATE VALIDATION
        // ==========================================

        const from = fromDate
            ? new Date(fromDate)
            : undefined;

        const to = toDate
            ? new Date(toDate)
            : undefined;

        if (from && Number.isNaN(from.getTime())) {
            throw new BadRequestException("Invalid fromDate");
        }

        if (to && Number.isNaN(to.getTime())) {
            throw new BadRequestException("Invalid toDate");
        }

        // Include the complete ending date.
        if (
            to &&
            toDate &&
            /^\d{4}-\d{2}-\d{2}$/.test(toDate)
        ) {
            to.setUTCHours(23, 59, 59, 999);
        }

        if (from && to && from > to) {
            throw new BadRequestException(
                "fromDate cannot be later than toDate",
            );
        }

        // ==========================================
        // 2. DATE FILTER
        // ==========================================

        const dateFilter = (column: any) =>
            and(
                from ? gte(column, from) : undefined,
                to ? lte(column, to) : undefined,
            );

        // ==========================================
        // 3. FETCH DAILY ACTIVITY COUNTS
        // ==========================================

        const [
            registrations,
            movieViewsData,
            reviewsData,
            favoritesData,
            watchlistData,
        ] = await Promise.all([

            // DAILY USER REGISTRATIONS
            this.database.db
                .select({
                    date: sql<string>`DATE(${users.createdAt})`,
                    total: count(),
                })
                .from(users)
                .where(dateFilter(users.createdAt))
                .groupBy(sql`DATE(${users.createdAt})`)
                .orderBy(sql`DATE(${users.createdAt})`),

            // DAILY MOVIE VIEWS
            this.database.db
                .select({
                    date: sql<string>`DATE(${movieViews.viewedAt})`,
                    total: count(),
                })
                .from(movieViews)
                .where(dateFilter(movieViews.viewedAt))
                .groupBy(sql`DATE(${movieViews.viewedAt})`)
                .orderBy(sql`DATE(${movieViews.viewedAt})`),

            // DAILY REVIEWS
            this.database.db
                .select({
                    date: sql<string>`DATE(${reviews.createdAt})`,
                    total: count(),
                })
                .from(reviews)
                .where(dateFilter(reviews.createdAt))
                .groupBy(sql`DATE(${reviews.createdAt})`)
                .orderBy(sql`DATE(${reviews.createdAt})`),

            // DAILY FAVORITES
            this.database.db
                .select({
                    date: sql<string>`DATE(${favorites.createdAt})`,
                    total: count(),
                })
                .from(favorites)
                .where(dateFilter(favorites.createdAt))
                .groupBy(sql`DATE(${favorites.createdAt})`)
                .orderBy(sql`DATE(${favorites.createdAt})`),

            // DAILY WATCHLIST ADDITIONS
            this.database.db
                .select({
                    date: sql<string>`DATE(${watchlist.createdAt})`,
                    total: count(),
                })
                .from(watchlist)
                .where(dateFilter(watchlist.createdAt))
                .groupBy(sql`DATE(${watchlist.createdAt})`)
                .orderBy(sql`DATE(${watchlist.createdAt})`),
        ]);

        // ==========================================
        // 4. CREATE DAILY ACTIVITY MAP
        // ==========================================

        type DailyActivity = {
            date: string;
            totalRegistrations: number;
            totalMovieViews: number;
            totalReviews: number;
            totalFavorites: number;
            totalWatchlistAdditions: number;
        };

        const dailyMap = new Map<string, DailyActivity>();

        const getDay = (date: string): DailyActivity => {
            const dateKey = String(date).slice(0, 10);

            if (!dailyMap.has(dateKey)) {
                dailyMap.set(dateKey, {
                    date: dateKey,
                    totalRegistrations: 0,
                    totalMovieViews: 0,
                    totalReviews: 0,
                    totalFavorites: 0,
                    totalWatchlistAdditions: 0,
                });
            }

            return dailyMap.get(dateKey)!;
        };

        // ==========================================
        // 5. MERGE REGISTRATIONS
        // ==========================================

        for (const item of registrations) {
            const day = getDay(item.date);

            day.totalRegistrations = Number(item.total);
        }

        // ==========================================
        // 6. MERGE MOVIE VIEWS
        // ==========================================

        for (const item of movieViewsData) {
            const day = getDay(item.date);

            day.totalMovieViews = Number(item.total);
        }

        // ==========================================
        // 7. MERGE REVIEWS
        // ==========================================

        for (const item of reviewsData) {
            const day = getDay(item.date);

            day.totalReviews = Number(item.total);
        }

        // ==========================================
        // 8. MERGE FAVORITES
        // ==========================================

        for (const item of favoritesData) {
            const day = getDay(item.date);

            day.totalFavorites = Number(item.total);
        }

        // ==========================================
        // 9. MERGE WATCHLIST ADDITIONS
        // ==========================================

        for (const item of watchlistData) {
            const day = getDay(item.date);

            day.totalWatchlistAdditions = Number(item.total);
        }

        // ==========================================
        // 10. SORT DAILY ACTIVITY
        // ==========================================

        const dailyActivity = Array
            .from(dailyMap.values())
            .sort((a, b) => a.date.localeCompare(b.date));

        // ==========================================
        // 11. CALCULATE TOTALS
        // ==========================================

        const totals = dailyActivity.reduce(
            (result, item) => {
                result.totalRegistrations += item.totalRegistrations;
                result.totalMovieViews += item.totalMovieViews;
                result.totalReviews += item.totalReviews;
                result.totalFavorites += item.totalFavorites;
                result.totalWatchlistAdditions +=
                    item.totalWatchlistAdditions;

                return result;
            },
            {
                totalRegistrations: 0,
                totalMovieViews: 0,
                totalReviews: 0,
                totalFavorites: 0,
                totalWatchlistAdditions: 0,
            },
        );

        // ==========================================
        // 12. RESPONSE
        // ==========================================

        return {
            success: true,
            message: "Daily activity breakdown retrieved successfully",

            filters: {
                fromDate: fromDate ?? null,
                toDate: toDate ?? null,
            },

            totals,

            totalDays: dailyActivity.length,

            dailyActivity,
        };
    }

}
