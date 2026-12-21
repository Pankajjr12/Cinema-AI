
import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from "@nestjs/common";

import {
  ApiBearerAuth,
  ApiTags,
} from "@nestjs/swagger";

import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";

import { AdminActivityLogsService } from "./admin-activity-logs.service.js";

@ApiTags("Admin Activity Logs")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin")
@Controller("admin-activity-logs")
export class AdminActivityLogsController {
  constructor(
    private readonly adminActivityLogsService: AdminActivityLogsService,
  ) { }

  // Get all activity logs with pagination and filters

  @Get()
  getAllActivityLogs(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query("action") action = "",
    @Query("entityType") entityType = "",
    @Query("adminUserId") adminUserId = "",
    @Query("search") search = "",
    @Query("fromDate") fromDate = "",
    @Query("toDate") toDate = "",
  ) {
    return this.adminActivityLogsService.getAllActivityLogs(
      page,
      limit,
      action,
      entityType,
      adminUserId,
      search,
      fromDate,
      toDate,
    );
  }

  @Get("by-admin")
  getActivityStatsByAdmin() {
    return this.adminActivityLogsService.getActivityStatsByAdmin();
  }

  @Get("by-action")
  getActivityStatsByAction() {
    return this.adminActivityLogsService.getActivityStatsByAction();
  }

  @Get("by-entity-type")
  getActivityStatsByEntityType() {
    return this.adminActivityLogsService.getActivityStatsByEntityType();
  }

  @Get("by-date")
  getActivityStatsByDate() {
    return this.adminActivityLogsService.getActivityStatsByDate();
  }

  // Get activity log by ID
  @Get(":logId")
  getActivityLogById(@Param("logId") logId: string) {
    return this.adminActivityLogsService.getActivityLogById(logId);
  }

  @Get("statistics")
  getActivityStatistics() {
    return this.adminActivityLogsService.getActivityStatistics();
  }
}
