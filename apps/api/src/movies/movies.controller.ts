
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";

import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";

import { MoviesService } from "./movies.service.js";
import { YouTubeTrailersService } from "./youtube-trailers.service.js";

import { CreateMovieDto } from "./dto/create-movie.dto.js";
import { UpdateMovieDto } from "./dto/update-movie.dto.js";
import { MovieQueryDto } from "./dto/movie-query.dto.js";

import { AdminActivityLogsService } from "../admin-activity-logs/admin-activity-logs.service.js";

interface AuthenticatedRequest {
  user: {
    userId: string;
  };
}

@ApiTags("Movies")
@Controller("movies")
export class MoviesController {
  constructor(
    private readonly moviesService: MoviesService,
    private readonly activityLogsService: AdminActivityLogsService,
    private readonly youtubeTrailersService: YouTubeTrailersService,
  ) { }

  private async logAdminActivity(
    adminUserId: string,
    action: string,
    entityId: string,
    description: string,
  ): Promise<void> {
    try {
      await this.activityLogsService.createLog(
        adminUserId,
        action,
        "movie",
        entityId,
        description,
      );
    } catch (error) {
      console.error("ADMIN ACTIVITY LOG FAILED:", error);
    }
  }

  // Search YouTube trailers - Admin only
  @Get("youtube-trailers/search")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin")
  searchYouTubeTrailers(
    @Query("title") title: string,
    @Query("year") year?: string,
  ) {
    if (!title?.trim()) {
      throw new BadRequestException("Movie title is required.");
    }

    return this.youtubeTrailersService.searchTrailers(
      title,
      year,
    );
  }

  // Create movie - Admin only
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin")
  async create(
    @Body() dto: CreateMovieDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const result = await this.moviesService.create(dto);

    await this.logAdminActivity(
      req.user.userId,
      "CREATE_MOVIE",
      result.movieId,
      `Admin created movie: ${dto.title}`,
    );

    return result;
  }

  // Get all movies - Public
  @Get()
  findAll(@Query() query: MovieQueryDto) {
    return this.moviesService.findAll(query);
  }

  // Get trending movies - Public
  @Get("trending")
  getTrending() {
    return this.moviesService.getTrending();
  }

  // Get top-rated movies - Public
  @Get("top-rated")
  getTopRated() {
    return this.moviesService.getTopRated();
  }

  // Get all available movie genres - Public
  @Get("genres")
  getGenres() {
    return this.moviesService.getGenres();
  }

  // Get related movies - Public
  @Get(":id/related")
  getRelatedMovies(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.moviesService.getRelatedMovies(id);
  }

  // Record movie view - Authenticated users
  @Post(":id/view")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  recordView(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.moviesService.recordView(
      id,
      req.user.userId,
    );
  }

  // Get movie by ID - Public
  @Get(":id")
  findOne(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.moviesService.findOne(id);
  }

  // Update movie - Admin only
  @Patch(":id")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateMovieDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const result = await this.moviesService.update(id, dto);

    await this.logAdminActivity(
      req.user.userId,
      "UPDATE_MOVIE",
      id,
      `Admin updated movie: ${id}`,
    );

    return result;
  }


  // Delete movie - Admin only
  @Delete(":id")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin")
  async remove(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const result = await this.moviesService.remove(id);

    await this.logAdminActivity(
      req.user.userId,
      "DELETE_MOVIE",
      id,
      `Admin deleted movie: ${id}`,
    );

    return result;
  }
}
