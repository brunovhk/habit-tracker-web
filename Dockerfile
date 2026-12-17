# syntax=docker/dockerfile:1

# ---------- Build ----------
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Vite writes these into the bundle, so they are build arguments, not runtime variables.
ARG VITE_API_BASE_URL
ARG VITE_DEMO_EMAIL
ARG VITE_DEMO_PASSWORD
RUN VITE_API_BASE_URL="$VITE_API_BASE_URL" \
  VITE_DEMO_EMAIL="$VITE_DEMO_EMAIL" \
  VITE_DEMO_PASSWORD="$VITE_DEMO_PASSWORD" \
  npm run build

# ---------- Runtime ----------
FROM nginx:1.29-alpine AS runtime
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
