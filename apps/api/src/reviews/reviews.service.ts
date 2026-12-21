
import {
    Injectable,
    NotFoundException,
    ConflictException,
    ForbiddenException,
    BadRequestException,
  } from "@nestjs/common";

  import { randomUUID } from "crypto";
  import {
    and,
    desc,
    asc,
    eq,
    sql,
    count,
  } from "drizzle-orm";

  import { DatabaseService } from "../database/database.service.js";
  import { reviews, movies, users } from "../database/schema.js";

  import { CreateReviewDto } from "./dto/create-review.dto.js";
  import { UpdateReviewDto } from "./dto/update-review.dto.js";

  @Injectable()
  export class ReviewsService {
    constructor(private readonly database: DatabaseService) {}

    // Create a review
    async createReview(
      userId: string,
      movieId: string,
      dto: CreateReviewDto,
    ) {
      const [movie] = await this.database.db
        .select()
        .from(movies)
        .where(eq(movies.id, movieId))
        .limit(1);

      if (!movie) {
        throw new NotFoundException("Movie not found");
      }

      const [existingReview] = await this.database.db
        .select()
        .from(reviews)
        .where(
          and(
            eq(reviews.userId, userId),
            eq(reviews.movieId, movieId),
          ),
        )
        .limit(1);

      if (existingReview) {
        throw new ConflictException(
          "You have already reviewed this movie",
        );
      }

      const reviewId = randomUUID();

      try {
        await this.database.db.insert(reviews).values({
          id: reviewId,
          userId,
          movieId,
          rating: dto.rating,
          reviewText: dto.reviewText ?? null,
        });
      } catch (error: any) {
        if (error?.code === "ER_DUP_ENTRY") {
          throw new ConflictException(
            "You have already reviewed this movie",
          );
        }
        throw error;
      }

      const [createdReview] = await this.database.db
        .select()
        .from(reviews)
        .where(eq(reviews.id, reviewId))
        .limit(1);

      return {
        success: true,
        message: "Review created successfully",
        review: createdReview,
      };
    }

    // Get movie reviews with pagination, rating filter and sorting
    async getMovieReviews(
      movieId: string,
      page = 1,
      limit = 10,
      rating?: number,
      sortOrder: "asc" | "desc" = "desc",
    ) {
      const [movie] = await this.database.db
        .select()
        .from(movies)
        .where(eq(movies.id, movieId))
        .limit(1);

      if (!movie) {
        throw new NotFoundException("Movie not found");
      }

      if (
        !Number.isInteger(page) ||
        !Number.isInteger(limit) ||
        page < 1 ||
        limit < 1 ||
        limit > 100
      ) {
        throw new BadRequestException(
          "Page must be at least 1 and limit must be between 1 and 100",
        );
      }

      if (
        rating !== undefined &&
        (!Number.isInteger(rating) || rating < 1 || rating > 10)
      ) {
        throw new BadRequestException(
          "Rating filter must be between 1 and 10",
        );
      }

      if (sortOrder !== "asc" && sortOrder !== "desc") {
        throw new BadRequestException(
          "sortOrder must be asc or desc",
        );
      }

      const offset = (page - 1) * limit;

      const conditions = [
        eq(reviews.movieId, movieId),
      ];

      if (rating !== undefined) {
        conditions.push(eq(reviews.rating, rating));
      }

      const whereCondition = and(...conditions);

      const reviewList = await this.database.db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          reviewText: reviews.reviewText,
          createdAt: reviews.createdAt,
          updatedAt: reviews.updatedAt,
          userId: reviews.userId,
          userName: users.name,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .where(whereCondition)
        .orderBy(
          sortOrder === "asc"
            ? asc(reviews.createdAt)
            : desc(reviews.createdAt),
        )
        .limit(limit)
        .offset(offset);

      const [totalResult] = await this.database.db
        .select({
          total: count(),
        })
        .from(reviews)
        .where(whereCondition);

      // Overall movie rating is independent of the optional rating filter
      const [summary] = await this.database.db
        .select({
          averageRating: sql<number>`COALESCE(AVG(${reviews.rating}), 0)`,
          totalReviews: count(),
        })
        .from(reviews)
        .where(eq(reviews.movieId, movieId));

      const total = Number(totalResult?.total ?? 0);
      const totalPages = Math.ceil(total / limit);

      return {
        success: true,
        movie: {
          id: movie.id,
          title: movie.title,
        },
        summary: {
          averageRating: Number(summary?.averageRating ?? 0),
          totalReviews: Number(summary?.totalReviews ?? 0),
        },
        pagination: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
        filters: {
          rating: rating ?? null,
          sortOrder,
        },
        reviews: reviewList,
      };
    }

    // Get the logged-in user's review for a movie
    async getMyReview(userId: string, movieId: string) {
      const [review] = await this.database.db
        .select()
        .from(reviews)
        .where(
          and(
            eq(reviews.userId, userId),
            eq(reviews.movieId, movieId),
          ),
        )
        .limit(1);

      if (!review) {
        throw new NotFoundException(
          "You have not reviewed this movie",
        );
      }

      return {
        success: true,
        review,
      };
    }

    // Update the logged-in user's review
    async updateReview(
      userId: string,
      reviewId: string,
      dto: UpdateReviewDto,
    ) {
      if (
        dto.rating === undefined &&
        dto.reviewText === undefined
      ) {
        throw new BadRequestException(
          "Provide rating or reviewText to update",
        );
      }

      const [review] = await this.database.db
        .select()
        .from(reviews)
        .where(eq(reviews.id, reviewId))
        .limit(1);

      if (!review) {
        throw new NotFoundException("Review not found");
      }

      if (review.userId !== userId) {
        throw new ForbiddenException(
          "You can only update your own review",
        );
      }

      await this.database.db
        .update(reviews)
        .set({
          ...(dto.rating !== undefined && {
            rating: dto.rating,
          }),
          ...(dto.reviewText !== undefined && {
            reviewText: dto.reviewText,
          }),
        })
        .where(eq(reviews.id, reviewId));

      const [updatedReview] = await this.database.db
        .select()
        .from(reviews)
        .where(eq(reviews.id, reviewId))
        .limit(1);

      return {
        success: true,
        message: "Review updated successfully",
        review: updatedReview,
      };
    }

    // Delete the logged-in user's review
    async deleteReview(userId: string, reviewId: string) {
      const [review] = await this.database.db
        .select()
        .from(reviews)
        .where(eq(reviews.id, reviewId))
        .limit(1);

      if (!review) {
        throw new NotFoundException("Review not found");
      }

      if (review.userId !== userId) {
        throw new ForbiddenException(
          "You can only delete your own review",
        );
      }

      await this.database.db
        .delete(reviews)
        .where(eq(reviews.id, reviewId));

      return {
        success: true,
        message: "Review deleted successfully",
      };
    }
  }
