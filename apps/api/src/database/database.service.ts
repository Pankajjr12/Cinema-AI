
import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import postgres from "postgres";
import {
  drizzle,
  type PostgresJsDatabase,
} from "drizzle-orm/postgres-js";

import * as schema from "./schema.js";

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private client!: ReturnType<typeof postgres>;

  db!: PostgresJsDatabase<typeof schema>;

  constructor(private readonly config: ConfigService) { }

  async onModuleInit(): Promise<void> {
    const databaseUrl =
      this.config.getOrThrow<string>("DATABASE_URL");

    const nodeEnv = this.config.get<string>("NODE_ENV", "development");
    const databaseSsl =
      this.config.get<string>("DATABASE_SSL", "false") === "true";

    this.client = postgres(databaseUrl, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 15,
      prepare: false,
      ssl: databaseSsl ? "require" : false,
    });

    await this.client`SELECT 1`;

    this.db = drizzle(this.client, { schema });
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.end({ timeout: 5 });
    }
  }
}
