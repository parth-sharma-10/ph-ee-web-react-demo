import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Three dev-server proxies so the React app never makes a cross-origin XHR.
// This sidesteps two distinct problems:
//
//   1. Camunda Operate (/_proxy/operate) uses a SameSite=Lax session cookie
//      (OPERATE-SESSION) which the browser would drop on a cross-origin call.
//   2. ph-ee-operations-app and ph-ee-bulk-processor don't emit CORS headers
//      on OPTIONS preflight (return 500). The browser blocks the actual GET
//      with a "Network Error" — even though direct curl works. Same-origin
//      requests don't trigger preflight.
//
// In a Helm/hostPath deployment, the equivalent is three nginx location blocks
// pointing at the same in-cluster service DNS.
const OPERATE_TARGET = process.env.VITE_OPERATE_PROXY_TARGET || 'http://127.0.0.1:9092'
const OPS_TARGET     = process.env.VITE_OPS_PROXY_TARGET     || 'http://127.0.0.1:9090'
const BULK_TARGET    = process.env.VITE_BULK_PROXY_TARGET    || 'https://127.0.0.1:9091'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      '/_proxy/operate': {
        target: OPERATE_TARGET,
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/_proxy\/operate/, ''),
        secure: false,
      },
      '/_proxy/ops': {
        target: OPS_TARGET,
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/_proxy\/ops/, ''),
        secure: false,
      },
      '/_proxy/bulk': {
        target: BULK_TARGET,
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/_proxy\/bulk/, ''),
        secure: false,           // bulk-processor uses a self-signed cert
      },
    },
  },
})
