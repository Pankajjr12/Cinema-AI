import {
  mysqlTable,
  varchar,
  timestamp,
  boolean,
  index,
  int,
  uniqueIndex,
  decimal,
  text,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  email: varchar("email", { length: 254 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("user"),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
});

export const refreshTokens = mysqlTable(
  "refresh_tokens",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 255 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("refresh_tokens_user_id_idx").on(table.userId),
    tokenHashUnique: uniqueIndex("refresh_tokens_token_hash_unique").on(
      table.tokenHash,
    ),
  }),
)


export const movies = mysqlTable("movies", {
  id: varchar("id", { length: 36 }).primaryKey(),

  title: varchar("title", { length: 255 }).notNull(),
  description: varchar("description", { length: 2000 }),

  releaseDate: timestamp("release_date"),
  duration: int("duration"),
  genre: varchar("genre", { length: 100 }),

  posterUrl: varchar("poster_url", { length: 500 }),

  // Existing full trailer URL
  trailerUrl: varchar("trailer_url", { length: 500 }),

  // New 5-second cinematic preview
  previewUrl: varchar("preview_url", { length: 500 }),
  previewPublicId: varchar("preview_public_id", { length: 255 }),
  previewProvider: varchar("preview_provider", { length: 20 }),
  previewDuration: int("preview_duration"),

  rating: decimal("rating", { precision: 3, scale: 1 }),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});


export const movieViews = mysqlTable(
  "movie_views",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 36 })
      .references(() => users.id, { onDelete: "set null" }),
    viewedAt: timestamp("viewed_at").notNull().defaultNow(),
  },
  (table) => [
    index("movie_views_movie_id_idx").on(table.movieId),
    index("movie_views_viewed_at_idx").on(table.viewedAt),
    index("movie_views_user_id_idx").on(table.userId),

    index("movie_views_viewed_at_movie_id_idx").on(
      table.viewedAt,
      table.movieId,
    ),
  ],
);

export const watchlist = mysqlTable(
  "watchlist",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("watchlist_user_id_idx").on(table.userId),
    index("watchlist_movie_id_idx").on(table.movieId),
    uniqueIndex("watchlist_user_movie_unique").on(table.userId, table.movieId),
  ],
);


export const watchHistory = mysqlTable(
  "watch_history",
  {
    id: varchar("id", { length: 36 }).primaryKey(),

    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),

    progress: int("progress").notNull().default(0),
    duration: int("duration").notNull().default(0),

    watchedAt: timestamp("watched_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex("watch_history_user_movie_unique").on(
      table.userId,
      table.movieId,
    ),

    index("watch_history_user_idx").on(table.userId),
    index("watch_history_movie_idx").on(table.movieId),

    index("watch_history_user_updated_at_idx").on(
      table.userId,
      table.updatedAt,
    ),
  ],
);

export const reviews = mysqlTable(
  "reviews",
  {
    id: varchar("id", { length: 36 }).primaryKey(),

    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),

    rating: int("rating").notNull(),

    reviewText: text("review_text"),

    createdAt: timestamp("created_at").notNull().defaultNow(),

    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .onUpdateNow(),
  },
  (table) => [
    uniqueIndex("reviews_user_movie_unique").on(
      table.userId,
      table.movieId,
    ),

    index("reviews_movie_id_idx").on(table.movieId),

    index("reviews_user_id_idx").on(table.userId),
  ],
);


export const favorites = mysqlTable(
  "favorites",
  {
    id: varchar("id", { length: 36 }).primaryKey(),

    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),

    createdAt: timestamp("created_at")
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("favorites_user_movie_unique").on(
      table.userId,
      table.movieId,
    ),
    index("favorites_user_id_idx").on(table.userId),
    index("favorites_movie_id_idx").on(table.movieId),
  ],
);

//admin activity logs
export const adminActivityLogs = mysqlTable(
  "admin_activity_logs",
  {
    id: varchar("id", { length: 36 }).primaryKey(),

    adminUserId: varchar("admin_user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),

    action: varchar("action", { length: 100 }).notNull(),

    entityType: varchar("entity_type", { length: 50 }).notNull(),

    entityId: varchar("entity_id", { length: 50 }),

    description: text("description").notNull(),

    createdAt: timestamp("created_at")
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    adminUserIdx: index("admin_activity_admin_user_idx").on(
      table.adminUserId,
    ),
    actionIdx: index("admin_activity_action_idx").on(
      table.action
    ),
    createdAtIdx: index("admin_activity_created_at_idx").on(
      table.createdAt,
    ),

  })
);


export const passwordResetTokens = mysqlTable(
  "password_reset_tokens",
  {
    id: varchar("id", { length: 36 }).primaryKey(),

    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    tokenHash: varchar("token_hash", { length: 64 }).notNull(),

    expiresAt: timestamp("expires_at").notNull(),

    usedAt: timestamp("used_at"),

    createdAt: timestamp("created_at")
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("password_reset_token_hash_unique").on(
      table.tokenHash,
    ),
    index("password_reset_user_id_idx").on(table.userId),
  ],
);

export const emailVerificationTokens = mysqlTable(
  "email_verification_tokens",
  {
    id: varchar("id", { length: 36 }).primaryKey(),

    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    tokenHash: varchar("token_hash", { length: 64 }).notNull(),

    expiresAt: timestamp("expires_at").notNull(),

    usedAt: timestamp("used_at"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("email_verification_token_hash_unique").on(table.tokenHash),
    index("email_verification_user_id_idx").on(table.userId),
  ],
);
