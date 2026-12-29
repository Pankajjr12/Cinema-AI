
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";

import { AppModule } from "./app.module.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable graceful shutdown hooks
  app.enableShutdownHooks();

  const nodeEnv = process.env.NODE_ENV || "development";
  const port = Number(process.env.PORT) || 4000;
  const apiPrefix = (
    process.env.API_PREFIX || "api/v1"
  ).replace(/^\/+|\/+$/g, "");

  // API prefix
  app.setGlobalPrefix(apiPrefix);

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: true,
      crossOriginEmbedderPolicy: false,
      hsts:
        nodeEnv === "production"
          ? {
            maxAge: 31536000,
            includeSubDomains: true,
          }
          : false,
    }),
  );

  // CORS configuration
  const corsOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (nodeEnv === "production" && corsOrigins.length === 0) {
    throw new Error(
      "CORS_ORIGINS must contain at least one valid origin in production",
    );
  }

  app.enableCors({
    origin:
      corsOrigins.length > 0
        ? corsOrigins
        : ["http://localhost:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  // Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger only in development and test
  if (nodeEnv !== "production") {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("Lucrezia Client CinPlex AI API")
      .setDescription("Cinema AI streaming platform backend API")
      .setVersion("1.0")
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);

    SwaggerModule.setup("api/docs", app, document);
  }

  await app.listen(port, "0.0.0.0");

  console.log(
    `CINEMA AI API is running on port ${port} with prefix /${apiPrefix}`,
  );
}

bootstrap().catch((error: unknown) => {
  console.error("Failed to start Cinema AI API:", error);
  process.exit(1);
});
