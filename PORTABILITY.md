# WorkForce HQ — Portability

## Current dependencies
- **Framework:** React 19, TanStack Start/Router/Query, Tailwind CSS v4, shadcn/Radix UI, Zod.
- **Server runtime:** Nitro (bundled by the build config), server functions in `src/features/workforce/*.functions.ts`.
- **Data & sign-in:** Supabase (Postgres + Auth) via `@supabase/supabase-js`; schema in `drizzle/migrations/0000–0006`.

## Remaining Lovable-specific components

| Component | Files | Replacement |
|---|---|---|
| `@lovable.dev/vite-tanstack-config` (build) | `vite.config.ts`, `package.json` | Standard Vite plugins (below) |
| `@lovable.dev/cloud-auth-js` (Google/Lovable sign-in broker) | `src/integrations/lovable/index.ts`, `src/routes/auth.tsx` | `supabase.auth.signInWithOAuth` or corporate OIDC |
| Preview auth storage | `src/integrations/supabase/previewAuthStorage.ts`, `client.ts` | Default Supabase browser storage |
| Error reporting hook | `src/lib/lovable-error-reporting.ts`, `src/routes/__root.tsx` | Sentry or similar |
| Injected env vars | `.env`, hosting runtime, `drizzle.config.ts` | `.env.example` + host secrets |
| Hosted backend (Lovable Cloud) | — | Self-hosted Supabase or managed Postgres + OIDC |

## Replacing the build configuration (sketch)

```ts
// vite.config.ts (standalone)
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig({
  server: { port: 8080 },
  plugins: [
    tsConfigPaths(),
    tailwindcss(),
    tanstackStart({ server: { entry: "server" } }),
    nitro({ preset: "node-server" }),
    viteReact(),
  ],
});
```
Then `npm remove @lovable.dev/vite-tanstack-config` and add `@tailwindcss/vite`. Do this on a branch
and verify build, tests and every page before merging.

## Deploying on standard Node.js
```sh
npm ci && npm run build
NODE_ENV=production PORT=3000 node .output/server/index.mjs
```
Provide `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and the `VITE_*`
values (the `VITE_*` ones at **build** time). Put a reverse proxy (NGINX, Envoy, a cloud load
balancer) in front for TLS.

## Future Docker requirements
- Base image `node:22-alpine`, multi-stage (build → runtime with only `.output/`).
- `VITE_*` passed as build args; server secrets injected at runtime, never baked into the image.
- Health check against `/`.
- Separate migration job running `drizzle/migrations` against the target Postgres before rollout.
- Database: Postgres 15+ with `pg_trgm`; the migrations rely on Supabase's `auth` schema and the
  `authenticated`/`service_role` roles, so either self-host Supabase or port those policies.
