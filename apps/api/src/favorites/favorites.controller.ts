import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FavoritesService } from './favorites.service.js';

@ApiTags("Favorites")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("favorites")
export class FavoritesController {
    constructor(
        private readonly favoriteService: FavoritesService,
    ) { }

    //Add Favorite
    @Post(":movieId")
    addFavorite(
        @Req() req: any,
        @Param("movieId") movieId: string,
    ) {
        return this.favoriteService.addFavorite(req.user.userId, movieId);
    }

    //Get Favorite
    @Get()
    getFavorites(@Req() req: any) {
        return this.favoriteService.getFavorites(req.user.userId);
    }

    //check favorite
    @Get("check/:movieId")
    checkFavorite(
        @Req() req: any,
        @Param("movieId") movieId: string) {
        return this.favoriteService.checkFavorite(
            req.user.userId,
            movieId,
        );
    }

    //get total favorites count controller
    @Get("count")
    getFavoritesCount(@Req() req: any) {
        return this.favoriteService.getFavoritesCount(req.user.userId);
    }

    //Remove from favorite controller
    @Delete(":movieId")
    removeFavorite(
        @Req() req: any,
        @Param("movieId") movieId: string) {
        return this.favoriteService.removeFavorite(req.user.userId, movieId);
    }

}
