FROM node:24-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
WORKDIR /app
COPY package.json ./
# Install the pnpm version pinned in package.json so the final images do not
# download anything from the network on every container start.
RUN npm install -g "$(node -p 'require("./package.json").packageManager')"

FROM base AS deps
COPY . .
RUN pnpm install --frozen-lockfile

FROM deps AS build
RUN pnpm --filter @repo/queries build
RUN pnpm --filter @repo/ui build:styles
RUN pnpm --filter web build

FROM base AS backend
ENV NODE_ENV=production
COPY --from=build /app /app
EXPOSE 4000
CMD ["pnpm", "--filter", "backend", "start:docker"]

FROM base AS web
ENV NODE_ENV=production
COPY --from=build /app /app
EXPOSE 3001
CMD ["pnpm", "--filter", "web", "start"]

# ---------------------------------------------------------------------------
# All-in-one appliance for Unraid / single-container installs.
#
# Postgres (with pgvector) + the backend + the Next.js web app in one image.
# Postgres is internal (127.0.0.1); only 3001 (web) and 4000 (API) are
# published. Ollama and Whisper stay external and are configured by URL.
# ---------------------------------------------------------------------------
FROM pgvector/pgvector:pg18 AS all-in-one
ENV NODE_ENV=production \
    ROLODEX_CONFIG_DIR=/config \
    FILES_ROOT=/files \
    PORT=3001
# Reuse the Node runtime and pnpm from the build base (same Debian release).
COPY --from=base /usr/local/ /usr/local/
COPY --from=build /app /app
COPY docker/all-in-one/entrypoint.sh /usr/local/bin/rolodex-entrypoint
RUN chmod +x /usr/local/bin/rolodex-entrypoint \
    && mkdir -p /config /files \
    && chown postgres:postgres /config
WORKDIR /app
EXPOSE 3001 4000
VOLUME ["/config", "/files"]
HEALTHCHECK --interval=15s --timeout=5s --start-period=180s --retries=20 \
    CMD node -e "fetch('http://127.0.0.1:4000/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
ENTRYPOINT ["/usr/local/bin/rolodex-entrypoint"]
