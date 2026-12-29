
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

import { WatchlistService } from "./watchlist.service.js";

interface AuthenticatedRequest {
    user: {
        userId: string;
    };
}

@ApiTags("Watchlist")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("user")
@Controller("watchlist")
export class WatchlistController {
    constructor(
        private readonly watchlistService: WatchlistService,
    ) { }

    @Post(":movieId")
    add(
        @Param("movieId") movieId: string,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.watchlistService.add(req.user.userId, movieId);
    }

    @Get()
    findAll(@Req() req: AuthenticatedRequest) {
        return this.watchlistService.findAll(req.user.userId);
    }

    @Delete(":movieId")
    remove(
        @Param("movieId") movieId: string,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.watchlistService.remove(req.user.userId, movieId);
    }

    @Get("check/:movieId")
    check(
        @Param("movieId") movieId: string,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.watchlistService.check(req.user.userId, movieId);
    }
}
