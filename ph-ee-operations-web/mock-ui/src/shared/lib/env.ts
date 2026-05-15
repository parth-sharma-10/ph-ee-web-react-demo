// ────────────────────────────────────────────────────────────────────────────
// Env resolution strategy
//
// Two deployment modes:
//   1. Local dev (`npm run dev`):
//        public/env.js sets `window.env = {}` (stub).
//        Values come from VITE_* in .env.local at build/import-time.
//
//   2. Kubernetes / Mifos Gazelle (nginx hostPath, mirrors Angular pattern):
//        Container entrypoint runs `envsubst < env.template.js > env.js`,
//        which populates window.env from pod env vars (PH_*).
//        index.html loads /env.js BEFORE the React bundle.
//
// Resolution order, per key: window.env value → VITE_* fallback → default.
// A value is considered "missing" if it's empty, undefined, or still contains
// an unsubstituted "${...}" placeholder (envsubst silently leaves these).
// ────────────────────────────────────────────────────────────────────────────

function read(windowKey: string, viteValue: string | undefined): string | undefined {
  const w =
    typeof window !== "undefined" && window.env ? window.env[windowKey] : undefined
  // Unsubstituted "${PH_FOO}" placeholders count as missing.
  if (w && w.length > 0 && !w.startsWith("${")) return w
  return viteValue
}

function bool(value: string | undefined, fallback = false): boolean {
  if (value == null || value === "") return fallback
  return value === "true" || value === "1"
}

function list(value: string | undefined, fallback: string[] = []): string[] {
  if (!value) return fallback
  return value.split(",").map((s) => s.trim()).filter(Boolean)
}

export const env = {
  backend: {
    operations:               read("serverApiUrlOps",      import.meta.env.VITE_OPS_BACKEND_URL),
    signatureApiUrl:          read("signatureApiUrl",      import.meta.env.VITE_OPS_BATCH_SIGNATURE_URL),
    bulkConnectorOps:         read("bulkConnectorOps",     import.meta.env.VITE_OPS_BULK_CONNECTOR_URL),
    vouchers:                 read("serverApiUrlVou",      import.meta.env.VITE_VOU_BACKEND_URL),
    voucherCallbackUrl:       read("callbackUrlVou",       import.meta.env.VITE_VOU_CALLBACK_URL) ?? "",
    account:                  read("serverApiUrlAct",      import.meta.env.VITE_ACT_BACKEND_URL),
    g2pPaymentConfig:         read("g2pPaymentConfigApi",  import.meta.env.VITE_G2P_PAYMENT_CONFIG_URL),
    operate:                  read("operateUrl",           import.meta.env.VITE_OPERATE_URL),
    operateUsername:          read("operateUsername",      import.meta.env.VITE_OPERATE_USERNAME),
    operatePassword:          read("operatePassword",      import.meta.env.VITE_OPERATE_PASSWORD),
    gazelleDomain:            read("gazelleDomain",        import.meta.env.VITE_GAZELLE_DOMAIN) ?? "mifos.gazelle.test",
    registeringInstitutionId: read("registeringInstitutionId", import.meta.env.VITE_REGISTERING_INSTITUTION_ID) ?? "default",
  },
  oauth: {
    enabled:        bool(read("oauthEnabled",        import.meta.env.VITE_OAUTH_ENABLED), false),
    type:           read("oauthType",                import.meta.env.VITE_OAUTH_TYPE) ?? "keycloak",
    serverUrl:      read("oauthServerUrl",           import.meta.env.VITE_OAUTH_SERVER_URL),
    realm:          read("oauthRealm",               import.meta.env.VITE_OAUTH_REALM),
    clientId:       read("oauthClientId",            import.meta.env.VITE_OAUTH_CLIENT_ID),
    clientSecret:   read("oauthClientSecret",        import.meta.env.VITE_OAUTH_CLIENT_SECRET),
    clientUUID:     read("oauthClientUUID",          import.meta.env.VITE_OAUTH_CLIENT_UUID),
    basicAuth:      bool(read("oauthBasicAuth",      import.meta.env.VITE_OAUTH_BASIC_AUTH), true),
    basicAuthToken: read("oauthBasicAuthToken",      import.meta.env.VITE_OAUTH_BASIC_AUTH_TOKEN) ?? "Y2xpZW50Og==",
    // Forward the Keycloak access token to backend services as Authorization: Bearer.
    // Set false when the backend (PH-EE in default Gazelle config) doesn't trust
    // the local Keycloak realm — RBAC then stays frontend-enforced from JWT claims.
    forwardBearer:  bool(read("oauthForwardBearer",   import.meta.env.VITE_OAUTH_FORWARD_BEARER), true),
  },
  auth: {
    enabled: bool(read("authEnabled", import.meta.env.VITE_AUTH_ENABLED), false),
  },
  grafana: {
    url: read("grafanaUrl", import.meta.env.VITE_GRAFANA_URL) ?? "",
  },
  tenant: {
    default:   read("platformTenantId",  import.meta.env.VITE_PLATFORM_TENANT_ID) ?? "greenbank",
    available: list(read("platformTenantIds", import.meta.env.VITE_PLATFORM_TENANT_IDS), ["greenbank"]),
  },
  i18n: {
    defaultLanguage:    read("defaultLanguage",    import.meta.env.VITE_DEFAULT_LANGUAGE) ?? "en",
    supportedLanguages: list(read("supportedLanguages", import.meta.env.VITE_SUPPORTED_LANGUAGES), ["en"]),
  },
  jbpm: {
    apiUrl:      read("jbpmApiUrl",       import.meta.env.VITE_JBPM_API_URL) ?? "",
    containerId: read("jbpmContainerId",  import.meta.env.VITE_JBPM_CONTAINER_ID) ?? "paymenthub-ee_1.0.0-SNAPSHOT",
    processId:   read("jbpmProcessId",    import.meta.env.VITE_JBPM_PROCESS_ID) ?? "paymenthub-ee.userOnboarding",
    // The Angular app picks a credential based on role; for the prototype we use a single token.
    // Operators can map the Angular triple (Maker/Checker/Both) into a single VITE_JBPM_BASIC_AUTH
    // or supply PH_JBPM_CREDENTIALS_BOTH directly via Helm.
    basicAuth:   read("jbpmCredentialsBoth", import.meta.env.VITE_JBPM_BASIC_AUTH) ?? "",
  },
}

export function buildKeycloakUrl(suffix: string): string {
  return `${env.oauth.serverUrl}/realms/${env.oauth.realm}/protocol/openid-connect${suffix}`
}

export function buildKeycloakAdminUrl(suffix: string): string {
  return `${env.oauth.serverUrl}/admin/realms/${env.oauth.realm}${suffix}`
}
