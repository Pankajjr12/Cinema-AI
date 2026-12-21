
import { Module } from "@nestjs/common";

import { TrailersController } from "./trailers.controller.js";
import { TrailersService } from "./trailers.service.js";
import { AdminActivityLogsModule } from "../admin-activity-logs/admin-activity-logs.module.js";

@Module({
  imports: [AdminActivityLogsModule],
  controllers: [TrailersController],
  providers: [TrailersService],
  exports: [TrailersService],
})
export class TrailersModule {}
