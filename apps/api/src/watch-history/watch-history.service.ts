
import {
    BadRequestException,
    Injectable,
    NotFoundException,
  } from "@nestjs/common";

  import { DatabaseService } from "../database/database.service.js";
  import { watchHistory, movies } from "../database/schema.js";

  import {
    and,
    count,
    desc,
    eq,
    inArray,
    lt,
    notInArray,
    sql,
  } from "drizzle-orm";

  import { randomUUID } from "crypto";

  @Injectable()
  export class WatchHistoryService {
    constructor(private readonly database: DatabaseService) {}

    // Validate watch progress and duration
    private validateProgress(progress: number, duration: number) {
      if (
        !Number.isInteger(progress) ||
        !Number.isInteger(duration) ||
        progress < 0 ||
        duration < 0 ||
        (duration > 0 && progress > duration)
      ) {
        throw new BadRequestException(
          "Invalid watch progress or duration.",
        );
      }
    }

    // Add movie to watch history
    async addToHistory(
      userId: string,
      movieId: string,
      progress = 0,
      duration = 0,
    ) {
      this.validateProgress(progress, duration);

      // Check whether movie exists
      const [movie] = await this.database.db
        .select({ id: movies.id })
        .from(movies)
        .where(eq(movies.id, movieId))
        .limit(1);

      if (!movie) {
        throw new NotFoundException("Movie not found.");
      }

      // Check existing watch history
      const [existing] = await this.database.db
        .select({ id: watchHistory.id })
        .from(watchHistory)
        .where(
          and(
            eq(watchHistory.userId, userId),
            eq(watchHistory.movieId, movieId),
          ),
        )
        .limit(1);

      // Update existing record
      if (existing) {
        await this.database.db
          .update(watchHistory)
          .set({
            progress,
            duration,
            watchedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(watchHistory.id, existing.id));

        return {
          message: "Watch history updated successfully",
        };
      }

      // Insert new record
      try {
        await this.database.db.insert(watchHistory).values({
          id: randomUUID(),
          userId,
          movieId,
          progress,
          duration,
        });
      } catch (error: any) {
        // Handle duplicate record caused by concurrent requests
        if (
          error?.code === "ER_DUP_ENTRY" ||
          error?.cause?.code === "ER_DUP_ENTRY"
        ) {
          const [existingRecord] = await this.database.db
            .select({ id: watchHistory.id })
            .from(watchHistory)
            .where(
              and(
                eq(watchHistory.userId, userId),
                eq(watchHistory.movieId, movieId),
              ),
            )
            .limit(1);

          if (existingRecord) {
            await this.database.db
              .update(watchHistory)
              .set({
                progress,
                duration,
                watchedAt: new Date(),
                updatedAt: new Date(),
              })
              .where(eq(watchHistory.id, existingRecord.id));

            return {
              message: "Watch history updated successfully",
            };
          }
        }

        throw error;
      }

      return {
        message: "Movie added to watch history successfully",
      };
    }

    // Get watch history with pagination
    async getHistory(userId: string, page = 1, limit = 10) {
      const safePage = Number.isInteger(page)
        ? Math.max(1, page)
        : 1;

      const safeLimit = Number.isInteger(limit)
        ? Math.min(100, Math.max(1, limit))
        : 10;

      const offset = (safePage - 1) * safeLimit;

      const [history, totalResult] = await Promise.all([
        this.database.db
          .select()
          .from(watchHistory)
          .where(eq(watchHistory.userId, userId))
          .orderBy(desc(watchHistory.watchedAt))
          .limit(safeLimit)
          .offset(offset),

        this.database.db
          .select({ total: count() })
          .from(watchHistory)
          .where(eq(watchHistory.userId, userId)),
      ]);

      const total = Number(totalResult[0]?.total ?? 0);

      return {
        data: history,
        pagination: {
          total,
          page: safePage,
          limit: safeLimit,
          totalPages: Math.ceil(total / safeLimit),
          hasNextPage: safePage * safeLimit < total,
          hasPreviousPage: safePage > 1,
        },
      };
    }

    // Remove movie from watch history
    async removeFromHistory(userId: string, movieId: string) {
      const [existing] = await this.database.db
        .select({ id: watchHistory.id })
        .from(watchHistory)
        .where(
          and(
            eq(watchHistory.userId, userId),
            eq(watchHistory.movieId, movieId),
          ),
        )
        .limit(1);

      if (!existing) {
        throw new NotFoundException(
          "Watch history record not found.",
        );
      }

      await this.database.db
        .delete(watchHistory)
        .where(eq(watchHistory.id, existing.id));

      return {
        message: "Watch history deleted successfully",
      };
    }

    // Get watch history statistics
    async getStats(userId: string) {
      const [result] = await this.database.db
        .select({
          totalWatched: count(),

          totalMinutesWatched: sql<number>`
            COALESCE(SUM(${watchHistory.progress}), 0)
          `,

          completedMovies: sql<number>`
            COALESCE(
              SUM(
                CASE
                  WHEN ${watchHistory.duration} > 0
                  AND ${watchHistory.progress} >= ${watchHistory.duration}
                  THEN 1
                  ELSE 0
                END
              ),
              0
            )
          `,
        })
        .from(watchHistory)
        .where(eq(watchHistory.userId, userId));

      return {
        totalWatched: Number(result.totalWatched),
        totalMinutesWatched: Number(result.totalMinutesWatched),
        completedMovies: Number(result.completedMovies),
      };
    }

    // Update watch history progress
    async updateProgress(
      userId: string,
      movieId: string,
      progress: number,
      duration: number,
    ) {
      this.validateProgress(progress, duration);

      const [existing] = await this.database.db
        .select({ id: watchHistory.id })
        .from(watchHistory)
        .where(
          and(
            eq(watchHistory.userId, userId),
            eq(watchHistory.movieId, movieId),
          ),
        )
        .limit(1);

      if (!existing) {
        throw new NotFoundException(
          "Watch history record not found.",
        );
      }

      await this.database.db
        .update(watchHistory)
        .set({
          progress,
          duration,
          watchedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(watchHistory.id, existing.id));

      return {
        message: "Watch progress updated successfully",
      };
    }

    // Continue watching with pagination
    async getContinueWatching(
      userId: string,
      page = 1,
      limit = 10,
    ) {
      const safePage = Number.isInteger(page)
        ? Math.max(1, page)
        : 1;

      const safeLimit = Number.isInteger(limit)
        ? Math.min(100, Math.max(1, limit))
        : 10;

      const offset = (safePage - 1) * safeLimit;

      const conditions = and(
        eq(watchHistory.userId, userId),
        lt(watchHistory.progress, watchHistory.duration),
      );

      const [history, totalResult] = await Promise.all([
        this.database.db
          .select({
            id: watchHistory.id,
            movieId: movies.id,
            title: movies.title,
            description: movies.description,
            posterUrl: movies.posterUrl,
            duration: watchHistory.duration,
            progress: watchHistory.progress,
            watchedAt: watchHistory.watchedAt,
          })
          .from(watchHistory)
          .innerJoin(
            movies,
            eq(watchHistory.movieId, movies.id),
          )
          .where(conditions)
          .orderBy(desc(watchHistory.watchedAt))
          .limit(safeLimit)
          .offset(offset),

        this.database.db
          .select({ total: count() })
          .from(watchHistory)
          .where(conditions),
      ]);

      const total = Number(totalResult[0]?.total ?? 0);

      return {
        data: history.map((item) => ({
          ...item,

          progressPercentage:
            item.duration > 0
              ? Math.round(
                  (item.progress / item.duration) * 100,
                )
              : 0,

          remainingMinutes: Math.max(
            item.duration - item.progress,
            0,
          ),
        })),

        pagination: {
          total,
          page: safePage,
          limit: safeLimit,
          totalPages: Math.ceil(total / safeLimit),
          hasNextPage: safePage * safeLimit < total,
          hasPreviousPage: safePage > 1,
        },
      };
    }

    // Personalized movie recommendations
    async getRecommendations(userId: string) {
      const history = await this.database.db
        .select({
          movieId: movies.id,
          genre: movies.genre,
        })
        .from(watchHistory)
        .innerJoin(
          movies,
          eq(watchHistory.movieId, movies.id),
        )
        .where(eq(watchHistory.userId, userId));

      if (history.length === 0) {
        return [];
      }

      const watchedMovieIds = [
        ...new Set(history.map((item) => item.movieId)),
      ];

      const genres = [
        ...new Set(
          history
            .map((item) => item.genre)
            .filter(
              (genre): genre is string =>
                Boolean(genre),
            ),
        ),
      ];

      if (genres.length === 0) {
        return [];
      }

      return this.database.db
        .select()
        .from(movies)
        .where(
          and(
            inArray(movies.genre, genres),
            notInArray(movies.id, watchedMovieIds),
          ),
        )
        .orderBy(desc(movies.rating))
        .limit(20);
    }
  }
