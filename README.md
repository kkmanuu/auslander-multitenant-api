# Auslander API — Multi-Tenant SaaS Backend

A REST API built with **Node.js**, **TypeScript**, and **NestJS** that supports multiple organizations (tenants) managing their own projects with strict data isolation.

---

## Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Framework**: NestJS
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Auth**: JWT (JSON Web Tokens) + bcrypt

---

## Project Structure

```
src/
├── auth/
│   ├── dto/
│   │   ├── login.dto.ts          # Validates login request body
│   │   └── register.dto.ts       # Validates register request body
│   ├── guards/
│   │   └── jwt-auth.guard.ts     # Protects routes with JWT
│   ├── strategies/
│   │   └── jwt.strategy.ts       # Extracts & validates JWT payload
│   ├── auth.controller.ts        # POST /auth/register, POST /auth/login
│   ├── auth.module.ts
│   ├── auth.service.ts           # Register & login business logic
│   └── user.entity.ts            # Users table (id, email, password, tenant_id)
├── tenants/
│   ├── dto/
│   │   └── create-tenant.dto.ts
│   ├── tenant.entity.ts          # Tenants table (id, name, created_at)
│   ├── tenants.controller.ts     # POST /tenants, GET /tenants/:id
│   ├── tenants.module.ts
│   └── tenants.service.ts
├── projects/
│   ├── dto/
│   │   └── create-project.dto.ts
│   ├── project.entity.ts         # Projects table (id, name, tenant_id, created_at)
│   ├── projects.controller.ts    # POST /projects, GET /projects
│   ├── projects.module.ts
│   └── projects.service.ts
├── app.module.ts                 # Root module — wires everything together
└── main.ts                       # Entry point — starts the HTTP server
```

---

## Database Design

### Tables

```
tenants
  id          UUID  PRIMARY KEY
  name        TEXT  UNIQUE NOT NULL
  created_at  TIMESTAMP

users
  id          UUID  PRIMARY KEY
  email       TEXT  UNIQUE NOT NULL
  password    TEXT  NOT NULL          -- bcrypt hash
  tenant_id   UUID  REFERENCES tenants(id)

projects
  id          UUID  PRIMARY KEY
  name        TEXT  NOT NULL
  tenant_id   UUID  REFERENCES tenants(id)
  created_at  TIMESTAMP
```

### Relationships

- One **Tenant** has many **Users** (one-to-many)
- One **Tenant** has many **Projects** (one-to-many)
- `tenant_id` on both `users` and `projects` is a **foreign key** pointing to `tenants.id`

TypeORM creates all tables and foreign key constraints automatically via `synchronize: true` (development mode).

---

## How Tenant Isolation Works

1. When a user **registers**, they supply a `tenantId` — linking them to an organization.
2. When a user **logs in**, their `tenantId` is embedded inside the signed JWT token.
3. On every protected request, the JWT is verified and `tenantId` is extracted from the token payload.
4. The `tenantId` from the token (not the request body) is used to query/create data — so users **cannot access or create data outside their own tenant**.

---

## Prerequisites

- Node.js v18 or higher
- npm v9 or higher
- PostgreSQL v14 or higher

---

## Step 1 — Install PostgreSQL

**macOS (Homebrew):**
```bash
brew install postgresql@15
brew services start postgresql@15
echo 'export PATH="/opt/homebrew/opt/postgresql@15/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

**Ubuntu/Debian Linux:**
```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**Verify PostgreSQL is running:**
```bash
# macOS
brew services list | grep postgresql

# Linux
sudo systemctl status postgresql
```

---

## Step 2 — Create the Database

Open the PostgreSQL shell:

```bash
psql -U postgres
```

Run these commands inside the shell:

```sql
CREATE DATABASE auslander_db;
\l
\q
```

- `CREATE DATABASE auslander_db;` — creates the database
- `\l` — lists all databases (confirm `auslander_db` is listed)
- `\q` — exits the shell

---

## Step 3 — Install Node.js

**macOS:**
```bash
brew install node
```

**Ubuntu/Linux:**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

**Verify:**
```bash
node -v   # v18.x or v20.x
npm -v
```

