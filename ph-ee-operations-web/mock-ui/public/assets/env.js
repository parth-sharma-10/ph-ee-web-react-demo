// Stub env.js loaded in dev. In a Kubernetes deployment the container's
// entrypoint runs `envsubst < env.template.js > env.js`, replacing this file
// with real values. shared/lib/env.ts reads from window.env first, falls back
// to the VITE_* build-time vars when window.env is empty.
window.env = window.env || {};
