
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";

import {
  eq,
  like,
  and,
  count,
  asc,
  desc,
  gte,
  lte,
  lt,
  sql,
} from "drizzle-orm";

import { randomUUID } from "node:crypto";
import { DatabaseService } from "../database/database.service.js";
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
  ) { }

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

    return {
      success: true,
      message: "Movie created successfully",
      movieId,
    };
  }

  // Get all movies with search, filters, sorting and pagination
  async findAll(query: MovieQueryDto) {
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

    // Search by movie title
    if (query.search?.trim()) {
      conditions.push(
        like(movies.title, `%${query.search.trim()}%`),
      );
    }

    // Filter by genre
    if (query.genre?.trim()) {
      conditions.push(eq(movies.genre, query.genre.trim()));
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

    // Default sorting: newest first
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

    return {
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      movies: result,
    };
  }

  // Get movie by ID
  async findOne(id: string) {
    const [movie] = await this.database.db
      .select()
      .from(movies)
      .where(eq(movies.id, id))
      .limit(1);

    if (!movie) {
      throw new NotFoundException("Movie not found");
    }

    return {
      success: true,
      movie,
    };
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

    return {
      success: true,
      period: "last_7_days",
      count: result.length,
      movies: result,
    };
  }

  // Get top-rated movies
  async getTopRated(limit = 10) {
    const safeLimit = Math.min(
      100,
      Math.max(1, Math.floor(Number(limit) || 10)),
    );

    const result = await this.database.db
      .select()
      .from(movies)
      .where(sql`${movies.rating} IS NOT NULL`)
      .orderBy(desc(movies.rating))
      .limit(safeLimit);

    return {
      success: true,
      count: result.length,
      movies: result,
    };
  }

  // Get related movies by genre
  async getRelatedMovies(movieId: string) {
    const [movie] = await this.database.db
      .select()
      .from(movies)
      .where(eq(movies.id, movieId))
      .limit(1);

    if (!movie) {
      throw new NotFoundException("Movie not found");
    }

    if (!movie.genre) {
      return {
        success: true,
        count: 0,
        movies: [],
      };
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

    return {
      success: true,
      count: relatedMovies.length,
      basedOn: {
        movieId: movie.id,
        title: movie.title,
        genre: movie.genre,
      },
      movies: relatedMovies,
    };
  }
}
