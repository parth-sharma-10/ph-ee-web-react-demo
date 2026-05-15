#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# apply-react-ui.sh
#
# Swaps the Angular operations-web frontend for this React build inside a
# running Mifos Gazelle deployment. Run AFTER `sudo ./run.sh -u $USER -m
# deploy -a all -e mac` has completed and the paymenthub namespace is up.
#
# What it does:
#   1. Verifies PHEE is deployed (paymenthub namespace + operations-web pod)
#   2. Verifies dist/assets/env.template.js exists (build-for-k8s.sh ran)
#   3. Backs up ~/mifos-gazelle/config/ph_values.yaml
#   4. Patches operations_web with deployment.extraVolumes / extraVolumeMounts
#      pointing at this repo's dist/
#   5. helm upgrade phee → rolls a new operations-web pod with the React dist
#   6. Waits for rollout, verifies env.js is substituted, verifies SPA routing
#
# Idempotent: re-running just re-applies the helm upgrade.
# ─────────────────────────────────────────────────────────────────────────────
set -e

# ── Config ──────────────────────────────────────────────────────────────────
GAZELLE_DIR="${GAZELLE_DIR:-$HOME/mifos-gazelle}"
PHEE_NAMESPACE="${PHEE_NAMESPACE:-paymenthub}"
PHEE_RELEASE="${PHEE_RELEASE:-phee}"
DIST_DIR="$(cd "$(dirname "$0")" && pwd)/dist"
PH_VALUES="$GAZELLE_DIR/config/ph_values.yaml"
CHART_DIR="$GAZELLE_DIR/repos/ph_template/helm/ph-ee-engine"
INGRESS_URL="https://ops.mifos.gazelle.test"

ok()   { printf "✅ %s\n" "$*"; }
info() { printf "ℹ️  %s\n" "$*"; }
warn() { printf "⚠️  %s\n" "$*" >&2; }
err()  { printf "❌ %s\n" "$*" >&2; exit 1; }

# ── 1. Preflight ────────────────────────────────────────────────────────────
info "Preflight checks..."

[[ -d "$DIST_DIR/assets" ]]                  || err "$DIST_DIR/assets not found. Run ./build-for-k8s.sh first."
[[ -f "$DIST_DIR/assets/env.template.js" ]]  || err "dist/assets/env.template.js missing. Re-run ./build-for-k8s.sh."
[[ -f "$DIST_DIR/index.html" ]]              || err "dist/index.html missing. Re-run ./build-for-k8s.sh."
[[ -d "$GAZELLE_DIR" ]]                      || err "Gazelle clone not found at $GAZELLE_DIR. Clone openMF/mifos-gazelle first."
[[ -f "$PH_VALUES" ]]                        || err "$PH_VALUES missing — Gazelle hasn't been deployed yet."
[[ -d "$CHART_DIR" ]]                        || err "$CHART_DIR missing — run \`sudo ./run.sh -m deploy -a phee -e mac -u \$USER\` first."

command -v kubectl >/dev/null || err "kubectl not installed."
command -v helm    >/dev/null || err "helm not installed."

kubectl --context colima get ns "$PHEE_NAMESPACE" >/dev/null 2>&1 \
  || err "Namespace '$PHEE_NAMESPACE' not found. Has Gazelle deployed?"

kubectl --context colima -n "$PHEE_NAMESPACE" get deploy ph-ee-operations-web >/dev/null 2>&1 \
  || err "Deployment 'ph-ee-operations-web' not found in '$PHEE_NAMESPACE'."

ok "Preflight passed"

# ── 2. Back up ph_values.yaml ───────────────────────────────────────────────
BACKUP="${PH_VALUES}.bak-$(date +%Y%m%d-%H%M%S)"
cp "$PH_VALUES" "$BACKUP"
info "Backed up $PH_VALUES → $BACKUP"

# ── 3. Patch ph_values.yaml ─────────────────────────────────────────────────
# Inserts/refreshes a `deployment:` block under operations_web that mounts the
# React dist via hostPath. Uses Python (always available on macOS) instead of
# yq so this script has no extra deps.
info "Patching $PH_VALUES → operations_web.deployment.extraVolumes (dist=$DIST_DIR)"

python3 <<PYEOF
import re, sys

PH_VALUES   = "$PH_VALUES"
DIST_DIR    = "$DIST_DIR"

with open(PH_VALUES) as f:
    text = f.read()

block = """    deployment:
      extraVolumeMounts:
        - name: ops-web-dist
          mountPath: /usr/share/nginx/html
      extraVolumes:
        - name: ops-web-dist
          hostPath:
            path: %s
            type: Directory
""" % DIST_DIR

