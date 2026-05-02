# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: Session-based (express-session + bcryptjs)
- **AI**: Google Gemini (per-user API keys)

## Application: AI Hairstyle Advisor (مستشار تسريحات الشعر)

Full Arabic RTL web app. Users register, enter their own Gemini API key, upload a photo, and receive AI-powered face analysis + hairstyle recommendations.

### Features
- User accounts with session auth (register/login/logout)
- Per-user Gemini API key stored in DB (validated before use)
- Face analysis via Gemini Vision AI (face shape, hair type, density, skin tone)
- Hairstyle recommendations from AI based on face analysis
- Analysis history with past results
- Hairstyle catalog with filtering by face shape and gender
- Usage statistics dashboard
- Fully Arabic UI (RTL)

### Pages
- `/` — Login/Register
- `/dashboard` — Summary stats, latest analysis, API key status
- `/analyze` — Upload photo → AI analysis → recommendations
- `/history` — Past face analyses
- `/hairstyles` — Browse hairstyle catalog
- `/settings` — Gemini API key setup + preferences

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## DB Tables

- `app_users` — user accounts
- `user_settings` — per-user settings including encrypted gemini_api_key
- `face_analyses` — stored face analysis results
- `hairstyle_recommendations` — AI recommendations linked to analyses
- `hairstyles` — hairstyle catalog (seeded with 12 styles)
- `api_usage_logs` — tracks every API call per user

## Environment Variables Required

- `SESSION_SECRET` — for express-session
- `DATABASE_URL` — PostgreSQL connection string (auto-provisioned)
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Supabase credentials (available if needed for storage)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
