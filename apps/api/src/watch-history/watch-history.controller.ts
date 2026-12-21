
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

import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { WatchHistoryService } from "./watch-history.service.js";
import { WatchProgressDto } from "./dto/watch-progress.dto.js";
import { WatchHistoryQueryDto } from "./dto/watch-history-query.dto.js";

interface AuthenticatedRequest {
    user: {
        userId: string;
    };
}

@ApiTags("Watch History")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("watch-history")
export class WatchHistoryController {
    constructor(
        private readonly watchHistoryService: WatchHistoryService,
    ) {}

    @Post(":movieId")
    addToHistory(
        @Req() req: AuthenticatedRequest,
        @Param("movieId", ParseUUIDPipe) movieId: string,
        @Body() dto: WatchProgressDto,
    ) {
        return this.watchHistoryService.addToHistory(
            req.user.userId,
            movieId,
            dto.progress ?? 0,
            dto.duration ?? 0,
        );
    }

    @Get()
    getHistory(
        @Req() req: AuthenticatedRequest,
        @Query() query: WatchHistoryQueryDto,
    ) {
        return this.watchHistoryService.getHistory(
            req.user.userId,
            query.page,
            query.limit,
        );
    }

    @Get("stats")
    getStats(@Req() req: AuthenticatedRequest) {
        return this.watchHistoryService.getStats(req.user.userId);
    }

    @Get("continue")
    getContinueWatching(
        @Req() req: AuthenticatedRequest,
        @Query() query: WatchHistoryQueryDto,
    ) {
        return this.watchHistoryService.getContinueWatching(
            req.user.userId,
            query.page,
            query.limit,
        );
    }

    @Get("recommendations")
    getRecommendations(@Req() req: AuthenticatedRequest) {
        return this.watchHistoryService.getRecommendations(
            req.user.userId,
        );
    }

    @Patch(":movieId")
    updateProgress(
        @Req() req: AuthenticatedRequest,
        @Param("movieId", ParseUUIDPipe) movieId: string,
        @Body() dto: WatchProgressDto,
    ) {
        return this.watchHistoryService.updateProgress(
            req.user.userId,
            movieId,
            dto.progress ?? 0,
            dto.duration ?? 0,
        );
    }

    @Delete(":movieId")
    removeFromHistory(
        @Req() req: AuthenticatedRequest,
        @Param("movieId", ParseUUIDPipe) movieId: string,
    ) {
        return this.watchHistoryService.removeFromHistory(
            req.user.userId,
            movieId,
        );
    }
}
