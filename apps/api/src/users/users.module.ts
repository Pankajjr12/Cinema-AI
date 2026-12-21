
import { Module } from "@nestjs/common";

import { UsersService } from "./users.service.js";
import { UsersController } from "./users.controller.js";

import { AuthModule } from "../auth/auth.module.js";
import { AdminActivityLogsModule } from "../admin-activity-logs/admin-activity-logs.module.js";

@Module({
  imports: [
    AuthModule,
    AdminActivityLogsModule,
  ],
  providers: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}
