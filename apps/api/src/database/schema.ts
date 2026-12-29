import { sql } from "drizzle-orm";

import {
  pgTable,
  varchar,
  timestamp,
  boolean,
  index,
  integer,
  uniqueIndex,
  numeric,
  text,
  check,
} from "drizzle-orm/pg-core";

// USERS
// USERS
export const users = pgTable(
  "users",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    email: varchar("email", { length: 254 }).notNull().unique(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    role: varchar("role", { length: 20 }).notNull().default("user"),
    emailVerified: boolean("email_verified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "users_role_check",
      sql`${table.role} IN ('user', 'admin')`,
    ),
  ],
);

// REFRESH TOKENS
export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 255 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("refresh_tokens_user_id_idx").on(table.userId),
    uniqueIndex("refresh_tokens_token_hash_unique").on(table.tokenHash),
  ],
);

// MOVIES
// MOVIES
export const movies = pgTable(
  "movies",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    description: varchar("description", { length: 2000 }),
    releaseDate: timestamp("release_date", { withTimezone: true, mode: "date" }),
    duration: integer("duration"),
    genre: varchar("genre", { length: 100 }),
    posterUrl: varchar("poster_url", { length: 500 }),
    trailerUrl: varchar("trailer_url", { length: 500 }),
    previewUrl: varchar("preview_url", { length: 500 }),
    previewPublicId: varchar("preview_public_id", { length: 255 }),
    previewProvider: varchar("preview_provider", { length: 20 }),
    previewDuration: integer("preview_duration"),
    rating: numeric("rating", { precision: 3, scale: 1, mode: "number" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "movies_duration_check",
      sql`${table.duration} IS NULL OR ${table.duration} >= 1`,
    ),
    check(
      "movies_rating_check",
      sql`${table.rating} IS NULL OR ${table.rating} BETWEEN 0 AND 10`,
    ),
    check(
      "movies_preview_duration_check",
      sql`${table.previewDuration} IS NULL OR ${table.previewDuration} BETWEEN 1 AND 300`,
    ),
  ],
);

// MOVIE VIEWS
export const movieViews = pgTable(
  "movie_views",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 36 })
      .references(() => users.id, { onDelete: "set null" }),
    viewedAt: timestamp("viewed_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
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

// WATCHLIST
export const watchlist = pgTable(
  "watchlist",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("watchlist_user_id_idx").on(table.userId),
    index("watchlist_movie_id_idx").on(table.movieId),
    uniqueIndex("watchlist_user_movie_unique").on(
      table.userId,
      table.movieId,
    ),
  ],
);

// WATCH HISTORY
export const watchHistory = pgTable(
  "watch_history",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    progress: integer("progress").notNull().default(0),
    duration: integer("duration").notNull().default(0),
    watchedAt: timestamp("watched_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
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
    check(
      "watch_history_progress_nonnegative",
      sql`${table.progress} >= 0`,
    ),
    check(
      "watch_history_duration_nonnegative",
      sql`${table.duration} >= 0`,
    ),
    check(
      "watch_history_progress_within_duration",
      sql`${table.duration} = 0 OR ${table.progress} <= ${table.duration}`,
    ),
  ],
);

// REVIEWS
export const reviews = pgTable(
  "reviews",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    reviewText: text("review_text"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("reviews_user_movie_unique").on(
      table.userId,
      table.movieId,
    ),
    index("reviews_movie_id_idx").on(table.movieId),
    index("reviews_user_id_idx").on(table.userId),
    check(
      "reviews_rating_check",
      sql`${table.rating} BETWEEN 1 AND 10`,
    ),
  ],
);

// FAVORITES
export const favorites = pgTable(
  "favorites",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: varchar("movie_id", { length: 36 })
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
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

// ADMIN ACTIVITY LOGS
export const adminActivityLogs = pgTable(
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
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("admin_activity_admin_user_idx").on(table.adminUserId),
    index("admin_activity_action_idx").on(table.action),
    index("admin_activity_created_at_idx").on(table.createdAt),
  ],
);

// PASSWORD RESET TOKENS
export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("password_reset_token_hash_unique").on(table.tokenHash),
    index("password_reset_user_id_idx").on(table.userId),
  ],
);

// EMAIL VERIFICATION TOKENS
export const emailVerificationTokens = pgTable(
  "email_verification_tokens",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("email_verification_token_hash_unique").on(table.tokenHash),
    index("email_verification_user_id_idx").on(table.userId),
  ],
);
