/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_OPS_BACKEND_URL: string
  readonly VITE_OPS_BATCH_SIGNATURE_URL: string
  readonly VITE_OPS_BULK_CONNECTOR_URL: string
  readonly VITE_VOU_BACKEND_URL: string
  readonly VITE_VOU_CALLBACK_URL: string
  readonly VITE_ACT_BACKEND_URL: string
  readonly VITE_G2P_PAYMENT_CONFIG_URL: string

  readonly VITE_PLATFORM_TENANT_ID: string
  readonly VITE_PLATFORM_TENANT_IDS: string
  readonly VITE_REGISTERING_INSTITUTION_ID: string

  readonly VITE_AUTH_ENABLED: string
  readonly VITE_OAUTH_ENABLED: string
  readonly VITE_OAUTH_TYPE: string
  readonly VITE_OAUTH_SERVER_URL: string
  readonly VITE_OAUTH_REALM: string
  readonly VITE_OAUTH_CLIENT_ID: string
  readonly VITE_OAUTH_CLIENT_SECRET: string
  readonly VITE_OAUTH_CLIENT_UUID: string
  readonly VITE_OAUTH_BASIC_AUTH: string
  readonly VITE_OAUTH_BASIC_AUTH_TOKEN: string

  readonly VITE_GRAFANA_URL: string

  readonly VITE_DEFAULT_LANGUAGE: string
  readonly VITE_SUPPORTED_LANGUAGES: string

  // JBPM (Approval Queue) — optional, only needed when integrating with kie-server
  readonly VITE_JBPM_API_URL: string
  readonly VITE_JBPM_CONTAINER_ID: string
  readonly VITE_JBPM_PROCESS_ID: string
  readonly VITE_JBPM_BASIC_AUTH: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Runtime env injection (mirrors the Angular app's window.env / env.template.js
// pattern). Populated at container startup by `envsubst < env.template.js`.
interface Window {
  env?: Record<string, string>
}
