# Auslander API — Multi-Tenant SaaS Backend

A REST API built with **Node.js**, **TypeScript**, and **NestJS** that allows multiple organizations (tenants) to manage their own projects with strict data isolation between tenants.

---

## Tech Stack

- **Runtime**: Node.js v18+
- **Language**: TypeScript
- **Framework**: NestJS
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Authentication**: JWT (JSON Web Tokens) + bcrypt

---

## Project Structure

```
auslander-api/
├── src/
│   ├── auth/
│   │   ├── dto/
│   │   │   ├── login.dto.ts          # Validates login request body
│   │   │   └── register.dto.ts       # Validates register request body
│   │   ├── guards/
│   │   │   └── jwt-auth.guard.ts     # Protects routes requiring authentication
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts       # Extracts and validates JWT payload
│   │   ├── auth.controller.ts        # POST /auth/register, POST /auth/login
│   │   ├── auth.module.ts
│   │   ├── auth.service.ts           # Register and login business logic
│   │   └── user.entity.ts            # Users table (id, email, password, tenant_id)
│   ├── tenants/
│   │   ├── dto/
│   │   │   └── create-tenant.dto.ts
│   │   ├── tenant.entity.ts          # Tenants table (id, name, created_at)
│   │   ├── tenants.controller.ts     # POST /tenants, GET /tenants/:id
│   │   ├── tenants.module.ts
│   │   └── tenants.service.ts
│   ├── projects/
│   │   ├── dto/
│   │   │   └── create-project.dto.ts
│   │   ├── project.entity.ts         # Projects table (id, name, tenant_id, created_at)
│   │   ├── projects.controller.ts    # POST /projects, GET /projects
│   │   ├── projects.module.ts
│   │   └── projects.service.ts
│   ├── app.module.ts                 # Root module — connects all modules and database
│   └── main.ts                       # Entry point — bootstraps the HTTP server
├── .env.example                      # Environment variable template (safe to commit)
├── .eslintrc.js                      # Linting rules
├── .gitignore
├── .prettierrc                       # Code formatting rules
├── nest-cli.json                     # NestJS CLI configuration
├── package.json
├── tsconfig.json                     # TypeScript configuration
├── tsconfig.build.json               # TypeScript configuration for production build
└── README.md
```

---

## Database Design

### Tables

```
tenants
  id          UUID       PRIMARY KEY
  name        VARCHAR    UNIQUE NOT NULL
  created_at  TIMESTAMP  NOT NULL

users
  id          UUID       PRIMARY KEY
  email       VARCHAR    UNIQUE NOT NULL
  password    VARCHAR    NOT NULL          -- stored as bcrypt hash
  tenant_id   UUID       REFERENCES tenants(id)

projects
  id          UUID       PRIMARY KEY
  name        VARCHAR    NOT NULL
  tenant_id   UUID       REFERENCES tenants(id) ON DELETE CASCADE
  created_at  TIMESTAMP  NOT NULL
```

### Relationships

- One **Tenant** has many **Users** — one-to-many
- One **Tenant** has many **Projects** — one-to-many
- `tenant_id` on both `users` and `projects` is a **foreign key** pointing to `tenants.id`

> Tables and foreign key constraints are created automatically by TypeORM on first run via `synchronize: true`.

---

## How Tenant Isolation Works

1. When a user **registers**, they provide a `tenantId` — linking their account to a specific organization.
2. When a user **logs in**, their `tenantId` is cryptographically signed inside the JWT token.
3. On every protected request, the JWT is verified and `tenantId` is extracted from the token payload — never from the request body.
4. All database queries are automatically scoped to that `tenantId`, making it impossible for a user to access or modify another tenant's data.

---

## Prerequisites

- Node.js v18 or higher — https://nodejs.org
- npm v9 or higher (comes with Node.js)
- PostgreSQL v14 or higher — https://www.postgresql.org/download

---

## Local Setup Guide

### Step 1 — Install PostgreSQL

**Windows:**
1. Download the installer from https://www.postgresql.org/download/windows
2. Run the installer and follow the steps
3. When prompted, set a password for the `postgres` user — **remember this password**
4. Keep the default port `5432`
5. After installation, open **SQL Shell (psql)** from the Start Menu

**macOS:**
```bash
brew install postgresql@15
brew services start postgresql@15
echo 'export PATH="/opt/homebrew/opt/postgresql@15/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

---

### Step 2 — Create the Database

**Windows** — open SQL Shell (psql) from the Start Menu, press Enter to accept all defaults, enter your password, then run:

**macOS/Linux** — open a terminal and run `psql -U postgres`, then:

```sql
CREATE DATABASE auslander_db;
\l
\q
```

- `CREATE DATABASE auslander_db;` — creates the database
- `\l` — lists all databases (confirm `auslander_db` appears)
- `\q` — exits the shell

---

### Step 3 — Install Node.js

**Windows/macOS:** Download the LTS installer from https://nodejs.org and run it.

**Ubuntu/Linux:**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

Verify installation:
```bash
node -v
npm -v
```

---

### Step 4 — Clone the Repository

```bash
git clone git@github.com:kkmanuu/auslander-multitenant-api.git
cd auslander-multitenant-api
```

Install all dependencies:
```bash
npm install
```

---

### Step 5 — Configure Environment Variables

Create a `.env` file by copying the example:

```bash
# macOS/Linux
cp .env.example .env

