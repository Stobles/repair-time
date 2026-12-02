# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG DIRECTUS_URL
ARG DIRECTUS_PUBLIC_URL
ARG BUILD_ID

RUN --mount=type=secret,id=directus_token,env=DIRECTUS_TOKEN,required=true \
    npm run build \
    && test -s dist/client/robots.txt \
    && test -s dist/client/sitemap-index.xml \
    && test -s dist/client/sitemap-0.xml


FROM node:22-bookworm-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

COPY package.json package-lock.json ./

RUN npm ci --omit=dev \
    && npm cache clean --force

COPY --from=build --chown=node:node /app/dist ./dist

USER node

EXPOSE 3000

CMD ["node", "./dist/server/entry.mjs"]
