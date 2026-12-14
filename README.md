# Dexa WFH Attendance & Employee Monitoring System

Fullstack web application for employee Work-From-Home (WFH) attendance and HRD employee master management & attendance monitoring. Built with **NestJS Microservices (TCP)**, **MySQL 8 (TypeORM)**, and **React.js (TypeScript + Vite + Tailwind CSS)**.

---

## Architecture Overview

```
React Web App (apps/web :8080 / :5173)
        |
        | HTTP REST (/api/v1) + Multipart Upload (/uploads)
        v
API Gateway (apps/api-gateway :3000 + Swagger /api/docs)
        |
        +--- TCP :3001 ---> auth-service       ---> MySQL (dexa_auth)
        +--- TCP :3002 ---> employee-service   ---> MySQL (dexa_employee)
        +--- TCP :3003 ---> attendance-service ---> MySQL (dexa_attendance)
```

### Workspace Structure

```text
.
├── apps/
│   ├── api-gateway/        # REST API Gateway, JWT/RBAC guards, Multer upload, Swagger, CSV/Excel export
│   ├── auth-service/       # TCP microservice for authentication, JWT verification, user credentials
│   ├── employee-service/   # TCP microservice for Employee & Department master CRUD
│   ├── attendance-service/ # TCP microservice for WFH check-in/out, history, monitoring, work schedule
│   └── web/                # React SPA (Employee & HRD portals + custom reusable components)
├── packages/
│   └── shared/             # Shared enums, TCP message patterns, RPC error helper, multi-DB TypeORM config
├── docker/                 # Dockerfiles, Nginx config, MySQL multi-database init script
├── docs/                   # PRD, reference SQL DDL, Postman collection
├── scripts/                # Idempotent seed script (departments, accounts, sample attendances & photos)
├── docker-compose.yml      # Full-stack deployment (MySQL + 4 NestJS services + Seeder + React/Nginx)
└── docker-compose.dev.yml  # MySQL-only container for local development
```

---

## Key Features

### 1. Employee Portal (`ROLE: EMPLOYEE`)
- Login with JWT authentication and automatic role-based redirect.
- Real-time WIB clock (`LiveClock`) and active company work schedule display.
- **WFH Check-In & Check-Out** with server-side timestamp capture (`Asia/Jakarta`), duplicate daily check-in prevention, and automatic status calculation (`PRESENT`, `LATE`, `CHECKED_OUT`).
- Dual-mode WFH photo proof component (`ImageUploadCapture`): **Drag-and-drop / file upload** and **live camera with real-time face tracking** (MediaPipe BlazeFace, front/rear camera toggle, JPG/PNG/WebP max 5 MB).
- Personal attendance history with date filters, monthly summary stats, and full-size photo lightbox preview.
- Profile view and password change.

### 2. HRD Admin Portal (`ROLE: HR_ADMIN`)
- Daily WFH attendance KPI dashboard (active employees, checked in today, on time, late, not yet checked in, department headcount).
- **Dynamic Work Schedule Settings**: HRD can adjust work start time, end time, and late tolerance minutes directly from the dashboard.
- **Master Data Karyawan (Full CRUD)**: Create, search/filter, view, update, and soft-delete employees + manage departments.
  - Creating an employee provisions login credentials in `auth-service` with rollback compensation if provisioning fails.
  - Updating employee details syncs login status/email to `auth-service` and emits an update event to `attendance-service`.
- **Attendance Monitoring (Strictly View-Only)**: Multi-criteria filters (search, date range, department, status), photo proof inspection, and **Export to CSV & Excel (`.xlsx`)**. No edit/delete endpoints exist for HRD on attendance records.

### 3. Multi-Database Support
Database connectivity is abstracted via `createTypeOrmConfig()` in `packages/shared/src/database.ts`. MySQL 8 is configured by default (with database-per-service schemas `dexa_auth`, `dexa_employee`, `dexa_attendance`), and switching `DB_TYPE` supports `mysql`, `postgres`, `oracle`, or `mssql` via environment variables. Reference DDL is also available in `docs/database-schema.sql`.

### 4. Custom Frontend Components (`apps/web/src/components/ui/`)
Reusable TypeScript React components built for this app:
- `DataTable<T>`, `Pagination`, `Modal`, `ConfirmDialog`
- `ImageUploadCapture` (file upload + webcam capture), `PhotoLightboxModal`
- `LiveClock`, `StatCard`, `StatusBadge`, `ToastProvider`
- `Button`, `Input`, `Select`, `Textarea`, `Card`

---

## Quick Start (Docker Compose)

Make sure Docker Desktop is running, then run:

```bash
docker compose up --build -d
```

Services will start automatically and seed demo data once healthy:
- **Web App (React + Nginx)**: http://localhost:8080
- **API Gateway**: http://localhost:3000/api/v1
- **Swagger Documentation**: http://localhost:3000/api/docs
- **Health Check**: http://localhost:3000/api/v1/health

To stop all containers:

```bash
docker compose down
```

---

## Local Development Setup

Requirements: Node.js 20+ (tested on Node 24) and Docker (or local MySQL 8).

```bash
# 1. Copy environment file
cp .env.example .env

# 2. Install dependencies across all workspaces
npm install

# 3. Build shared package
npm run build:shared

# 4. Start MySQL 8 container (creates dexa_auth, dexa_employee, dexa_attendance)
npm run dev:db

# 5. Start all backend microservices + API Gateway + React dev server
npm run dev

# 6. In a separate terminal (once services finish booting), run the seed script
npm run seed
```

Local URLs:
- **Frontend (Vite)**: http://localhost:5173
- **API Gateway**: http://localhost:3000/api/v1
- **Swagger UI**: http://localhost:3000/api/docs

---

## Demo Accounts

All seeded accounts use password: `Password123!`

| Role | Name | Email | Note |
| :--- | :--- | :--- | :--- |
| `HR_ADMIN` | Ratna Kusuma | `hrd@dexagroup.com` | Dashboard, Monitoring (View-Only), Master Karyawan CRUD |
| `EMPLOYEE` | Budi Santoso | `budi.santoso@dexagroup.com` | Ready for live Check-In today (has past 5 days history) |
| `EMPLOYEE` | Siti Rahmawati | `siti.rahma@dexagroup.com` | Already checked in today (ready to test Check-Out) |
| `EMPLOYEE` | Nadia Putri | `nadia.putri@dexagroup.com` | Ready for live Check-In today |

---

## Running Tests

```bash
npm test
```

Additional documentation:
- Product Requirements Document: [docs/PRD.md](docs/PRD.md)
- Reference Database Schema: [docs/database-schema.sql](docs/database-schema.sql)
- Postman Collection: [docs/postman_collection.json](docs/postman_collection.json)
