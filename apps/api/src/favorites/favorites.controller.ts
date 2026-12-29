
import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";

import { FavoritesService } from "./favorites.service.js";

@ApiTags("Favorites")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("user")
@Controller("favorites")
export class FavoritesController {
  constructor(
    private readonly favoriteService: FavoritesService,
  ) {}

  @Post(":movieId")
  addFavorite(
    @Req() req: { user: { userId: string } },
    @Param("movieId") movieId: string,
  ) {
    return this.favoriteService.addFavorite(req.user.userId, movieId);
  }

  @Get()
  getFavorites(@Req() req: { user: { userId: string } }) {
    return this.favoriteService.getFavorites(req.user.userId);
  }

  @Get("check/:movieId")
  checkFavorite(
    @Req() req: { user: { userId: string } },
    @Param("movieId") movieId: string,
  ) {
    return this.favoriteService.checkFavorite(
      req.user.userId,
      movieId,
    );
  }

  @Get("count")
  getFavoritesCount(@Req() req: { user: { userId: string } }) {
    return this.favoriteService.getFavoritesCount(req.user.userId);
  }

  @Delete(":movieId")
  removeFavorite(
    @Req() req: { user: { userId: string } },
    @Param("movieId") movieId: string,
  ) {
    return this.favoriteService.removeFavorite(req.user.userId, movieId);
  }
}
