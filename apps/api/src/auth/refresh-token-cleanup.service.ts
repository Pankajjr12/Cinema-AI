import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";

import {
  and,
  isNull,
  lt,
  or,
} from "drizzle-orm";

import { DatabaseService } from "../database/database.service.js";
import {
  emailVerificationTokens,
  passwordResetTokens,
  refreshTokens,
} from "../database/schema.js";

@Injectable()
export class RefreshTokenCleanupService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RefreshTokenCleanupService.name);

  private cleanupInterval?: ReturnType<typeof setInterval>;

  private readonly intervalMs = 24 * 60 * 60 * 1000;
  private readonly retentionDays = 30;

  constructor(private readonly database: DatabaseService) {}

  onModuleInit(): void {
    void this.cleanupExpiredTokens();

    this.cleanupInterval = setInterval(() => {
      void this.cleanupExpiredTokens();
    }, this.intervalMs);

    this.cleanupInterval.unref?.();

    this.logger.log("Token cleanup scheduled every 24 hours");
  }

  onModuleDestroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }

  private async cleanupExpiredTokens(): Promise<void> {
    const now = new Date();

    const retentionCutoff = new Date(
      now.getTime() - this.retentionDays * 24 * 60 * 60 * 1000,
    );

    try {
      const [refreshDeleted, passwordDeleted, verificationDeleted] =
        await Promise.all([
          this.database.db
            .delete(refreshTokens)
            .where(
              or(
                and(
                  lt(refreshTokens.expiresAt, now),
                  isNull(refreshTokens.revokedAt),
                ),
                lt(refreshTokens.revokedAt, retentionCutoff),
              ),
            )
            .returning({ id: refreshTokens.id }),

          this.database.db
            .delete(passwordResetTokens)
            .where(
              or(
                and(
                  lt(passwordResetTokens.expiresAt, now),
                  isNull(passwordResetTokens.usedAt),
                ),
                lt(passwordResetTokens.usedAt, retentionCutoff),
              ),
            )
            .returning({ id: passwordResetTokens.id }),

          this.database.db
            .delete(emailVerificationTokens)
            .where(
              or(
                and(
                  lt(emailVerificationTokens.expiresAt, now),
                  isNull(emailVerificationTokens.usedAt),
                ),
                lt(emailVerificationTokens.usedAt, retentionCutoff),
              ),
            )
            .returning({ id: emailVerificationTokens.id }),
        ]);

      const total =
        refreshDeleted.length +
        passwordDeleted.length +
        verificationDeleted.length;

      if (total > 0) {
        this.logger.log(
          `Token cleanup completed: ${refreshDeleted.length} refresh, ` +
          `${passwordDeleted.length} password-reset, ` +
          `${verificationDeleted.length} email-verification records deleted`,
        );
      }
    } catch (error) {
      this.logger.error(
        "Token cleanup failed",
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
