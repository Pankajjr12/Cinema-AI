
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";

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
    if (!config[variable] || String(config[variable]).trim() === "") {
      throw new Error(`Missing required environment variable: ${variable}`);
    }
  }

  if (String(config.AUTH_ACCESS_TOKEN_SECRET).length < 32) {
    throw new Error("AUTH_ACCESS_TOKEN_SECRET must be at least 32 characters");
  }

  if (String(config.AUTH_REFRESH_TOKEN_SECRET).length < 32) {
    throw new Error("AUTH_REFRESH_TOKEN_SECRET must be at least 32 characters");
  }

  const nodeEnv = config.NODE_ENV || "development";

  if (!["development", "production", "test"].includes(nodeEnv)) {
    throw new Error("NODE_ENV must be development, production, or test");
  }

  const port = Number(config.PORT || 4000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid port number");
  }

  return {
    ...config,
    NODE_ENV: nodeEnv,
    PORT: port,
  };
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
      validate: validateEnvironment,
    }),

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
