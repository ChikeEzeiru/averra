# Averra

pnpm + Turborepo monorepo.

| Path | What | Runs on |
| --- | --- | --- |
| `apps/web` | Next.js (App Router, Tailwind) | Cloudflare Workers via OpenNext |
| `apps/mobile` | Expo (Expo Router) | iOS / Android / web |
| `apps/api` | Hono API | Cloudflare Workers, R2 binding `BUCKET` |
| `packages/db` | Drizzle schema + Neon client | shared |

Web and mobile call the API through a typed Hono client (`src/lib/api.ts` in each app), so API changes surface as type errors.

## First-time setup

```bash
pnpm install
```

1. **Neon**: create a project at neon.tech and copy its connection string.
   - `cp packages/db/.env.example packages/db/.env` (for migrations)
   - `cp apps/api/.dev.vars.example apps/api/.dev.vars` (for the local Worker)
2. **Database schema**: `pnpm db:generate && pnpm db:migrate`
3. **Cloudflare**: `pnpm --filter @averra/api exec wrangler login`, then create the buckets:
   ```bash
   pnpm --filter @averra/api exec wrangler r2 bucket create averra-uploads
   pnpm --filter @averra/api exec wrangler r2 bucket create averra-uploads-dev
   ```
4. **App env**: `cp apps/web/.env.example apps/web/.env.local` and `cp apps/mobile/.env.example apps/mobile/.env`

## Daily commands

| Command | Does |
| --- | --- |
| `pnpm dev` | web :3000, API :8787, Expo :8081 together |
| `pnpm typecheck` | typecheck every package |
| `pnpm db:generate` / `db:migrate` / `db:studio` | Drizzle migrations and browser |
| `pnpm --filter @averra/web preview` | run the web build inside the Workers runtime |

Locally, R2 is simulated by `wrangler dev`; no bucket is needed until you deploy.

## Deploy

```bash
pnpm --filter @averra/api exec wrangler secret put DATABASE_URL
pnpm --filter @averra/api deploy
pnpm --filter @averra/web deploy
```

Then set `NEXT_PUBLIC_API_URL` in `apps/web/wrangler.jsonc` and `CORS_ORIGINS` in `apps/api/wrangler.jsonc` to the real URLs.

## UI (web)

`apps/web` uses [Untitled UI React](https://www.untitledui.com/react) (components are copied into `src/components`) and `@untitledui/icons`.

```bash
cd apps/web && npx untitledui@latest add <component> -y
```

The CLI's final `npm install` step fails in this pnpm workspace; the files are still copied. Install any new packages it lists with `pnpm --filter @averra/web add <pkg>`.

In server components, pass icons to Untitled UI components as elements (`iconLeading={<Plus data-icon />}`), not as components (`iconLeading={Plus}`).

## Notes

- After editing a `wrangler.jsonc`, run `pnpm --filter <app> cf-typegen` to refresh binding types.
- Next.js `cacheComponents` is off: OpenNext doesn't fully support it on Cloudflare yet.
- On a physical phone, set `EXPO_PUBLIC_API_URL` to your computer's LAN IP, not `localhost`.
