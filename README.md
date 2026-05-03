# Grocery Booking System

REST API for a grocery catalogue, inventory, and order booking. Admins manage items and stock; users browse the public catalogue and place orders. Stock is updated atomically; admin tools support order listing and status changes with correct inventory side effects.

**Stack:** Node.js, TypeScript (strict), Express, Prisma, PostgreSQL, JWT, Zod, bcrypt.

---

## Contents

- [Prerequisites](#prerequisites)
- [Run with Docker (recommended)](#run-with-docker-recommended)
- [Run without Docker (local)](#run-without-docker-local)
- [Environment variables](#environment-variables)
- [NPM scripts](#npm-scripts)
- [API overview](#api-overview)
- [Demo data & accounts](#demo-data--accounts)
- [Troubleshooting](#troubleshooting)
- [Full API reference](#full-api-reference)
- [Postman collection](#postman-collection)

---

## Prerequisites

| | Docker path | Local path |
|---|-------------|------------|
| **Required** | [Docker](https://docs.docker.com/get-docker/) + Docker Compose v2 | Node.js 20+, npm, PostgreSQL you can connect to |
| **Optional** | — | [Postman](https://www.postman.com/downloads/) or another HTTP client; [psql](https://www.postgresql.org/docs/current/app-psql.html) or a DB GUI |

**You do not need PostgreSQL installed on the host** when using the provided Compose files: the database runs in a container.

---

## Run with Docker (recommended)

All paths are from the repository root.

### Development (`docker-compose.dev.yml`)

Self-contained: **no host `.env` file is required**. Compose sets `DATABASE_URL`, `JWT_SECRET`, and other variables for the API container.

```bash
docker compose -f docker-compose.dev.yml up --build
```

Or:

```bash
npm run docker:dev
```

**What starts:**

| Service | Purpose |
|---------|---------|
| **db** | PostgreSQL 16 (Alpine). Data in volume `pgdata_dev`. |
| **api** | Node API on **http://localhost:3000**. Runs `prisma migrate deploy`, `npm run db:seed`, then `npm run dev` (`ts-node-dev` — restarts on code changes). Source is bind-mounted from your repo. |

**Postgres from your machine:** the `db` service publishes a host port (see `ports` under `db` in `docker-compose.dev.yml`, e.g. `5440:5432`) so you can connect with a GUI or `psql` to `localhost:<that-port>` with user/password/database from the same file.

**Overrides:** optional `.env` on the host or `docker-compose.override.yml`. Variables already set by Docker are not overwritten by `dotenv` when the app loads.

---

### Production (`docker-compose.prod.yml`)

Postgres still runs **only** in Docker. You supply secrets via an env file (not committed).

1. Create a production env file:

   ```bash
   cp .env.production.example .env.production
   ```

2. Edit **`.env.production`**: set at least **`POSTGRES_PASSWORD`** and **`JWT_SECRET`** (minimum **32** characters). Avoid `@`, `:`, `/`, `%` in the DB password, or URL-encode them (Compose builds `DATABASE_URL` from these values).

3. Start:

   ```bash
   docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
   ```

   Or:

   ```bash
   npm run docker:prod
   ```

**API:** **http://localhost:3000** (or the host port you map). The image runs `prisma migrate deploy` on container start, then `node dist/server.js`.

**Logs:**

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f api
```

**Stop:**

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml down
```

---

## Run without Docker (local)

1. Install dependencies and generate Prisma Client:

   ```bash
   npm ci
   npx prisma generate
   ```

2. Copy **`.env.example`** → **`.env`** and set **`DATABASE_URL`**, **`JWT_SECRET`** (≥ 32 chars), **`JWT_EXPIRES_IN`**, **`PORT`**, **`NODE_ENV`**.

3. Create the database and apply migrations:

   ```bash
   npx prisma migrate deploy
   ```

4. (Optional) Seed demo data:

   ```bash
   npm run db:seed
   ```

5. Development server:

   ```bash
   npm run dev
   ```

6. Production-style run:

   ```bash
   npm run build
   npm start
   ```

---

## Environment variables

Validated at startup in `src/config/env.ts`.

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Signing secret; **minimum 32 characters** |
| `JWT_EXPIRES_IN` | JWT lifetime (e.g. `7d`) |
| `PORT` | HTTP port (default `3000` in examples) |
| `NODE_ENV` | `development`, `production`, or `test` |

**Docker dev:** set in `docker-compose.dev.yml` (no local `.env` needed).

**Docker prod:** set in `.env.production` (see `.env.production.example`).

---

## NPM scripts

| Script | Command |
|--------|---------|
| `npm run dev` | Development server (`ts-node-dev`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run `node dist/server.js` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:generate` | `prisma generate` |
| `npm run db:studio` | Prisma Studio |
| `npm run db:seed` | Run `prisma/seed.ts` |
| `npm run docker:dev` | Docker Compose dev stack |
| `npm run docker:prod` | Docker Compose prod stack |

---

## API overview

**Base URL:** `http://localhost:{PORT}/api/v1` (default port **3000**).

**Auth:** Protected routes use header `Authorization: Bearer <jwt>`. Obtain JWT via `POST /auth/register` or `POST /auth/login`.

### Error responses (summary)

| HTTP | Typical cause |
|------|----------------|
| 400 | Validation (`details` from Zod when applicable) |
| 401 | Missing/invalid token or bad login |
| 403 | Wrong role |
| 404 | Not found (including “not your order”) |
| 409 | Duplicate email, insufficient stock, etc. |

Insufficient stock on checkout:

```json
{ "error": "Insufficient stock", "itemId": "<uuid>" }
```

### Route map

| Method | Path | Access |
|--------|------|--------|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| POST | `/admin/items` | Admin |
| GET | `/admin/items` | Admin |
| GET | `/admin/items/:id` | Admin |
| PATCH | `/admin/items/:id` | Admin |
| DELETE | `/admin/items/:id` | Admin |
| GET | `/admin/inventory` | Admin |
| GET | `/admin/inventory/low-stock` | Admin |
| GET | `/admin/inventory/:itemId` | Admin |
| PATCH | `/admin/inventory/:itemId` | Admin |
| GET | `/admin/orders` | Admin |
| GET | `/admin/orders/:id` | Admin |
| PATCH | `/admin/orders/:id/status` | Admin |
| GET | `/items` | **Public** |
| GET | `/items/:id` | **Public** |
| POST | `/orders` | User |
| GET | `/orders` | User |
| GET | `/orders/:id` | User |

**Behaviour notes:**

- **Catalogue** (`GET /items`, `GET /items/:id`): no JWT. Responses expose **`availableStock`** only, not raw warehouse fields.
- **Checkout** (`POST /orders`): creates a **`CONFIRMED`** order and decrements inventory in one transaction; **409** if stock is insufficient.
- **Admin order status** (`PATCH /admin/orders/:id/status`): controlled transitions (e.g. `CONFIRMED` → `CANCELLED` restocks; `CONFIRMED` → `PENDING` restocks; `PENDING` → `CONFIRMED` decrements).

---

## Demo data & accounts

After migrations, seed inserts demo users and products (`prisma/seed.ts`).

| Email | Password | Role |
|-------|----------|------|
| `admin@grocery.demo` | `DemoPass123` | ADMIN |
| `shopper@grocery.demo` | `DemoPass123` | USER |

**Docker dev:** seed runs automatically on each API container start (demo data is reset each time).

**Elsewhere:** `npm run db:seed`

Use the **admin** token for `/admin/*` and the **shopper** token for `/orders`.

---

## Troubleshooting

| Issue | What to check |
|-------|----------------|
| **P1001 / can’t reach DB** inside Docker | API must use host **`db`**, not `localhost`, in `DATABASE_URL`. Dev Compose sets this for you. |
| **500** on API | DB down, migrations missing, or bad `DATABASE_URL`. Check `docker compose … logs api`. |
| **Port already in use** | Change the host side of `ports` in the compose file (e.g. `3000`, or the Postgres host port under `db`). |
| **Prisma / migrate errors** | Run `npx prisma migrate deploy` against the same `DATABASE_URL` the app uses. |

---

## Full API reference

Request/response bodies, query parameters, and admin order status rules are documented in:

**[docs/API.md](docs/API.md)**

---

## Postman collection

The repo includes a Postman **Collection v2.1** export:

**[`question pro.postman_collection.json`](./question%20pro.postman_collection.json)**  
(the filename contains a space — quote it in shells: `"question pro.postman_collection.json"`)

### Import

1. Open [Postman](https://www.postman.com/downloads/).
2. **Import** → **File** → choose `question pro.postman_collection.json` from the project root.
3. Ensure the API is running (e.g. Docker dev or `npm run dev`) on the host/port you expect.

### Base URL

Requests are configured for **`http://localhost:3000`**. If you use another host or port (`PORT` in `.env`, Docker port mapping, or a tunnel), edit each request’s URL or define a **collection variable** (e.g. `baseUrl` = `http://localhost:3000`) and replace hard-coded URLs if you refactor the collection.

### Authentication

Protected routes need a JWT:

1. Call **`POST /auth/register`** or **`POST /auth/login`** (or use [demo accounts](#demo-data--accounts)).
2. Copy **`token`** from the JSON response.
3. For admin routes: set **Authorization** → **Bearer Token** → paste the token (use the **admin** account token for `/admin/*`).
4. For user routes (`/orders`): use the **shopper** user token.

Folders in the collection mirror route groups (auth, admin, catalogue, orders). Catalogue **`GET /items`** requests do not require a token.

---

## Project layout (high level)

```
src/
  config/env.ts
  middleware/
  modules/{auth,items,inventory,orders}/
  app.ts
  server.ts
prisma/
  schema.prisma
  migrations/
Dockerfile              # targets: development | production
docker-compose.dev.yml
docker-compose.prod.yml
question pro.postman_collection.json   # Postman collection (import in Postman)
docs/API.md
```

---

## License

ISC (see `package.json`).
