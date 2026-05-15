# Mifos Gazelle Integration — React Operations UI

This document is the React prototype's analogue of the parent repo's
[INTEGRATION-GUIDE.md](../INTEGRATION-GUIDE.md). It explains how to deploy this
React/Vite rebuild into a running Mifos Gazelle cluster as a drop-in replacement
for the Angular `ph-ee-operations-web` pod.

The integration deliberately mirrors the Angular pattern so the same Helm
values, the same hostPath flow, and the same `PH_*` pod env vars work for both
builds. You can flip between Angular and React by changing one hostPath line.

---

## Architecture at a glance

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Mifos Gazelle k3s cluster (Colima on macOS, native k3s on Linux)       │
│                                                                         │
│   NGINX ingress  ──→  https://ops.mifos.gazelle.localhost                │
│                              │                                          │
│                              ▼                                          │
│                       ph-ee-operations-web pod                          │
│                       ┌────────────────────────────────────┐            │
│                       │  nginx (port 80)                    │            │
│                       │                                     │            │
│                       │  /usr/share/nginx/html ←─── hostPath│            │
│                       │     ├─ index.html                   │            │
│                       │     ├─ env.template.js  ┐           │            │
│                       │     ├─ env.js           │ envsubst  │            │
│                       │     │   (rewritten on   │ at        │            │
│                       │     │    container start)│ startup  │            │
│                       │     └─ assets/...       ┘           │            │
│                       └────────────────────────────────────┘            │
│                              ▲                                          │
│                              │ hostPath                                 │
│                              │                                          │
│        ~/webapp-demo/ph-ee-operations-web/mock-ui/dist                  │
│                              ▲                                          │
│                              │ produced by                              │
│                              │                                          │
│                      ./build-for-k8s.sh                                 │
└─────────────────────────────────────────────────────────────────────────┘
```

Two important points:

1. **Same `PH_*` env vars** — the React `env.template.js` (in
   [public/env.template.js](public/env.template.js)) declares the same
   `window.env` keys as the Angular [env.template.js](../src/assets/env.template.js),
   so the existing pod env vars from `operations_web.backend.*` in
   `config/ph_values.yaml` work unchanged.
2. **Same nginx serving model** — the React build also ends up at
   `/usr/share/nginx/html`, so the Helm `extraVolumeMounts` / `extraVolumes`
   pattern in the existing chart is reused verbatim.

---

## How runtime env injection works (and why)

Vite would normally inline `VITE_*` env vars at build time, which means a
single bundle would lock to one backend URL. That's fine for local dev but
breaks the Helm pattern, where the same image needs to point at different
backends per cluster.

To match the Angular app, the React build also reads its config from
`window.env` at **runtime**:

```
┌──────────────────┐    envsubst    ┌──────────────────┐    <script>
│ env.template.js  │ ───────────►   │ env.js           │ ─────────────►
│ window.env[k]    │  (container    │ window.env[k]    │   loaded
│   = "${PH_FOO}"  │   startup)     │   = "real value" │   before bundle
└──────────────────┘                └──────────────────┘
                                              │
                                              ▼
                                    [shared/lib/env.ts]
                                    reads window.env first,
                                    falls back to import.meta.env
                                    for local dev.
```

Concretely:
- **[public/env.template.js](public/env.template.js)** — placeholder template,
  copied as-is by Vite into `dist/`.
- **[public/env.js](public/env.js)** — empty stub used in `npm run dev` so
  the `<script src="/env.js">` tag in `index.html` doesn't 404.
- **[Dockerfile](Dockerfile)** — runs `envsubst < env.template.js > env.js`
  in the container CMD before starting nginx. Identical pattern to the
  [Angular Dockerfile](../Dockerfile).
- **[src/shared/lib/env.ts](src/shared/lib/env.ts)** — `read(windowKey,
  viteFallback)` returns the runtime value when present, otherwise the
  build-time value, otherwise a sensible default.

---

## Setup

### Prerequisites

- A running Mifos Gazelle deployment with the `paymenthub` namespace healthy.
  Verify:
  ```bash
  kubectl get pods -n paymenthub
  curl -k https://ops.mifos.gazelle.localhost
  ```
- Node 20+ and npm on the build host.
- `envsubst` (ships with `gettext`; `build-for-k8s.sh` auto-installs via
  Homebrew on macOS or apt-get on Linux if missing).

### 1. Build the React app

```bash
cd ph-ee-operations-web/mock-ui
./build-for-k8s.sh
```

The script:
- Exports the full `PH_*` set (with the same defaults as the Angular script).
- Runs `npm ci` if `node_modules/` is missing.
- Runs `npm run build` (`tsc -b && vite build`).
- Substitutes `dist/env.template.js` → `dist/env.js` so the dist is
  immediately testable with `npx serve dist`.

Override any default by exporting the var before running the script:

```bash
PH_OPS_BACKEND_SERVER_URL=https://ops-bk.my-cluster.example/api/v1 \
PH_OAUTH_SERVER_URL=https://ops-bk.my-cluster.example/auth \
  ./build-for-k8s.sh
