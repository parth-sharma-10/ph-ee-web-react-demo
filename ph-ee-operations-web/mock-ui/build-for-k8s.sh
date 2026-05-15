#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Build the React Operations UI (mock-ui) for Mifos Gazelle hostPath mount.
#
# Mirrors the parent Angular build-for-k8s.sh so this prototype is a drop-in
# replacement: same PH_* env vars, same dist/ output, same hostPath pattern
# in the Helm chart.
#
# Two output locations:
#   1. dist/assets/env.template.js — copied from public/, used at container
#      startup via envsubst to populate window.env. Values are placeholders
#      here; the pod's env vars (set by Helm operations_web.backend.*) fill
#      them in. Path matches the Angular operations-web image so this dist
#      is a drop-in replacement (no Helm command override needed).
#   2. dist/assets/env.js — a substituted copy produced HERE (locally) so
#      the build can be smoke-tested with `npx serve dist` before deploying.
# ─────────────────────────────────────────────────────────────────────────────
set -e

cd "$(dirname "$0")"

echo "=================================================="
echo "Building Payment Hub EE Operations UI (React/Vite)"
echo "Version: gazelle-prototype-1.0.0"
echo "=================================================="
echo ""

# ── PH_* env vars — match the Angular build-for-k8s.sh shape ────────────────
echo "🔧 Loading environment variables..."

export PH_OPS_BACKEND_SERVER_URL="${PH_OPS_BACKEND_SERVER_URL:-https://ops-bk.mifos.gazelle.test/api/v1}"
export PH_OPS_SIGNATURE_URL="${PH_OPS_SIGNATURE_URL:-https://ops.mifos.gazelle.test/api/v1/util/x-signature}"
export PH_OPS_BULK_CONNECTOR_URL="${PH_OPS_BULK_CONNECTOR_URL:-https://bulk-processor.mifos.gazelle.test}"
export PH_VOU_BACKEND_SERVER_URL="${PH_VOU_BACKEND_SERVER_URL:-https://ops-bk.mifos.gazelle.test/api/v1}"
export PH_VOU_CALLBACK_URL="${PH_VOU_CALLBACK_URL:-}"
export PH_ACT_BACKEND_SERVER_URL="${PH_ACT_BACKEND_SERVER_URL:-https://ops-bk.mifos.gazelle.test/api/v1}"
export PH_G2P_PAYMENT_CONFIG_API="${PH_G2P_PAYMENT_CONFIG_API:-}"

export PH_PLATFORM_TENANT_ID="${PH_PLATFORM_TENANT_ID:-greenbank}"
export PH_PLATFORM_TENANT_IDS="${PH_PLATFORM_TENANT_IDS:-greenbank,bluebank,redbank}"
export PH_REGISTERING_INSTITUTION_ID="${PH_REGISTERING_INSTITUTION_ID:-123}"

export PH_AUTH_ENABLED="${PH_AUTH_ENABLED:-false}"
export PH_OAUTH_ENABLED="${PH_OAUTH_ENABLED:-false}"
export PH_OAUTH_TYPE="${PH_OAUTH_TYPE:-keycloak}"
export PH_OAUTH_SERVER_URL="${PH_OAUTH_SERVER_URL:-https://ops-bk.mifos.gazelle.test/auth}"
export PH_OAUTH_REALM="${PH_OAUTH_REALM:-paymenthub}"
export PH_OAUTH_CLIENT_ID="${PH_OAUTH_CLIENT_ID:-opsapp}"
export PH_OAUTH_CLIENT_SECRET="${PH_OAUTH_CLIENT_SECRET:-}"
export PH_OAUTH_CLIENT_UUID="${PH_OAUTH_CLIENT_UUID:-}"
export PH_OAUTH_BASIC_AUTH="${PH_OAUTH_BASIC_AUTH:-true}"
export PH_OAUTH_BASIC_AUTH_TOKEN="${PH_OAUTH_BASIC_AUTH_TOKEN:-Y2xpZW50Og==}"

export PH_JBPM_API_URL="${PH_JBPM_API_URL:-}"
export PH_JBPM_CONTAINER_ID="${PH_JBPM_CONTAINER_ID:-paymenthub-ee_1.0.0-SNAPSHOT}"
export PH_JBPM_PROCESS_ID="${PH_JBPM_PROCESS_ID:-paymenthub-ee.userOnboarding}"
export PH_JBPM_CREDENTIALS_ADMIN_MAKER="${PH_JBPM_CREDENTIALS_ADMIN_MAKER:-}"
export PH_JBPM_CREDENTIALS_ADMIN_CHECKER="${PH_JBPM_CREDENTIALS_ADMIN_CHECKER:-}"
export PH_JBPM_CREDENTIALS_BOTH="${PH_JBPM_CREDENTIALS_BOTH:-}"

export PH_GRAFANA_DASHBOARD_URL="${PH_GRAFANA_DASHBOARD_URL:-}"

export PH_DEFAULT_LANGUAGE="${PH_DEFAULT_LANGUAGE:-en}"
export PH_SUPPORTED_LANGUAGES="${PH_SUPPORTED_LANGUAGES:-en,fr,es}"

echo "✅ Environment configured"
echo "   PH_OPS_BACKEND_SERVER_URL = $PH_OPS_BACKEND_SERVER_URL"
echo "   PH_OAUTH_SERVER_URL       = $PH_OAUTH_SERVER_URL"
echo "   PH_PLATFORM_TENANT_IDS    = $PH_PLATFORM_TENANT_IDS"
echo ""

# ── Install deps if needed ──────────────────────────────────────────────────
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm ci --no-audit --no-fund
  echo "✅ Dependencies installed"
  echo ""
fi

# ── Build the React app ─────────────────────────────────────────────────────
echo "🔨 Building production bundle (tsc --strict + Vite)..."
npm run build
echo ""

# ── Substitute env.template.js → env.js locally so the dist is testable ────
if ! command -v envsubst >/dev/null 2>&1; then
  echo "⚠️  envsubst not found. Installing via Homebrew (macOS) or apt-get..."
  if [[ "$OSTYPE" == "darwin"* ]]; then
    brew install gettext && brew link --force gettext
  else
    sudo apt-get install -y gettext-base || sudo yum install -y gettext
  fi
fi

echo "🔧 Substituting dist/assets/env.template.js → env.js (for local smoke testing)..."
envsubst < dist/assets/env.template.js > dist/assets/env.js
echo "✅ env.js populated with PH_* values"
echo ""

echo "📁 Built files: $(pwd)/dist"
echo ""
echo "Next steps:"
echo "  1. (Optional) Smoke-test locally: npx serve dist  → http://localhost:3000"
echo "  2. Update Helm values for hostPath mount:"
echo ""
echo "     operations_web:"
echo "       deployment:"
echo "         extraVolumeMounts:"
echo "           - name: ops-web-dist"
echo "             mountPath: /usr/share/nginx/html"
echo "         extraVolumes:"
echo "           - name: ops-web-dist"
echo "             hostPath:"
echo "               path: $(pwd)/dist"
echo "               type: Directory"
echo ""
echo "  3. Apply: helm upgrade ph-ee-engine ./repos/ph_template/helm/ph-ee-engine \\"
echo "             --namespace paymenthub -f config/ph_values.yaml"
echo "  4. kubectl rollout status deployment/ph-ee-operations-web -n paymenthub"
echo "  5. Open https://ops.mifos.gazelle.test"
echo ""
