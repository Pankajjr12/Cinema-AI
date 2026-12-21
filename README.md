# Cinema AI --- Backend

Cinema AI is an AI-ready movie and streaming platform backend built with
**NestJS**, **TypeScript**, **MySQL**, and **Drizzle ORM**. This
repository section contains the backend API only; it does not document
or configure the web or mobile clients.

## Overview

The API provides the core services for a streaming platform, including:

-   User registration, login, email verification, password reset, and
    token refresh
-   JWT authentication, role-based access control, and request
    throttling
-   Movie catalogue management and discovery
-   Watch history and viewing progress
-   Watchlists and favorites
-   Movie reviews and ratings
-   Admin dashboard and activity logs
-   Short video preview management through Cloudinary
-   MySQL persistence through Drizzle ORM

## Technology stack

  Area                 Technology
  -------------------- ---------------------------
  Runtime              Node.js
  Framework            NestJS
  Language             TypeScript
  Database             MySQL
  ORM and migrations   Drizzle ORM / Drizzle Kit
  Authentication       Passport JWT
  Password hashing     Argon2id
  Email                Nodemailer (SMTP)
  Media previews       Cloudinary
  API documentation    Swagger / OpenAPI
  Package manager      pnpm

## Backend structure

The API source is organized by feature modules:

``` text
apps/
└── api/
    ├── src/
    │   ├── auth/
    │   ├── users/
    │   ├── movies/
    │   ├── watchlist/
    │   ├── watch-history/
    │   ├── reviews/
    │   ├── favorites/
    │   ├── trailers/
    │   ├── admin-dashboard/
    │   ├── admin-activity-logs/
    │   ├── database/
    │   ├── app.module.ts
    │   └── main.ts
    ├── drizzle/
    ├── drizzle.config.ts
    └── .env.example
```

The exact files may evolve as the project develops.

## Requirements

Install the following before running the backend:

-   Node.js (the project has been developed with Node.js 22)
-   pnpm
-   MySQL 8 or a compatible MySQL service

## Setup

1.  Install workspace dependencies from the repository root:

    ``` powershell
    cd D:\cinema-ai
    pnpm install
    ```

2.  Create a MySQL database for the API and configure a database user
    with the required permissions.

3.  Create `apps/api/.env` using the variable names in `.env.example`.
    Never commit `.env` or share its secret values.

4.  From `apps/api`, install or access the API's declared scripts and
    start the development server:

    ``` powershell
    cd D:\cinema-ai\apps\api
    pnpm run start:dev
    ```

    If the script name differs in `apps/api/package.json`, use the
    script defined there.

## Environment variables

Configure these variables in `apps/api/.env`. Use your own local or
deployment values; do not commit credentials.

  -----------------------------------------------------------------------
  Variable                            Purpose
  ----------------------------------- -----------------------------------
  `NODE_ENV`                          Runtime environment: development,
                                      test, or production

  `PORT`                              API listening port

  `API_PREFIX`                        Intended API route prefix

  `CORS_ORIGINS`                      Comma-separated allowed frontend
                                      origins

  `FRONTEND_URL`                      Frontend base URL used in email
                                      links

  `DATABASE_URL`                      MySQL connection URL

  `AUTH_ACCESS_TOKEN_SECRET`          Secret used to sign access tokens

  `AUTH_REFRESH_TOKEN_SECRET`         Secret used to hash/verify refresh
                                      tokens

  `AUTH_ACCESS_TOKEN_TTL`             Intended access-token lifetime
                                      setting

  `AUTH_REFRESH_TOKEN_TTL`            Refresh-token lifetime

  `REDIS_HOST`                        Redis host, if Redis-backed
                                      services are configured

  `REDIS_PORT`                        Redis port, if Redis-backed
                                      services are configured

  `MAIL_HOST`                         SMTP server hostname

  `MAIL_PORT`                         SMTP server port

  `MAIL_SECURE`                       SMTP TLS mode

  `MAIL_USER`                         SMTP username

  `MAIL_PASSWORD`                     SMTP password or app password

  `MAIL_FROM`                         Sender address shown on outgoing
                                      email

  `CLOUDINARY_CLOUD_NAME`             Cloudinary cloud name

  `CLOUDINARY_API_KEY`                Cloudinary API key

  `CLOUDINARY_API_SECRET`             Cloudinary API secret
  -----------------------------------------------------------------------

Use access and refresh secrets of at least 32 characters. Store
production values in your hosting provider's secret/environment-variable
manager.

## Database migrations

Drizzle Kit manages database schema migrations. From `apps/api`:

``` powershell
# Generate a migration after changing the Drizzle schema
pnpm exec drizzle-kit generate

# Apply pending migrations
pnpm exec drizzle-kit migrate
```

Review generated SQL before applying it to important environments. For
production, apply reviewed migrations; do not use schema push as a
substitute for a migration workflow. Back up the database before
significant schema changes.

## Running and checking the API

The API currently uses the global route prefix:

``` text
/api/v1
```

When running locally with the default port, the base URL is:

``` text
http://localhost:4000/api/v1
```

In non-production environments, Swagger documentation is configured at:

``` text
http://localhost:4000/api/docs
```

Swagger is intentionally not exposed by the current bootstrap
configuration when `NODE_ENV=production`.

Useful checks from `apps/api`:

``` powershell
# TypeScript type check
pnpm exec tsc --noEmit

# Inspect available package scripts
Get-Content package.json
```

## Security notes

-   Protect all `.env` files and never commit secrets, credentials,
    tokens, or database URLs.
-   Use HTTPS and provider-recommended TLS settings for production
    database connections.
-   Configure `CORS_ORIGINS` with only trusted frontend origins in
    production.
-   Keep access and refresh token secrets strong and private.
-   Keep Swagger disabled in production unless it is deliberately
    protected and required.
-   Review rate-limit storage before running multiple API instances;
    in-memory throttling is not shared across instances.
-   Use least-privilege database credentials and maintain regular
    backups.
-   Validate and review all uploaded media and keep Cloudinary
    credentials server-side.

## Feature modules

  -----------------------------------------------------------------------
  Module                              Responsibility
  ----------------------------------- -----------------------------------
  `auth`                              Registration, login, verification,
                                      password reset, refresh, and logout

  `users`                             Profile and user administration

  `movies`                            Movie catalogue, discovery, and
                                      view recording

  `watchlist`                         Add, list, and remove saved movies

  `watch-history`                     Viewing progress and watch history

  `reviews`                           Movie ratings and written reviews

  `favorites`                         User favorite movies

  `trailers`                          Cloudinary preview upload workflow

  `admin-dashboard`                   Administrative statistics and
                                      analytics

  `admin-activity-logs`               Administrative action records

  `database`                          MySQL pool and Drizzle database
                                      connection
  -----------------------------------------------------------------------

## Project status

This README describes the backend architecture and the features
implemented during development. Before deploying, verify the current
environment configuration, database migrations, endpoint authorization,
SMTP delivery, Cloudinary upload flow, and production hosting settings.

## License

Add the project's chosen license here before publishing or distributing
the repository.