```

### 2. Smoke-test locally (optional but recommended)

```bash
npx serve dist
# Open http://localhost:3000 — the React build will use the PH_* values
# you just substituted into dist/env.js.
```

### 3. Mount the dist via Helm

Edit `~/mifos-gazelle/config/ph_values.yaml` so `operations_web.deployment`
points at the React dist instead of the Angular one. The shape is identical
to the existing Angular pattern documented in
[INTEGRATION-GUIDE.md §2](../INTEGRATION-GUIDE.md):

```yaml
operations_web:
  enabled: true
  # Comment out the official image so the hostPath wins
  # image: docker.io/openmf/ph-ee-operations-web:gazelle-v1.1.0

  deployment:
    extraVolumeMounts:
      - name: ops-web-dist
        mountPath: /usr/share/nginx/html
    extraVolumes:
      - name: ops-web-dist
        hostPath:
          # IMPORTANT: absolute path to the React mock-ui/dist on your host
          path: /Users/parthsharma/webapp-demo/ph-ee-operations-web/mock-ui/dist
          type: Directory

  # These env vars become PH_* on the pod and feed window.env via envsubst.
  # No changes needed from the existing Angular values — same keys.
  backend:
    PH_OPS_BACKEND_SERVER_URL: "https://ops-bk.mifos.gazelle.localhost/api/v1"
    PH_OPS_BULK_CONNECTOR_URL: "https://bulk-processor.mifos.gazelle.localhost"
    PH_OPS_SIGNATURE_URL:      "https://ops.mifos.gazelle.localhost/api/v1/util/x-signature"
    PH_VOU_BACKEND_SERVER_URL: "https://ops-bk.mifos.gazelle.localhost/api/v1"
    PH_ACT_BACKEND_SERVER_URL: "https://ops-bk.mifos.gazelle.localhost/api/v1"
    PH_PLATFORM_TENANT_ID:     "greenbank"
    PH_PLATFORM_TENANT_IDS:    "greenbank,bluebank,redbank"
    PH_AUTH_ENABLED:           "true"
    PH_OAUTH_ENABLED:          "true"
    PH_OAUTH_SERVER_URL:       "https://ops-bk.mifos.gazelle.localhost/auth"
    PH_OAUTH_REALM:            "paymenthub"
    PH_OAUTH_CLIENT_ID:        "opsapp"
    PH_OAUTH_CLIENT_UUID:      "<from Keycloak admin console>"
    # JBPM (Approval Queue) — only set if kie-server is deployed
    PH_JBPM_API_URL:           ""
    PH_JBPM_CREDENTIALS_BOTH:  ""
```

> **Note for the Angular Dockerfile CMD line 52** — it expects
> `env.template.js` under `/usr/share/nginx/html/assets/`. The React build
> places it at `/usr/share/nginx/html/env.template.js` (no `assets/` prefix,
> matching Vite's `public/` flatten). The React [Dockerfile](Dockerfile) CMD
> already accounts for this, so if you're using **the React Docker image**
> instead of hostPath, no change is needed. If you're using hostPath against
> the Angular nginx image (which has the Angular CMD baked in), point its CMD
> at the React path:
>
> ```yaml
> # In Helm values, override the container command
> operations_web:
>   command:
>     - "/bin/sh"
>     - "-c"
>     - "envsubst < /usr/share/nginx/html/env.template.js > /usr/share/nginx/html/env.js && exec nginx -g 'daemon off;'"
> ```

### 4. Apply

```bash
cd ~/mifos-gazelle
helm upgrade ph-ee-engine ./repos/ph_template/helm/ph-ee-engine \
  --namespace paymenthub \
  -f config/ph_values.yaml

