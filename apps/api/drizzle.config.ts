
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/database/schema.ts",
  out: "./drizzle-pg",
  dbCredentials: {
    url: process.env.DIRECT_URL!,
  },
  strict: true,
  verbose: true,
});
