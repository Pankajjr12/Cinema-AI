import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { DatabaseService } from "../database/database.service.js";
import { movies, watchlist } from "../database/schema.js";
import { and, desc, eq } from "drizzle-orm";
import { randomUUID } from "crypto";

@Injectable()
export class WatchlistService {

    constructor(private readonly database: DatabaseService) { }

    // add to watchlist
    async add(userId: string, movieId: string) {
        const [movie] = await this.database.db
            .select({ id: movies.id })
            .from(movies)
            .where(eq(movies.id, movieId))
            .limit(1)

        if (!movie) {
            throw new NotFoundException("Movie not found.");
        }

        const [existing] = await this.database.db
            .select({ id: watchlist.id })
            .from(watchlist)
            .where(
                and(
                    eq(watchlist.userId, userId),
                    eq(watchlist.movieId, movieId)
                ),
            )
            .limit(1);

        if (existing) {
            throw new ConflictException("Movie already exists in your watchlist.")
        }

        try {
            await this.database.db.insert(watchlist).values({
                id: randomUUID(),
                userId,
                movieId,
            });
        } catch (error: any) {
            if (error?.code === "ER_DUP_ENTRY") {
                throw new ConflictException(
                    "Movie already exists in your watchlist.",
                );
            }

            throw error;
        }

        return {
            success: true,
            message: "Movie added to watchlist",
        }
    }

    //find all watchlist
    async findAll(userId: string) {
        const result = await this.database.db
            .select({
                id: watchlist.id,
                movieId: movies.id,
                title: movies.title,
                description: movies.description,
                genre: movies.genre,
                posterUrl: movies.posterUrl,
                rating: movies.rating,
                addedAt: watchlist.createdAt,
            })

            .from(watchlist)
            .innerJoin(movies, eq(watchlist.movieId, movies.id))
            .where(eq(watchlist.userId, userId))
            .orderBy(desc(watchlist.createdAt));

        return {
            success: true,
            count: result.length,
            movies: result,
        }
    }

    //remove from watchlist
    async remove(userId: string, movieId: string) {
        const [existing] = await this.database.db
            .select({ id: watchlist.id })
            .from(watchlist)
            .where(
                and(
                    eq(watchlist.userId, userId),
                    eq(watchlist.movieId, movieId)
                ),
            )
            .limit(1);

        if (!existing) {
            throw new NotFoundException("Movie not found in your watchlist.")
        }

        await this.database.db
            .delete(watchlist)
            .where(eq(watchlist.id, existing.id))

        return {
            success: true,
            message: "Movie removed from watchlist",
        };

    }

    //bool type check the watchlist exist or not
    async check(userId: string, movieId: string) {
        const [existing] = await this.database.db
            .select({ id: watchlist.id })
            .from(watchlist)
            .where(
                and(
                    eq(watchlist.userId, userId),
                    eq(watchlist.movieId, movieId)
                ),
            )
            .limit(1);

        return {
            success: true,
            inWatchlist: !!existing,
        };
    }
}