ALTER TABLE "movies" ADD CONSTRAINT "movies_duration_check" CHECK ("movies"."duration" IS NULL OR "movies"."duration" >= 1);--> statement-breakpoint
ALTER TABLE "movies" ADD CONSTRAINT "movies_rating_check" CHECK ("movies"."rating" IS NULL OR "movies"."rating" BETWEEN 0 AND 10);--> statement-breakpoint
ALTER TABLE "movies" ADD CONSTRAINT "movies_preview_duration_check" CHECK ("movies"."preview_duration" IS NULL OR "movies"."preview_duration" BETWEEN 1 AND 300);--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_check" CHECK ("reviews"."rating" BETWEEN 1 AND 10);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_check" CHECK ("users"."role" IN ('user', 'admin'));--> statement-breakpoint
ALTER TABLE "watch_history" ADD CONSTRAINT "watch_history_progress_nonnegative" CHECK ("watch_history"."progress" >= 0);--> statement-breakpoint
ALTER TABLE "watch_history" ADD CONSTRAINT "watch_history_duration_nonnegative" CHECK ("watch_history"."duration" >= 0);--> statement-breakpoint
ALTER TABLE "watch_history" ADD CONSTRAINT "watch_history_progress_within_duration" CHECK ("watch_history"."duration" = 0 OR "watch_history"."progress" <= "watch_history"."duration");