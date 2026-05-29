# GridSight

A city energy consumption prediction dashboard that visualizes historical energy data and forecasts future consumption across residential, commercial, industrial, and transport sectors.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/energy-dashboard run dev` — run the frontend dashboard
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite, Recharts, TanStack Query, Wouter, shadcn/ui

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for all endpoints)
- `lib/db/src/schema/energy.ts` — Drizzle schema: `energy_records`, `anomalies` tables
- `artifacts/api-server/src/routes/energy.ts` — all energy API route handlers
- `artifacts/energy-dashboard/src/pages/` — frontend pages (dashboard, historical, predictions, trends, anomalies, new-record)
- `artifacts/energy-dashboard/src/components/layout.tsx` — sidebar layout

## Architecture decisions

- Predictions are computed on-the-fly from the last 30 days of historical data using a weighted model (weekday/season factors + noise). No ML dependency required.
- Anomalies are stored explicitly in their own table; not auto-detected at query time.
- Sectors: residential, commercial, industrial, transport — fixed enum throughout.
- `useMemo` used in dashboard to stabilize date-based query keys and prevent infinite refetch loops.

## Product

- Dashboard overview with live summary stats, sector breakdown chart, anomaly alerts
- Historical data browser with date/sector filters and granularity toggle (hourly/daily/monthly)
- 30-day energy consumption forecast with confidence bands per sector
- Trend analysis with moving averages and period comparison (week/month/quarter/year)
- Anomaly detection log with severity ratings and deviation percentages
- Manual data entry form for adding new consumption records

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Date-based params passed to React Query hooks must be stabilized with `useMemo` to prevent infinite refetch loops.
- After each OpenAPI spec change, re-run `pnpm --filter @workspace/api-spec run codegen` before using updated types.
- `BASE_URL` from Vite env is used as the Wouter router base — never use root-relative API paths directly.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
