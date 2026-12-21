import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { favorites, movies } from '../database/schema.js';
import { and, count, desc, eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

@Injectable()
export class FavoritesService {

    constructor(private readonly database: DatabaseService) { }

    //Add to favorites
    async addFavorite(userId: string, movieId: string) {
        const [movie] = await this.database.db
            .select()
            .from(movies)
            .where(eq(movies.id, movieId))
            .limit(1);

        if (!movie) {
            throw new NotFoundException("Movie not found");
        }

        const [existingFavorite] = await this.database.db
            .select()
            .from(favorites)
            .where(
                and(
                    eq(favorites.userId, userId),
                    eq(favorites.movieId, movieId),
                ),
            )
            .limit(1);

        if (existingFavorite) {
            throw new ConflictException(
                "Movie is already in your favorites",
            );

        }

        try {
            await this.database.db.insert(favorites).values({
                id: randomUUID(),
                userId,
                movieId,
            })
        } catch (error: any) {
            if (error?.code === "ER_DUP_ENTRY") {
                throw new ConflictException(
                    "Movie is already in your favorites",
                );
            }
            throw error;
        }
        return {
            success: true,
            message: "Movie added to favorites successfully"
        };

    }

    //Get All favorite
    async getFavorites(userId: string) {
        const favoriteMovies = await this.database.db
            .select({
                favoriteId: favorites.id,
                addedAt: favorites.createdAt,
                movie: movies
            })
            .from(favorites)
            .innerJoin(
                movies,
                eq(favorites.movieId, movies.id)
            )
            .where(eq(favorites.userId, userId))
            .orderBy(desc(favorites.createdAt));

        return {
            success: true,
            count: favoriteMovies.length,
            movies: favoriteMovies,
        }
    }

    //Remove from favorite
    async removeFavorite(userId: string, movieId: string) {
        const [favorite] = await this.database.db
            .select({ id: favorites.id })
            .from(favorites)
            .where(
                and(
                    eq(favorites.userId, userId),
                    eq(favorites.movieId, movieId)
                ),
            )
            .limit(1);

        if (!favorite) {
            throw new NotFoundException("Movie not found in your favorites")
        }

        await this.database.db.delete(favorites)
            .where(eq(favorites.id, favorite.id))

        return {
            success: true,
            message: "Movie removed from favorites",
        }
    }

    //check favorite
    async checkFavorite(userId: string, movieId: string) {
        const [movie] = await this.database.db
            .select()
            .from(favorites)
            .where(
                and(
                    eq(favorites.userId, userId),
                    eq(favorites.movieId, movieId)
                ),
            ).limit(1);

        if (!movie) {
            throw new NotFoundException("Movie not found");
        }

        const [favorite] = await this.database.db
            .select()
            .from(favorites)
            .where(
                and(
                    eq(favorites.userId, userId),
                    eq(favorites.movieId, movieId)
                ),
            ).limit(1);

        return {
            success: true,
            movieId,
            isFavorite: Boolean(favorite)
        }
    }

    //get total favorites count
    async getFavoritesCount(userId: string) {
        const [result] = await this.database.db
            .select({ total: count() })
            .from(favorites)
            .where(eq(favorites.userId, userId));

        return {
            success: true,
            totalFavorites: Number(result?.total ?? 0)
        }
    }
}
