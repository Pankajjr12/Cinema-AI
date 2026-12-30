
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";

import { RedisModule } from "./redis/redis.module.js";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { AuthModule } from "./auth/auth.module.js";
import { DatabaseModule } from "./database/database.module.js";
import { UsersModule } from "./users/users.module.js";
import { MoviesModule } from "./movies/movies.module.js";
import { WatchlistModule } from "./watchlist/watchlist.module.js";
import { WatchHistoryModule } from "./watch-history/watch-history.module.js";
import { ReviewsModule } from "./reviews/reviews.module.js";
import { FavoritesModule } from "./favorites/favorites.module.js";
import { AdminDashboardModule } from "./admin-dashboard/admin-dashboard.module.js";
import { AdminActivityLogsModule } from "./admin-activity-logs/admin-activity-logs.module.js";
import { TrailersModule } from "./trailers/trailers.module.js";

function validateEnvironment(config: Record<string, any>) {
  const requiredVariables = [
    "DATABASE_URL",
    "AUTH_ACCESS_TOKEN_SECRET",
    "AUTH_REFRESH_TOKEN_SECRET",
  ];

  for (const variable of requiredVariables) {
    if (
      typeof config[variable] !== "string" ||
      config[variable].trim() === ""
    ) {
      throw new Error(`Missing required environment variable: ${variable}`);
    }
  }

  const accessSecret = config.AUTH_ACCESS_TOKEN_SECRET;
  const refreshSecret = config.AUTH_REFRESH_TOKEN_SECRET;

  if (accessSecret.length < 32) {
    throw new Error("AUTH_ACCESS_TOKEN_SECRET must be at least 32 characters");
  }

  if (refreshSecret.length < 32) {
    throw new Error("AUTH_REFRESH_TOKEN_SECRET must be at least 32 characters");
  }

  if (accessSecret === refreshSecret) {
    throw new Error("Access and refresh token secrets must be different");
  }

  const refreshTokenTtl = String(config.AUTH_REFRESH_TOKEN_TTL || "7d");
  const ttlMatch = /^([1-9]\d*)([smhd])$/.exec(refreshTokenTtl);

  if (!ttlMatch || !Number.isSafeInteger(Number(ttlMatch[1]))) {
    throw new Error(
      "AUTH_REFRESH_TOKEN_TTL must be a positive duration, e.g. 15m, 12h, or 7d",
    );
  }

  const nodeEnv = config.NODE_ENV || "development";

  if (!["development", "production", "test"].includes(nodeEnv)) {
    throw new Error("NODE_ENV must be development, production, or test");
  }

  const port = Number(config.PORT || 4000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid port number");
  }

  const databaseSsl = String(config.DATABASE_SSL || "false").toLowerCase();

  if (!["true", "false"].includes(databaseSsl)) {
    throw new Error("DATABASE_SSL must be true or false");
  }

  if (nodeEnv === "production" && databaseSsl !== "true") {
    throw new Error("DATABASE_SSL must be true in production");
  }

  if (nodeEnv === "production") {
    const corsOrigins = String(config.CORS_ORIGINS || "")
      .split(",")
      .map((origin: string) => origin.trim())
      .filter(Boolean);

    if (corsOrigins.length === 0) {
      throw new Error("CORS_ORIGINS must be configured in production");
    }

    const requiredProductionVariables = [
      "MAIL_HOST",
      "MAIL_PORT",
      "MAIL_SECURE",
      "MAIL_USER",
      "MAIL_PASSWORD",
      "MAIL_FROM",
      "FRONTEND_URL",
      "CLOUDINARY_CLOUD_NAME",
      "CLOUDINARY_API_KEY",
      "CLOUDINARY_API_SECRET",
    ];

    for (const variable of requiredProductionVariables) {
      if (
        typeof config[variable] !== "string" ||
        config[variable].trim() === ""
      ) {
        throw new Error(
          `Missing required production environment variable: ${variable}`,
        );
      }
    }

    const mailPort = Number(config.MAIL_PORT);
    const mailSecure = String(config.MAIL_SECURE).toLowerCase();

    if (
      !Number.isInteger(mailPort) ||
      mailPort < 1 ||
      mailPort > 65535
    ) {
      throw new Error("MAIL_PORT must be a valid port number");
    }

    if (!["true", "false"].includes(mailSecure)) {
      throw new Error("MAIL_SECURE must be true or false");
    }

    if (
      (mailPort === 465 && mailSecure !== "true") ||
      (mailPort === 587 && mailSecure !== "false")
    ) {
      throw new Error(
        "MAIL_SECURE must be true for port 465 and false for port 587",
      );
    }

    let frontendUrl: URL;

    try {
      frontendUrl = new URL(config.FRONTEND_URL);
    } catch {
      throw new Error("FRONTEND_URL must be a valid URL");
    }

    if (frontendUrl.protocol !== "https:") {
      throw new Error("FRONTEND_URL must use HTTPS in production");
    }
  }

  return {
    ...config,
    NODE_ENV: nodeEnv,
    PORT: port,
    DATABASE_SSL: databaseSsl,
  };
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
      validate: validateEnvironment,
    }),

    RedisModule,

    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    AuthModule,
    DatabaseModule,
    UsersModule,
    MoviesModule,
    WatchlistModule,
    WatchHistoryModule,
    ReviewsModule,
    FavoritesModule,
    AdminDashboardModule,
    AdminActivityLogsModule,
    TrailersModule,
  ],

  controllers: [AppController],

  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule { }
