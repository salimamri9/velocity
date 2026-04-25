# LMS Portal

Full-stack Learning Management System with a Django REST API backend and a React frontend.

## Tech Stack

- **Backend:** Django 5, Django REST Framework, JWT auth, Celery, Redis, PostgreSQL
- **Frontend:** React 18, TypeScript, Material UI
- **Storage:** MinIO (S3-compatible)
- **Infra:** Docker Compose (dev + production variants)

## Project Structure

```text
backend/    Django API and business logic
frontend/   React app
nginx/      Production reverse proxy config
```

## Quick Start (Docker)

1. Start all services:
   ```bash
   make start
   ```
2. Apply migrations:
   ```bash
   make migrate
   ```
3. Open:
   - Frontend: `http://localhost:3000`
   - API: `http://localhost:8000/api`
   - Swagger: `http://localhost:8000/api/docs/`
   - Mailhog: `http://localhost:8025`
   - MinIO console: `http://localhost:9003`

## Common Commands

- `make start` / `make stop` / `make restart`
- `make logs`, `make logs-back`, `make logs-front`
- `make build`
- `make test`
- `make shell`
- `make superuser`
- `make clean`

## Authentication Flow

- Public endpoints:
  - `POST /api/auth/send-otp/`
  - `POST /api/auth/register/`
  - `POST /api/auth/login/`
  - `POST /api/auth/refresh/`
- Protected endpoints use:
  - `Authorization: Bearer <access_token>`

## API Modules

- Auth & users
- Courses, categories, materials, modules, chapters
- Assignments & submissions
- Quizzes & attempts
- Grades
- Announcements
- Analytics dashboards

See full endpoint reference in `API_ENDPOINTS.md`.

## Environment Notes

- Default Django settings module: `config.settings.development`
- Development compose exposes Postgres on host port `5433`
- API docs routes:
  - `/api/schema/`
  - `/api/docs/`
  - `/api/redoc/`
