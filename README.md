# Payment Hub EE Operations UI — React + ShadCN rebuild

A working replacement for the Angular Operations App (`ph-ee-operations-web`),
wired end-to-end against a local Mifos Gazelle deployment on Colima. Real
Keycloak login, real PH-EE batches API, real Camunda Operate workflow data —
plus a mock-mode fallback for offline demos.(ph-ee-operations-web/mock-ui)

| | |
|---|---|
| **Stack** | React 19 · ShadCN/Radix · Tailwind 4 · Vite 8 · TypeScript strict |
| **State** | Zustand · TanStack Query · TanStack Table + Virtual |
| **Auth** | Keycloak (realm `paymenthub`, client `opsapp`) · Axios interceptors |
| **Tests** | Vitest + Testing Library + jsdom — 4 files / 20 cases |

## What the rebuild changes

The Angular app's authentication guard only checks `isAuthenticated()`. Any
logged-in user can navigate to `/users/create` by typing the URL —
[`authentication.guard.ts:33`](ph-ee-operations-web/src/app/core/authentication/guard/authentication.guard.ts#L33).
Business logic for GovStack vs DFSP is scattered across `*ngIf` branches.

This rebuild fixes that with:

- **`ProtectedRoute`** ([ProtectedRoute.tsx](ph-ee-operations-web/mock-ui/src/features/auth/ProtectedRoute.tsx)) — gates URLs by role *before* the page loads.
- **`RoleGate`** ([RoleGate.tsx](ph-ee-operations-web/mock-ui/src/features/auth/RoleGate.tsx)) — gates individual UI elements.
- **`ModuleRegistry`** ([modules.tsx](ph-ee-operations-web/mock-ui/src/app/modules.tsx)) — every page declared once; routes and sidebar derive from one list.
- **`roles.ts`** ([roles.ts](ph-ee-operations-web/mock-ui/src/features/auth/roles.ts)) — single source of truth for role groups (`ADMIN_ROLES`, `GOV_ROLES`, `DFSP_ROLES`), supporting both Keycloak realm names *and* the legacy `Admin Maker` / `ROLE_ADMIN` style names.

Two operability surfaces the Angular app didn't have: **Workflow Monitor**
(Camunda Operate v1 API) and **Service Health** (`/actuator/health` polling).

## Architecture in one paragraph

Browser → Vite dev server on **`:5174`** → one of three dev-server proxies
(`/_proxy/ops`, `/_proxy/bulk`, `/_proxy/operate`) → `kubectl port-forward`
sockets → in-cluster Spring Boot services on a Colima k3s VM. Login is the
one exception that bypasses the proxy and hits a local Keycloak Docker
container on `:8088`. Every backend call is **same-origin** to the browser so
no CORS preflight is ever sent — this sidesteps two distinct bugs (`SameSite=Lax`
cookie drop on Operate, and a 500-on-OPTIONS on ops-app + bulk-processor).

## Quick start

```bash
cd ph-ee-operations-web/mock-ui
npm install
npm run dev
```

Open <http://127.0.0.1:5174>.

Out of the box, runs in **mock mode** — seeded fixtures, no backend required.
To run against a real Gazelle cluster see [DEMO.md](DEMO.md).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on port 5174 with HMR + 3 backend proxies |
| `npm run build` | `tsc -b` (strict) + Vite production build → `dist/` |
| `npm run preview` | Serve the built bundle locally |
| `npm test` | Vitest run (one-shot) |
| `npm run test:watch` | Vitest interactive |
| `npm run lint` | ESLint over `src/**` |

## Project layout (Feature-Sliced Design)

```
src/
  app/
    modules.tsx         # ModuleRegistry — routes + sidebar + RBAC in one place
  shared/
    ui/                 # DataTable, DynamicForm, shadcn primitives
    lib/
      auth/             # Zustand store, in-memory access token
      http.ts           # 6 axios clients + tenant interceptor + 401 retry
      csv.ts            # Papa Parse + Zod CSV validation
      env.ts            # window.env (runtime) → import.meta.env (build) resolver
      queryClient.ts    # TanStack Query config
  entities/             # Cross-feature TypeScript types
  features/
    auth/               # LoginPage, ProtectedRoute, RoleGate, roles.ts, keycloak.api
    payment-hub/        # Batches → Sub-batches → Transfers
    workflow/           # NEW — Camunda Operate v1 API
    health/             # NEW — service registry + actuator polling
    vouchers/           # Voucher list + CSV upload
    account-mapper/     # Beneficiary directory + CSV import
    users/              # Keycloak admin CRUD
    tasks/              # JBPM Approval Queue
    configuration/      # G2P Payment Config CRUD
    system/             # Audit trails
  pages/                # Lazy-loaded page composition
vite.config.ts          # Three dev-server proxies for ops / bulk / operate
```

## Live mode vs mock mode

The same code paths support both. The switch lives in
[mockMode.ts](ph-ee-operations-web/mock-ui/src/shared/lib/mockMode.ts):

```ts
export function isMockMode(): boolean {
  return !env.oauth.enabled || !env.auth.enabled
}
```

- **Mock mode** (default in `.env.example`): every API client short-circuits to
  fixtures in [`shared/lib/fixtures.ts`](ph-ee-operations-web/mock-ui/src/shared/lib/fixtures.ts). Login uses
  a persona picker. Useful for offline demos.
- **Live mode** (set `VITE_AUTH_ENABLED=true` and `VITE_OAUTH_ENABLED=true` in
  `.env.local`): login hits a real Keycloak realm; every API call hits the
  configured backend via the Vite proxies. Step-by-step setup in [DEMO.md](DEMO.md).

## Testing

```bash
npm test
```

Current suite covers what the proposal calls the "single most important
integration test" — the security boundary:

| File | What it tests |
|---|---|
| `src/features/auth/ProtectedRoute.test.tsx` | Route-level RBAC: unauthenticated → /login; missing role → /app/dashboard |
| `src/features/auth/RoleGate.test.tsx` | Element-level RBAC: anyOf / allOf semantics, fallback rendering |
| `src/shared/lib/auth/store.test.ts` | Zustand store: token hydrate, isAuthenticated, signOut |
| `src/shared/lib/csv.test.ts` | Papa Parse + Zod pipeline: valid/invalid row reporting |

## Deployment

The build is a drop-in replacement for the Angular `ph-ee-operations-web` pod —
same `window.env` runtime injection pattern, same `PH_*` env vars. In a deployed
environment, three nginx `location` blocks replace the Vite proxies (the React
code paths stay identical). See [GAZELLE-INTEGRATION.md](ph-ee-operations-web/mock-ui/GAZELLE-INTEGRATION.md)

## Further reading
- **[GAZELLE-INTEGRATION.md](ph-ee-operations-web/mock-ui/GAZELLE-INTEGRATION.md)** — k8s deployment via Helm `hostPath`
