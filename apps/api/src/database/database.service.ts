
import {
    Injectable,
    OnModuleDestroy,
    OnModuleInit,
  } from "@nestjs/common";
  import { ConfigService } from "@nestjs/config";
  import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
  import mysql from "mysql2/promise";

  @Injectable()
  export class DatabaseService
    implements OnModuleInit, OnModuleDestroy
  {
    private pool!: mysql.Pool;
    db!: MySql2Database;

    constructor(private readonly config: ConfigService) {}

    async onModuleInit() {
      this.pool = mysql.createPool({
        uri: this.config.getOrThrow<string>("DATABASE_URL"),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        ssl: undefined,
        enableKeepAlive: true,
        allowPublicKeyRetrieval: true,
      });

      await this.pool.query("SELECT 1");

      this.db = drizzle(this.pool);
    }

    async onModuleDestroy() {
      await this.pool?.end();
    }
  }
