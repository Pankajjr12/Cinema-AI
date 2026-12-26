import { Module } from "@nestjs/common";

import { MoviesService } from "./movies.service.js";
import { MoviesController } from "./movies.controller.js";
import { YouTubeTrailersService } from "./youtube-trailers.service.js";
import { AdminActivityLogsModule } from "../admin-activity-logs/admin-activity-logs.module.js";
import { TrailersModule } from "../trailers/trailers.module.js";

@Module({
  imports: [
    AdminActivityLogsModule,
    TrailersModule,
  ],
  providers: [
    MoviesService,
    YouTubeTrailersService,
  ],
  controllers: [MoviesController],
})
export class MoviesModule {}
