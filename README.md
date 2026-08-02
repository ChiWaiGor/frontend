# RBAC Admin Frontend

Production-ready Next.js frontend for the NestJS RBAC API in [`cursor-3`](../cursor-3).

## Stack

- Next.js App Router + TypeScript
- BFF auth proxy with httpOnly cookies (tokens never exposed to browser JS)
- OpenAPI-generated types + TanStack Query
- Tailwind CSS + shadcn/ui

## Prerequisites

- Node.js 20+
- Running [`cursor-3`](../cursor-3) API (default `http://localhost:5000`)

## Setup

```bash
cp .env.example .env.local
npm install
npm run openapi:generate   # optional if schema.d.ts already committed
npm run dev                # http://localhost:3000 (port from PORT in .env.local)
```

### Backend CORS

Add the frontend origin to the API `CORS_ORIGINS` (only needed if calling the API directly; the BFF uses server-side Bearer auth):

```env
CORS_ORIGINS=http://localhost:3000
```

## Environment variables

| Variable               | Description                                                                       |
| ---------------------- | --------------------------------------------------------------------------------- |
| `API_URL`              | Backend origin (e.g. `http://localhost:5000`)                                     |
| `PORT`                 | Listen port for `npm run dev` / `start` (keep in sync with `NEXT_PUBLIC_APP_URL`) |
| `NEXT_PUBLIC_APP_URL`  | Frontend origin for CSRF checks                                                   |
| `AUTH_COOKIE_SECURE`   | `true` in production (HTTPS)                                                      |
| `AUTH_COOKIE_SAMESITE` | Cookie SameSite policy (`lax` recommended)                                        |
| `OPENAPI_SPEC`         | Path/URL to OpenAPI JSON for codegen                                              |

## Architecture

```text
Browser → Next.js BFF (/api/auth/*, /api/proxy/*) → NestJS /api/v1/*
```

- Login/register set httpOnly cookies on the Next.js origin
- All API calls go through `/api/proxy` with server-side Bearer injection
- Refresh token rotation handled transparently on 401

## Scripts

| Script                     | Description                            |
| -------------------------- | -------------------------------------- |
| `npm run dev`              | Start dev server (port from `PORT`)    |
| `npm run build`            | Production build (standalone output)   |
| `npm run lint`             | ESLint                                 |
| `npm run format`           | Prettier write                         |
| `npm run format:check`     | Prettier check (also runs on pre-push) |
| `npm run typecheck`        | TypeScript check                       |
| `npm run test`             | Vitest unit tests                      |
| `npm run openapi:generate` | Regenerate API types                   |

Git hooks (via husky, installed by `npm install`):

- **pre-commit** — runs Prettier on staged files via lint-staged
- **pre-push** — runs `npm run format:check` (same check as CI)

## Docker

```bash
docker build \
  --build-arg API_URL=http://host.docker.internal:5000 \
  --build-arg NEXT_PUBLIC_APP_URL=http://localhost:3000 \
  -t rbac-frontend .
docker run -p 3000:3000 \
  -e API_URL=http://host.docker.internal:5000 \
  -e NEXT_PUBLIC_APP_URL=http://localhost:3000 \
  rbac-frontend
```

## Default admin (after backend seed)

- Email: `admin@example.com`
- Password: `Admin123!@#`

## Features

- Auth: register, login, logout, email verification, password reset, change password
- Profile: account details, session management
- Admin: users CRUD, roles CRUD, permission attach/detach, role assignment
- Permission-gated navigation and actions via `GET /auth/me`