# Remove any previously-injected deployment: block we may have added
text = re.sub(
    r"\n    # BEGIN react-hostpath\n(?:.*\n)*?    # END react-hostpath\n",
    "\n", text)

# Wrap our block in markers and insert AFTER the operations_web backend: block
wrapped = "    # BEGIN react-hostpath\n" + block + "    # END react-hostpath\n"

# Find the operations_web section
m = re.search(r"^  operations_web:\n((?:[ \t].*\n|\n)+?)(?=^  [a-zA-Z_]|^[a-zA-Z_])",
              text, re.MULTILINE)
if not m:
    sys.exit("operations_web section not found in ph_values.yaml")

body = m.group(1)
# Append our block at the end of operations_web body
new_body = body.rstrip("\n") + "\n" + wrapped
text = text[:m.start(1)] + new_body + text[m.end(1):]

with open(PH_VALUES, "w") as f:
    f.write(text)
print("    patched.")
PYEOF

ok "ph_values.yaml patched"

# ── 4. helm upgrade ─────────────────────────────────────────────────────────
info "helm upgrade $PHEE_RELEASE -n $PHEE_NAMESPACE..."

helm --kube-context colima upgrade "$PHEE_RELEASE" "$CHART_DIR" \
  --namespace "$PHEE_NAMESPACE" \
  -f "$PH_VALUES" \
  --reuse-values=false \
  --wait \
  --timeout 5m 2>&1 | tail -20 || warn "helm upgrade reported non-zero — continuing to verify rollout"

# ── 5. Wait for the operations-web pod to roll over ─────────────────────────
info "Waiting for operations-web rollout..."

kubectl --context colima -n "$PHEE_NAMESPACE" rollout status deploy/ph-ee-operations-web --timeout=3m
ok "ph-ee-operations-web rolled out"

POD=$(kubectl --context colima -n "$PHEE_NAMESPACE" get pod -l app=ph-ee-operations-web -o name | head -1)
[[ -n "$POD" ]] || err "Could not find operations-web pod."
info "Pod: $POD"

# ── 6. Verify env.js was substituted ────────────────────────────────────────
info "Verifying envsubst populated /usr/share/nginx/html/assets/env.js..."
sleep 2
ENVJS=$(kubectl --context colima -n "$PHEE_NAMESPACE" exec "$POD" -- \
  sh -c "cat /usr/share/nginx/html/assets/env.js 2>/dev/null | head -5" || true)

if echo "$ENVJS" | grep -q "\\$"; then
  warn "env.js still contains \$placeholders — envsubst did NOT run. Check pod CMD."
elif echo "$ENVJS" | grep -q "serverApiUrlOps"; then
  ok "env.js substituted (PH_OPS_BACKEND_SERVER_URL injected)"
else
  warn "env.js content unexpected:"
  echo "$ENVJS"
fi

# ── 7. Hit the ingress and confirm React index.html is served ──────────────
info "Probing $INGRESS_URL..."
RESP=$(curl -sk --max-time 5 "$INGRESS_URL" || true)
if echo "$RESP" | grep -q 'id="root"'; then
  ok "React SPA served at $INGRESS_URL  (found <div id=\"root\">)"
elif echo "$RESP" | grep -q 'ph-ee-operations-web\|<title>'; then
  warn "Ingress responded but content may be the Angular build (check browser)."
else
  warn "Ingress probe didn't return SPA HTML — try a hard refresh in browser."
fi

# ── 8. Show a deep-link curl for SPA routing test ──────────────────────────
info "SPA-route fallback probe (deep link /app/batches)..."
RESP=$(curl -sk --max-time 5 "$INGRESS_URL/app/batches" || true)
if echo "$RESP" | grep -q 'id="root"'; then
  ok "Deep link returns index.html (SPA routing works)"
else
  warn "Deep link did not fall through to index.html — verify nginx try_files."
fi

echo
echo "──────────────────────────────────────────────────────────────────────"
echo "🎉 React Operations UI deployed into Gazelle."
echo
echo "  Open:   $INGRESS_URL"
echo "  Login:  any role preset shown on the login screen (demo mode)"
echo "          OR set PH_AUTH_ENABLED=true + PH_OAUTH_ENABLED=true in"
echo "          $PH_VALUES (under operations_web.auth) and re-run this script"
echo "          to point at real Keycloak."
echo
echo "  Rollback (back to Angular):"
echo "    cp \"$BACKUP\" \"$PH_VALUES\""
echo "    helm upgrade $PHEE_RELEASE $CHART_DIR -n $PHEE_NAMESPACE -f \"$PH_VALUES\""
echo "──────────────────────────────────────────────────────────────────────"