# Windows (PowerShell)
copy .env.example .env
```

Open the `.env` file and fill in your values:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password_here
DB_NAME=auslander_db

JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=1d

PORT=3000
```

> **Note:** `DB_PASSWORD` must match the password you set when installing PostgreSQL.

---

### Step 6 — Run the Application

**Development mode** (auto-reloads on file changes):
```bash
npm run start:dev
```

**Production mode:**
```bash
npm run build
npm run start:prod
```

When the server starts successfully you will see:
```
Application running on http://localhost:3000
```

TypeORM will automatically create the `tenants`, `users`, and `projects` tables in your PostgreSQL database on the first run.

---

## API Endpoints

### Authentication — Public Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Create a new user account |
| POST | `/auth/login` | Login and receive a JWT token |

### Tenants — Protected Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/tenants` | Create a new tenant (organization) |
| GET | `/tenants/:id` | Get a tenant by ID |

### Projects — Protected Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/projects` | Create a project under your tenant |
| GET | `/projects` | List all projects for your tenant |

> All protected routes require the `Authorization: Bearer <token>` header.

---

## Bootstrapping — First Run Order

Because creating a tenant requires a JWT token, and registering a user requires a tenant, follow this one-time bootstrap order:

**1. Insert your first tenant directly via SQL:**

Open SQL Shell (psql), connect to the database, and run:
```sql
\c auslander_db
INSERT INTO tenants (id, name, created_at) VALUES (gen_random_uuid(), 'My Company', NOW());
SELECT * FROM tenants;
```

Copy the `id` value from the result — you will need it in the next step.

**2. Register a user** using `POST /auth/register` with that tenant ID.

**3. Login** using `POST /auth/login` to receive your JWT token.

**4. Use the JWT** for all subsequent requests — including creating more tenants.

---

## Testing the API

### Using Postman

1. Download and install Postman from https://www.postman.com/downloads
2. Create a new collection called **Auslander API**
3. For protected routes, go to the **Authorization** tab → select **Bearer Token** → paste your token

#### Register a User
- **Method:** POST
- **URL:** `http://localhost:3000/auth/register`
- **Body** (raw JSON):
```json
{
  "email": "alice@mycompany.com",
  "password": "secret123",
  "tenantId": "YOUR_TENANT_ID_FROM_SQL"
}
```

#### Login
- **Method:** POST
- **URL:** `http://localhost:3000/auth/login`
- **Body** (raw JSON):
```json
{
  "email": "alice@mycompany.com",
  "password": "secret123"
}
```
**Response:**
```json
{ "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
```

#### Create a Project
- **Method:** POST
- **URL:** `http://localhost:3000/projects`
- **Authorization:** Bearer Token → paste your access_token
- **Body** (raw JSON):
```json
{ "name": "Website Redesign" }
```

#### List Projects
- **Method:** GET
- **URL:** `http://localhost:3000/projects`
- **Authorization:** Bearer Token → paste your access_token

#### Get a Tenant
- **Method:** GET
- **URL:** `http://localhost:3000/tenants/YOUR_TENANT_ID`
- **Authorization:** Bearer Token → paste your access_token

---

### Using curl

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@mycompany.com","password":"secret123","tenantId":"YOUR_TENANT_ID"}'

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@mycompany.com","password":"secret123"}'

# Create a project
curl -X POST http://localhost:3000/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{"name":"Website Redesign"}'

# List projects
curl -X GET http://localhost:3000/projects \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `ECONNREFUSED` | PostgreSQL is not running | **Windows:** Open Services (`services.msc`), find PostgreSQL, click Start. **macOS:** `brew services start postgresql@15`. **Linux:** `sudo systemctl start postgresql` |
| `password authentication failed` | Wrong DB password in `.env` | Update `DB_PASSWORD` in your `.env` file to match your PostgreSQL password |
| `database "auslander_db" does not exist` | Database was not created | Open SQL Shell (psql) and run `CREATE DATABASE auslander_db;` |
| `401 Unauthorized` | Missing or expired JWT token | Login again at `POST /auth/login` and copy the new token |
| `403 Forbidden` | Trying to access another tenant's data | Each user can only access their own tenant's resources |
| `409 Conflict` | Duplicate email or tenant name | Use a different email address or tenant name |
| `nest: command not found` | NestJS CLI not installed | Run `npm install -g @nestjs/cli` |

---

## Author

**Emmanuel Kipngeno**
- GitHub: [@kkmanuu](https://github.com/kkmanuu)
- LinkedIn: [Emmanuel Kipngeno](https://www.linkedin.com/in/emmanuel-kipngeno/)

## Licence

This project is [MIT](./LICENSE.md) licensed.
<p align="right">(<a href="#readme-top">back to top</a>)</p>