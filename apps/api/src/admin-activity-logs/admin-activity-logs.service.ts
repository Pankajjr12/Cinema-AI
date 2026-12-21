
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";

import { randomUUID } from "crypto";

import { DatabaseService } from "../database/database.service.js";

import {
  and,
  count,
  desc,
  eq,
  gte,
  like,
  lte,
  sql,
  type SQL,
} from "drizzle-orm";

import {
  adminActivityLogs,
  users,
} from "../database/schema.js";

@Injectable()
export class AdminActivityLogsService {
  constructor(private readonly database: DatabaseService) { }

  // Create activity log
  async createLog(
    adminUserId: string,
    action: string,
    entityType: string,
    entityId: string,
    description: string,
  ) {
    const id = randomUUID();

    await this.database.db.insert(adminActivityLogs).values({
      id,
      adminUserId,
      action,
      entityType,
      entityId,
      description,
    });

    return {
      success: true,
      message: "Activity log created successfully",
      logId: id,
    };
  }

  // Get all activity logs with filters and pagination
  async getAllActivityLogs(
    page = 1,
    limit = 10,
    action = "",
    entityType = "",
    adminUserId = "",
    search = "",
    fromDate = "",
    toDate = "",
  ) {
    const currentPage = Math.max(1, page);
    const pageSize = Math.min(100, Math.max(1, limit));
    const offset = (currentPage - 1) * pageSize;

    const conditions: SQL[] = [];

    if (action.trim()) {
      conditions.push(eq(adminActivityLogs.action, action.trim()));
    }

    if (entityType.trim()) {
      conditions.push(eq(adminActivityLogs.entityType, entityType.trim()));
    }

    if (adminUserId.trim()) {
      conditions.push(eq(adminActivityLogs.adminUserId, adminUserId.trim()));
    }

    if (search.trim()) {
      conditions.push(
        like(adminActivityLogs.description, `%${search.trim()}%`),
      );
    }

    if (fromDate) {
      const startDate = new Date(`${fromDate}T00:00:00.000Z`);

      if (Number.isNaN(startDate.getTime())) {
        throw new BadRequestException("Invalid fromDate");
      }

      conditions.push(gte(adminActivityLogs.createdAt, startDate));
    }

    if (toDate) {
      const endDate = new Date(`${toDate}T23:59:59.999Z`);

      if (Number.isNaN(endDate.getTime())) {
        throw new BadRequestException("Invalid toDate");
      }

      conditions.push(lte(adminActivityLogs.createdAt, endDate));
    }

    if (fromDate && toDate && fromDate > toDate) {
      throw new BadRequestException(
        "fromDate cannot be greater than toDate",
      );
    }

    const whereCondition =
      conditions.length > 0 ? and(...conditions) : undefined;

    const [totalResult] = await this.database.db
      .select({ total: count() })
      .from(adminActivityLogs)
      .where(whereCondition);

    const logs = await this.database.db
      .select({
        id: adminActivityLogs.id,
        adminUserId: adminActivityLogs.adminUserId,
        action: adminActivityLogs.action,
        entityType: adminActivityLogs.entityType,
        entityId: adminActivityLogs.entityId,
        description: adminActivityLogs.description,
        createdAt: adminActivityLogs.createdAt,
      })
      .from(adminActivityLogs)
      .where(whereCondition)
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(pageSize)
      .offset(offset);

    const total = Number(totalResult?.total ?? 0);

    return {
      success: true,
      pagination: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
      filters: {
        action,
        entityType,
        adminUserId,
        search,
        fromDate,
        toDate,
      },
      logs,
    };
  }

  // Get activity log by ID
  async getActivityLogById(logId: string) {
    const [log] = await this.database.db
      .select()
      .from(adminActivityLogs)
      .where(eq(adminActivityLogs.id, logId))
      .limit(1);

    if (!log) {
      throw new NotFoundException("Activity log not found");
    }

    return {
      success: true,
      log,
    };
  }

  // Get activity statistics
  async getActivityStatistics() {
    const [totalResult] = await this.database.db
      .select({ total: count() })
      .from(adminActivityLogs);

    const [createResult] = await this.database.db
      .select({ total: count() })
      .from(adminActivityLogs)
      .where(eq(adminActivityLogs.action, "CREATE_MOVIE"));

    const [updateResult] = await this.database.db
      .select({ total: count() })
      .from(adminActivityLogs)
      .where(eq(adminActivityLogs.action, "UPDATE_MOVIE"));

    const [deleteResult] = await this.database.db
      .select({ total: count() })
      .from(adminActivityLogs)
      .where(eq(adminActivityLogs.action, "DELETE_MOVIE"));

    const recentActivity = await this.database.db
      .select()
      .from(adminActivityLogs)
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(5);

    return {
      success: true,
      statistics: {
        totalActivities: Number(totalResult?.total ?? 0),
        moviesCreated: Number(createResult?.total ?? 0),
        moviesUpdated: Number(updateResult?.total ?? 0),
        moviesDeleted: Number(deleteResult?.total ?? 0),
      },
      recentActivity,
    };
  }

  // Get activity statistics grouped by admin
  async getActivityStatsByAdmin() {
    const totalActivities = count();

    const result = await this.database.db
      .select({
        adminUserId: adminActivityLogs.adminUserId,
        adminName: users.name,
        adminEmail: users.email,
        totalActivities,
      })
      .from(adminActivityLogs)
      .innerJoin(
        users,
        eq(adminActivityLogs.adminUserId, users.id),
      )
      .groupBy(
        adminActivityLogs.adminUserId,
        users.name,
        users.email,
      )
      .orderBy(desc(totalActivities));

    return {
      success: true,
      totalAdmins: result.length,
      admins: result,
    };
  }

  async getActivityStatsByAction() {
    const actions = await this.database.db
      .select({
        action: adminActivityLogs.action,
        totalActivities: count(),
      })
      .from(adminActivityLogs)
      .groupBy(adminActivityLogs.action)
      .orderBy(desc(count()));

    return {
      success: true,
      data: actions,
    };
  }

  async getActivityStatsByEntityType() {
    const entities = await this.database.db
      .select({
        entityType: adminActivityLogs.entityType,
        totalActivities: count(),
      })
      .from(adminActivityLogs)
      .groupBy(adminActivityLogs.entityType)
      .orderBy(desc(count()));

    return {
      success: true,
      data: entities,
    };
  }

  async getActivityStatsByDate() {
    const activities = await this.database.db
      .select({
        date: sql<string>`DATE(${adminActivityLogs.createdAt})`,
        totalActivities: count(),
      })
      .from(adminActivityLogs)
      .groupBy(sql`DATE(${adminActivityLogs.createdAt})`)
      .orderBy(sql`DATE(${adminActivityLogs.createdAt})`);

    return {
      success: true,
      data: activities,
    };
  }
}
