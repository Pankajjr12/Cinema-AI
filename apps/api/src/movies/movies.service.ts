
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";

import {
  eq,
  like,
  and,
  or,
  count,
  asc,
  desc,
  gte,
  lte,
  lt,
  sql,
} from "drizzle-orm";


import { randomUUID, createHash } from "node:crypto";
import { DatabaseService } from "../database/database.service.js";
import { RedisService } from "../redis/redis.service.js";
import { movies, movieViews } from "../database/schema.js";
import { CreateMovieDto } from "./dto/create-movie.dto.js";
import { UpdateMovieDto } from "./dto/update-movie.dto.js";
import { MovieQueryDto } from "./dto/movie-query.dto.js";
import { TrailersService } from "../trailers/trailers.service.js";

@Injectable()
export class MoviesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly trailersService: TrailersService,
    private readonly redis: RedisService,
  ) { }


  private buildCacheKey(prefix: string, value?: unknown): string {
    if (value === undefined) {
      return prefix;
    }

    const hash = createHash("sha256")
      .update(JSON.stringify(value))
      .digest("hex");

    return `${prefix}:${hash}`;
  }

  private async invalidateMovieCaches(): Promise<void> {
    await Promise.all([
      this.redis.delByPattern("cinema:movies:list:*"),
      this.redis.del("cinema:movies:genres"),
      this.redis.delByPattern("cinema:movies:detail:*"),
      this.redis.delByPattern("cinema:movies:trending:*"),
      this.redis.delByPattern("cinema:movies:top-rated:*"),
      this.redis.delByPattern("cinema:movies:related:*"),
    ]);
  }


  // Create movie
  async create(dto: CreateMovieDto) {
    const movieId = randomUUID();

    await this.database.db.insert(movies).values({
      id: movieId,
      title: dto.title,
      description: dto.description ?? null,
      releaseDate: dto.releaseDate
        ? new Date(dto.releaseDate)
        : null,
      duration: dto.duration ?? null,
      genre: dto.genre ?? null,
      posterUrl: dto.posterUrl ?? null,
      trailerUrl: dto.trailerUrl ?? null,
      rating: dto.rating ?? null,
    });

    await this.invalidateMovieCaches();

    return {
      success: true,
      message: "Movie created successfully",
      movieId,
    };
  }


  // Get all movies with search, filters, sorting and pagination
  async findAll(query: MovieQueryDto) {

    const cacheKey = this.buildCacheKey(
      "cinema:movies:list",
      {
        search: query.search?.trim() || "",
        genre: query.genre?.trim() || "",
        year: query.year ?? null,
        minRating: query.minRating ?? null,
        maxRating: query.maxRating ?? null,
        page: query.page ?? 1,
        limit: query.limit ?? 10,
        sortBy: query.sortBy ?? "title",
        sortOrder: query.sortOrder ?? "desc",
      },
    );

    const cached = await this.redis.get<any>(cacheKey);

    if (cached !== null) {
      return cached;
    }

    const page = Math.max(
      1,
      Math.floor(Number(query.page) || 1),
    );

    const limit = Math.min(
      100,
      Math.max(1, Math.floor(Number(query.limit) || 10)),
    );

    const offset = (page - 1) * limit;
    const conditions = [];

    // Search across title, description and genre
    if (query.search?.trim()) {
      const searchTerm = `%${query.search.trim()}%`;

      conditions.push(
        or(
          like(movies.title, searchTerm),
          like(movies.description, searchTerm),
          like(movies.genre, searchTerm),
        ),
      );
    }

    // Match an individual genre in comma-separated genre values
    if (query.genre?.trim()) {
      const normalizedGenre = query.genre
        .trim()
        .replace(/\s+/g, "");

      if (normalizedGenre) {
        conditions.push(
          sql`CONCAT(',', REPLACE(COALESCE(${movies.genre}, ''), ' ', ''), ',') LIKE ${`%,${normalizedGenre},%`}`,
        );
      }
    }

    // Filter by release year
    if (query.year !== undefined) {
      const startDate = new Date(
        Date.UTC(query.year, 0, 1),
      );

      const endDate = new Date(
        Date.UTC(query.year + 1, 0, 1),
      );

      conditions.push(gte(movies.releaseDate, startDate));
      conditions.push(lt(movies.releaseDate, endDate));
    }

    // Filter by minimum rating
    if (query.minRating !== undefined) {
      conditions.push(
        gte(movies.rating, query.minRating),
      );
    }

    // Filter by maximum rating
    if (query.maxRating !== undefined) {
      conditions.push(
        lte(movies.rating, query.maxRating),
      );
    }

    if (
      query.minRating !== undefined &&
      query.maxRating !== undefined &&
      query.minRating > query.maxRating
    ) {
      throw new BadRequestException(
        "Minimum rating cannot be greater than maximum rating",
      );
    }

    const whereCondition =
      conditions.length > 0
        ? and(...conditions)
        : undefined;

    // Select sorting column
    const sortColumn =
      query.sortBy === "rating"
        ? movies.rating
        : query.sortBy === "releaseDate"
          ? movies.releaseDate
          : movies.title;

    const sortDirection = query.sortOrder ?? "desc";

    const orderBy =
      sortDirection === "asc"
        ? asc(sortColumn)
        : desc(sortColumn);

    const result = await this.database.db
      .select()
      .from(movies)
      .where(whereCondition)
      .orderBy(orderBy, asc(movies.id))
      .limit(limit)
      .offset(offset);

    const [totalResult] = await this.database.db
      .select({
        total: count(),
      })
      .from(movies)
      .where(whereCondition);

    const total = Number(totalResult?.total ?? 0);


    const response = {
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      movies: result,
    };

    await this.redis.set(cacheKey, response, 60);

    return response;

  }

  // Get all available movie genres
  async getGenres() {

    const cacheKey = "cinema:movies:genres";

    const cached = await this.redis.get<any>(cacheKey);

    if (cached !== null) {
      return cached;
    }
    const result = await this.database.db
      .selectDistinct({
        genre: movies.genre,
      })
      .from(movies)
      .where(sql`${movies.genre} IS NOT NULL`);

    const genres = [
      ...new Set(
        result
          .flatMap((row) => row.genre?.split(",") ?? [])
          .map((genre) => genre.trim())
          .filter(Boolean),
      ),
    ].sort((a, b) => a.localeCompare(b));

    const response = {
      success: true,
      count: genres.length,
      genres,
    };

    await this.redis.set(cacheKey, response, 300);

    return response;
  }

  // Get movie by ID
  async findOne(id: string) {
    const cacheKey = `cinema:movies:detail:${id}`;

    const cached = await this.redis.get<any>(cacheKey);

    if (cached !== null) {
      return cached;
    }
    const [movie] = await this.database.db
      .select()
      .from(movies)
      .where(eq(movies.id, id))
      .limit(1);

    if (!movie) {
      throw new NotFoundException("Movie not found");
    }

    const response = {
      success: true,
      movie,
    };

    await this.redis.set(cacheKey, response, 120);

    return response;
  }

  // Update movie
  async update(id: string, dto: UpdateMovieDto) {
    const [existingMovie] = await this.database.db
      .select({ id: movies.id })
      .from(movies)
      .where(eq(movies.id, id))
      .limit(1);

    if (!existingMovie) {
      throw new NotFoundException("Movie not found");
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException(
        "Provide at least one field to update",
      );
    }

    await this.database.db
      .update(movies)
      .set({
        ...(dto.title !== undefined && {
          title: dto.title,
        }),
        ...(dto.description !== undefined && {
          description: dto.description,
        }),
        ...(dto.releaseDate !== undefined && {
          releaseDate: new Date(dto.releaseDate),
        }),
        ...(dto.duration !== undefined && {
          duration: dto.duration,
        }),
        ...(dto.genre !== undefined && {
          genre: dto.genre,
        }),
        ...(dto.posterUrl !== undefined && {
          posterUrl: dto.posterUrl,
        }),
        ...(dto.trailerUrl !== undefined && {
          trailerUrl: dto.trailerUrl,
        }),

        // Save generated preview thumbnail image URL
        ...(dto.previewUrl !== undefined && {
          previewUrl: dto.previewUrl,
        }),

        ...(dto.rating !== undefined && {
          rating: dto.rating,
        }),
        updatedAt: new Date(),
      })
      .where(eq(movies.id, id));

    await this.invalidateMovieCaches();

    return {
      success: true,
      message: "Movie updated successfully",
    };
  }

  // Delete movie and its Cloudinary preview asset
  async remove(id: string) {
    const [existingMovie] = await this.database.db
      .select({
        id: movies.id,
        previewPublicId: movies.previewPublicId,
      })
      .from(movies)
      .where(eq(movies.id, id))
      .limit(1);

    if (!existingMovie) {
      throw new NotFoundException("Movie not found");
    }

    // Delete movie from PostgreSQL first
    await this.database.db
      .delete(movies)
      .where(eq(movies.id, id));

    await this.invalidateMovieCaches();
    // Delete its Cloudinary preview asset, if one exists
    let previewCleanup:
      | "deleted"
      | "failed"
      | "not_required" = "not_required";

    if (existingMovie.previewPublicId) {
      const deleted =
        await this.trailersService.deletePreviewAsset(
          existingMovie.previewPublicId,
        );

      previewCleanup = deleted ? "deleted" : "failed";
    }

    return {
      success: true,
      message: "Movie deleted successfully",
      previewCleanup,
    };
  }

  // Record movie view
  async recordView(movieId: string, userId: string) {
    const [movie] = await this.database.db
      .select({ id: movies.id })
      .from(movies)
      .where(eq(movies.id, movieId))
      .limit(1);

    if (!movie) {
      throw new NotFoundException("Movie not found");
    }

    await this.database.db.insert(movieViews).values({
      id: randomUUID(),
      movieId,
      userId,
    });
    // Invalidate movie caches and admin dashboard caches.
    // Invalidate trending movie cache.
    await this.redis.delByPattern("cinema:movies:trending:*");
    return {
      success: true,
      message: "Movie view recorded successfully",
    };
  }

  // Get trending movies from last 7 days
  async getTrending(limit = 10) {

    const safeLimit = Math.min(
      100,
      Math.max(1, Math.floor(Number(limit) || 10)),
    );

    const cacheKey = `cinema:movies:trending:${safeLimit}`;

    const cached = await this.redis.get<any>(cacheKey);

    if (cached !== null) {
      return cached;
    }

    const result = await this.database.db
      .select({
        id: movies.id,
        title: movies.title,
        description: movies.description,
        releaseDate: movies.releaseDate,
        duration: movies.duration,
        genre: movies.genre,
        posterUrl: movies.posterUrl,
        trailerUrl: movies.trailerUrl,
        previewUrl: movies.previewUrl,
        previewPublicId: movies.previewPublicId,
        previewProvider: movies.previewProvider,
        previewDuration: movies.previewDuration,
        rating: movies.rating,
        views: count(movieViews.id),
      })
      .from(movies)
      .innerJoin(
        movieViews,
        eq(movies.id, movieViews.movieId),
      )
      .where(
        gte(
          movieViews.viewedAt,
          new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        ),
      )
      .groupBy(movies.id)
      .orderBy(desc(count(movieViews.id)))
      .limit(safeLimit);

    const response = {
      success: true,
      period: "last_7_days",
      count: result.length,
      movies: result,
    };

    await this.redis.set(cacheKey, response, 60);

    return response;
  }

  // Get top-rated movies
  async getTopRated(limit = 10) {
    const safeLimit = Math.min(
      100,
      Math.max(1, Math.floor(Number(limit) || 10)),
    );

    const cacheKey = `cinema:movies:top-rated:${safeLimit}`;

    const cached = await this.redis.get<any>(cacheKey);

    if (cached !== null) {
      return cached;
    }

    const result = await this.database.db
      .select()
      .from(movies)
      .where(sql`${movies.rating} IS NOT NULL`)
      .orderBy(desc(movies.rating))
      .limit(safeLimit);

    const response = {
      success: true,
      count: result.length,
      movies: result,
    };

    await this.redis.set(cacheKey, response, 120);

    return response;
  }

  // Get related movies by genre
  async getRelatedMovies(movieId: string) {

    const cacheKey = `cinema:movies:related:${movieId}`;

    const cached = await this.redis.get<any>(cacheKey);

    if (cached !== null) {
      return cached;
    }
    const [movie] = await this.database.db
      .select()
      .from(movies)
      .where(eq(movies.id, movieId))
      .limit(1);

    if (!movie) {
      throw new NotFoundException("Movie not found");
    }

    if (!movie.genre) {
      const response = {
        success: true,
        count: 0,
        movies: [],
      };

      await this.redis.set(cacheKey, response, 120);

      return response;
    }

    const relatedMovies = await this.database.db
      .select()
      .from(movies)
      .where(
        and(
          eq(movies.genre, movie.genre),
          sql`${movies.id} != ${movieId}`,
        ),
      )
      .orderBy(desc(movies.rating))
      .limit(10);

    const response = {
      success: true,
      count: relatedMovies.length,
      basedOn: {
        movieId: movie.id,
        title: movie.title,
        genre: movie.genre,
      },
      movies: relatedMovies,
    };

    await this.redis.set(cacheKey, response, 120);

    return response;
  }
}