---

## Step 4 — Clone and Set Up the Project

```bash
git clone <your-repository-url>
cd auslander-api
```

Install dependencies:
```bash
npm install
```

---

## Step 5 — Configure Environment Variables

Copy the example file and edit it:
```bash
cp .env.example .env
```

Open `.env` and update the values:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=auslander_db

JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=1d

PORT=3000
```

> **Important**: Set `DB_PASSWORD` to whatever password you chose when installing PostgreSQL. If you didn't set one, try leaving it empty.

---

## Step 6 — Run the Application

**Development mode** (auto-reloads on file changes):
```bash
npm run start:dev
```

**Production mode:**
```bash
npm run build
npm run start
```

You should see:
```
Application running on http://localhost:3000
```

TypeORM will automatically create the `tenants`, `users`, and `projects` tables in PostgreSQL on first start.

---

## API Endpoints

### Authentication

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/register` | Create a new user | No |
| POST | `/auth/login` | Login and receive JWT | No |

### Tenants

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/tenants` | Create a new tenant | Yes |
| GET | `/tenants/:id` | Get tenant by ID | Yes |

### Projects

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/projects` | Create a project (uses tenant from JWT) | Yes |
| GET | `/projects` | List all projects for your tenant | Yes |

---

## Testing the API

### Using curl

#### 1. Create a Tenant
```bash
# First, login with any account, or create a tenant without auth if you're bootstrapping.
# To bootstrap: temporarily test this route.

curl -X POST http://localhost:3000/tenants \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{ "name": "Acme Corp" }'
```

Response:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Acme Corp",
  "createdAt": "2024-01-15T10:00:00.000Z"
}
```

#### 2. Register a User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@acme.com",
    "password": "secret123",
    "tenantId": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

Response:
```json
{ "message": "User registered successfully" }
```

#### 3. Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@acme.com",
    "password": "secret123"
  }'
```

Response:
```json
{ "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
```

Copy the `access_token` value for the next requests.

#### 4. Create a Project
```bash
curl -X POST http://localhost:3000/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{ "name": "Website Redesign" }'
```

Response:
```json
{
  "id": "7f3e1234-...",
  "name": "Website Redesign",
  "tenantId": "550e8400-...",
  "createdAt": "2024-01-15T10:05:00.000Z"
}
```

#### 5. List Projects
```bash
curl -X GET http://localhost:3000/projects \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

Response:
```json
[
  {
    "id": "7f3e1234-...",
    "name": "Website Redesign",
    "tenantId": "550e8400-...",
    "createdAt": "2024-01-15T10:05:00.000Z"
  }
]
```

#### 6. Get a Tenant
```bash
curl -X GET http://localhost:3000/tenants/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

### Using Postman

1. Open Postman and create a new collection named **Auslander API**.
2. For each request, set:
   - **Method** and **URL** as shown in the table above.
   - **Headers**: `Content-Type: application/json`
   - **Body**: raw JSON as shown in the curl examples.
3. After login, copy the `access_token` value.
4. For protected routes, go to the **Authorization** tab → select **Bearer Token** → paste the token.

---

## Bootstrapping Order

Since creating tenants requires a JWT, follow this order:

1. Temporarily use a database client (like `psql` or TablePlus) to insert a first tenant manually:
```sql
INSERT INTO tenants (id, name, created_at)
VALUES (gen_random_uuid(), 'First Tenant', NOW());
```

2. Then call `POST /auth/register` with that tenant's ID.
3. Call `POST /auth/login` to get your JWT.
4. Use the JWT for all further requests including creating more tenants.

---

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `ECONNREFUSED` | PostgreSQL not running | Run `brew services start postgresql@15` or `sudo systemctl start postgresql` |
| `password authentication failed` | Wrong DB password in `.env` | Update `DB_PASSWORD` in `.env` |
| `401 Unauthorized` | Missing or expired JWT | Login again and copy the new token |
| `403 Forbidden` | Accessing another tenant's data | You can only access your own tenant's resources |
| `409 Conflict` | Duplicate email or tenant name | Use a different email or tenant name |