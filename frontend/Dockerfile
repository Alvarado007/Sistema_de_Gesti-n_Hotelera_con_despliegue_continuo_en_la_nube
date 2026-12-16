# syntax=docker/dockerfile:1

FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY angular.json tsconfig*.json .postcssrc.json ./
COPY public ./public
COPY src ./src

ARG API_URL=http://localhost:3000
ARG APP_VERSION=0.1.0
ARG GIT_COMMIT=local

RUN sed -i "s|https://hotel-bahia-api.run.app|${API_URL}|g" src/environments/environment.prod.ts \
 && sed -i "s|__APP_VERSION__|${APP_VERSION}|g" src/environments/environment.prod.ts \
 && sed -i "s|__GIT_COMMIT__|${GIT_COMMIT}|g" src/environments/environment.prod.ts

RUN npx ng build --configuration=production

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/frontend/browser /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
