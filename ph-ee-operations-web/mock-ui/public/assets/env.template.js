// ────────────────────────────────────────────────────────────────────────────
// Runtime env template for the React Operations UI.
//
// At container startup, envsubst replaces every ${PH_*} placeholder with the
// corresponding env var set on the pod (typically by the Helm values for
// operations_web.backend in mifos-gazelle). The result is written to
// /usr/share/nginx/html/env.js, which index.html loads BEFORE the React
// bundle — so shared/lib/env.ts can read window.env at boot.
//
// Variable names mirror the Angular app's env.template.js so this file is a
// drop-in replacement when mounted via the same hostPath / image. Keep them
// in sync when adding new settings.
// ────────────────────────────────────────────────────────────────────────────
(function (window) {
  window["env"] = window["env"] || {};

  // Backend API roots
  window["env"]["serverApiUrlOps"]      = "${PH_OPS_BACKEND_SERVER_URL}";
  window["env"]["bulkConnectorOps"]     = "${PH_OPS_BULK_CONNECTOR_URL}";
  window["env"]["signatureApiUrl"]      = "${PH_OPS_SIGNATURE_URL}";
  window["env"]["serverApiUrlVou"]      = "${PH_VOU_BACKEND_SERVER_URL}";
  window["env"]["callbackUrlVou"]       = "${PH_VOU_CALLBACK_URL}";
  window["env"]["serverApiUrlAct"]      = "${PH_ACT_BACKEND_SERVER_URL}";
  window["env"]["g2pPaymentConfigApi"]  = "${PH_G2P_PAYMENT_CONFIG_API}";

  // Tenant / institution
  window["env"]["registeringInstitutionId"] = "${PH_REGISTERING_INSTITUTION_ID}";
  window["env"]["platformTenantId"]         = "${PH_PLATFORM_TENANT_ID}";
  window["env"]["platformTenantIds"]        = "${PH_PLATFORM_TENANT_IDS}";

  // Auth
  window["env"]["authEnabled"]          = "${PH_AUTH_ENABLED}";
  window["env"]["oauthEnabled"]         = "${PH_OAUTH_ENABLED}";
  window["env"]["oauthType"]            = "${PH_OAUTH_TYPE}";
  window["env"]["oauthServerUrl"]       = "${PH_OAUTH_SERVER_URL}";
  window["env"]["oauthRealm"]           = "${PH_OAUTH_REALM}";
  window["env"]["oauthClientId"]        = "${PH_OAUTH_CLIENT_ID}";
  window["env"]["oauthClientSecret"]    = "${PH_OAUTH_CLIENT_SECRET}";
  window["env"]["oauthClientUUID"]      = "${PH_OAUTH_CLIENT_UUID}";
  window["env"]["oauthBasicAuth"]       = "${PH_OAUTH_BASIC_AUTH}";
  window["env"]["oauthBasicAuthToken"]  = "${PH_OAUTH_BASIC_AUTH_TOKEN}";

  // JBPM (Approval Queue)
  window["env"]["jbpmApiUrl"]                  = "${PH_JBPM_API_URL}";
  window["env"]["jbpmContainerId"]             = "${PH_JBPM_CONTAINER_ID}";
  window["env"]["jbpmProcessId"]               = "${PH_JBPM_PROCESS_ID}";
  window["env"]["jbpmCredentialsAdminMaker"]   = "${PH_JBPM_CREDENTIALS_ADMIN_MAKER}";
  window["env"]["jbpmCredentialsAdminChecker"] = "${PH_JBPM_CREDENTIALS_ADMIN_CHECKER}";
  window["env"]["jbpmCredentialsBoth"]         = "${PH_JBPM_CREDENTIALS_BOTH}";

  // Reporting
  window["env"]["grafanaUrl"]           = "${PH_GRAFANA_DASHBOARD_URL}";

  // i18n
  window["env"]["defaultLanguage"]      = "${PH_DEFAULT_LANGUAGE}";
  window["env"]["supportedLanguages"]   = "${PH_SUPPORTED_LANGUAGES}";
})(this);
