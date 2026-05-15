###############
### STAGE 1: Build app
###############
ARG BUILDER_IMAGE=node:20-alpine
ARG NGINX_IMAGE=nginx:1.27-alpine

FROM $BUILDER_IMAGE AS builder

ENV NODE_OPTIONS="--max-old-space-size=4096"

WORKDIR /usr/src/app

# Install deps first for layer caching
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

# Then the source
COPY . .

RUN npm run build
# `npm run build` runs `tsc -b && vite build`, output → /usr/src/app/dist

###############
### STAGE 2: Serve via nginx + runtime env injection
###############
FROM $NGINX_IMAGE

# envsubst lives in gettext on alpine
RUN apk add --no-cache gettext

# SPA-friendly nginx config (serves index.html for unknown routes)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Drop the built React bundle (includes env.template.js + stub env.js)
COPY --from=builder /usr/src/app/dist /usr/share/nginx/html

EXPOSE 80

# At container start, substitute PH_* env vars into env.js so window.env is
# populated BEFORE the React bundle loads. Mirrors the Angular operations-web
# pattern (Dockerfile line 52 of the Angular app) — keeps Helm values
# operations_web.backend.* compatible between the two builds.
CMD ["/bin/sh", "-c", "envsubst < /usr/share/nginx/html/assets/env.template.js > /usr/share/nginx/html/assets/env.js && exec nginx -g 'daemon off;'"]
