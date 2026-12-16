# 운영용 웹 이미지: FE 빌드 결과 + Caddy. 실행 구성은 deploy/compose.yaml
# 빌드: docker build -t pokeletter-web frontend/
# Caddy 설정(deploy/Caddyfile)은 이미지에 넣지 않고 compose에서 붙인다

# ---- 빌드 ----
FROM node:24-slim AS build
WORKDIR /app

# package.json의 packageManager에 적힌 pnpm 버전을 쓴다
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
# 운영 빌드는 실제 API를 쓴다 (기본값은 목 API, src/config/app.ts)
ENV VITE_API_MOCK=false
# 이용 통계 (GTM 컨테이너 ID). 비우면 통계를 보내지 않는다
ARG VITE_GTM_ID=""
ENV VITE_GTM_ID=$VITE_GTM_ID
RUN pnpm build

# ---- 실행 ----
FROM caddy:2.10-alpine
COPY --from=build /app/dist /srv
