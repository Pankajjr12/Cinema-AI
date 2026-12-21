
import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
  } from "@nestjs/common";

  import {
    ApiBearerAuth,
    ApiOperation,
    ApiTags,
  } from "@nestjs/swagger";

  import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
  import { ReviewsService } from "./reviews.service.js";

  import { CreateReviewDto } from "./dto/create-review.dto.js";
  import { UpdateReviewDto } from "./dto/update-review.dto.js";

  interface AuthenticatedRequest {
    user: {
      userId: string;
    };
  }

  @ApiTags("Reviews")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Controller("reviews")
  export class ReviewsController {
    constructor(
      private readonly reviewsService: ReviewsService,
    ) {}

    // Create review
    @Post(":movieId")
    @ApiOperation({ summary: "Create a movie review" })
    createReview(
      @Req() req: AuthenticatedRequest,
      @Param("movieId") movieId: string,
      @Body() dto: CreateReviewDto,
    ) {
      return this.reviewsService.createReview(
        req.user.userId,
        movieId,
        dto,
      );
    }

    // Get movie reviews
    @Get("movie/:movieId")
    @ApiOperation({
      summary: "Get movie reviews with pagination and filters",
    })
    getMovieReviews(
      @Param("movieId") movieId: string,
      @Query("page") page = "1",
      @Query("limit") limit = "10",
      @Query("rating") rating?: string,
      @Query("sortOrder") sortOrder: "asc" | "desc" = "desc",
    ) {
      return this.reviewsService.getMovieReviews(
        movieId,
        Number(page),
        Number(limit),
        rating !== undefined ? Number(rating) : undefined,
        sortOrder,
      );
    }

    // Get my review
    @Get("my/:movieId")
    @ApiOperation({ summary: "Get my review for a movie" })
    getMyReview(
      @Req() req: AuthenticatedRequest,
      @Param("movieId") movieId: string,
    ) {
      return this.reviewsService.getMyReview(
        req.user.userId,
        movieId,
      );
    }

    // Update my review
    @Patch(":reviewId")
    @ApiOperation({ summary: "Update my review" })
    updateReview(
      @Req() req: AuthenticatedRequest,
      @Param("reviewId") reviewId: string,
      @Body() dto: UpdateReviewDto,
    ) {
      return this.reviewsService.updateReview(
        req.user.userId,
        reviewId,
        dto,
      );
    }

    // Delete my review
    @Delete(":reviewId")
    @HttpCode(200)
    @ApiOperation({ summary: "Delete my review" })
    deleteReview(
      @Req() req: AuthenticatedRequest,
      @Param("reviewId") reviewId: string,
    ) {
      return this.reviewsService.deleteReview(
        req.user.userId,
        reviewId,
      );
    }
  }