kubectl rollout status deployment/ph-ee-operations-web -n paymenthub
```

### 5. Open the UI

[https://ops.mifos.gazelle.localhost](https://ops.mifos.gazelle.localhost)

Login credentials (per parent INTEGRATION-GUIDE.md):

| Field | Value |
|---|---|
| Username | `mifos` |
| Password | `password` |
| Tenant | `greenbank` (or any from the dropdown) |

The amber **DEMO** badge in the topbar should be **absent** if the deploy is
talking to real backends. The Demo-role picker on Login should be absent too
(it only renders when OAuth is disabled).

---

## Alternative: deploy via the React Docker image

If you prefer building an image instead of hostPath:

```bash
cd ph-ee-operations-web/mock-ui

# Build (linux/amd64 explicit so it lands in k3s correctly from Apple Silicon)
docker buildx build --platform linux/amd64 \
  -t openmf/ph-ee-operations-web-react:gazelle-prototype-1.0.0 \
  --load .

# Push to your registry, or import directly into k3s on the same host:
docker save openmf/ph-ee-operations-web-react:gazelle-prototype-1.0.0 \
  | sudo k3s ctr images import -
```

Then in `ph_values.yaml`:

```yaml
operations_web:
  enabled: true
  image: openmf/ph-ee-operations-web-react:gazelle-prototype-1.0.0
  imagePullPolicy: IfNotPresent
  # No deployment.extraVolumes needed — the image bundles dist itself.
  backend:
    # Same PH_* set as above
```

---

## Reverting to the Angular build

Either flip the hostPath back to the Angular `dist/`:

```yaml
operations_web:
  deployment:
    extraVolumes:
      - name: ops-web-dist
        hostPath:
          path: /Users/parthsharma/webapp-demo/ph-ee-operations-web/dist  # Angular dist
          type: Directory
```

…or remove the `deployment:` block entirely to fall back to the official
Angular image:

```yaml
operations_web:
  enabled: true
  image: docker.io/openmf/ph-ee-operations-web:gazelle-v1.1.0
```

Then `helm upgrade` again. The React and Angular builds use the same Helm
values for `backend.*` so no other changes are needed.

---

## Troubleshooting

### `window.env` is empty in the browser

Open DevTools → Console → `window.env`. If it's `{}`:

```bash
# Confirm envsubst ran in the container
kubectl exec -n paymenthub deploy/ph-ee-operations-web -- \
  cat /usr/share/nginx/html/env.js | head -10

# Should show real URLs. If you see literal "${PH_OPS_BACKEND_SERVER_URL}",
# the entrypoint didn't run — check pod logs and the container CMD.
```

If hostPath is being used with the Angular nginx image, that image's CMD
substitutes `/usr/share/nginx/html/assets/env.template.js`, not the React
location. Override `command:` per the §3 note above.

### `index.html` cached with stale env.js reference

`nginx.conf` in this repo sets `Cache-Control: no-store` on both `index.html`
and `env.js`. If you're behind an additional CDN or ingress that adds caching,
strip those rules or set the same headers there too.

### The Demo badge keeps showing in live mode

That means `isMockMode()` returned true, which means **either** `authEnabled`
**or** `oauthEnabled` resolved to false. Verify in the browser:

```js
window.env.authEnabled   // should be "true"
window.env.oauthEnabled  // should be "true"
```

The values are strings, not booleans — `bool()` in env.ts treats `"true"` and
`"1"` as true and everything else (including empty string) as false.

### CORS errors on Keycloak

In Gazelle's default Keycloak realm, `opsapp` client → Settings → Web Origins
must include `https://ops.mifos.gazelle.localhost`. If you're hitting a
different ingress hostname for the React build, add that origin too.

---

## Files modified or added in this integration

```
mock-ui/
  ├─ Dockerfile                ← new — Vite → nginx + envsubst CMD
  ├─ nginx.conf                ← new — SPA fallback + no-cache for env.js
  ├─ build-for-k8s.sh          ← new — mirrors Angular build-for-k8s.sh
  ├─ public/env.template.js    ← new — runtime env placeholders
  ├─ public/env.js             ← new — dev stub
  ├─ index.html                ← edited — <script src="/env.js"> before bundle
  ├─ src/shared/lib/env.ts     ← edited — window.env first, VITE_* fallback
  ├─ src/vite-env.d.ts         ← edited — declares Window.env
  ├─ .env.local                ← edited — aligned defaults
  ├─ .env.example              ← edited — same
  └─ GAZELLE-INTEGRATION.md    ← new (this file)
```

No changes required in `mifos-gazelle/`. The existing Helm chart already
supports the hostPath pattern (`operations_web.deployment.extraVolumes` /
`extraVolumeMounts`) per the parent INTEGRATION-GUIDE.md §2.
