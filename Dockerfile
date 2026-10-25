# OmniCore console. Build the production bundle, then serve it.
# The live preview in development is unchanged; this image is for a host.
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/omnicore

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN mkdir -p .grok \
  && if [ ! -f .grok/app-env.json ]; then printf '%s\n' '{"VITE_AUTH_ENABLED":"false"}' > .grok/app-env.json; fi \
  && npm run build

ENV OMNICORE_HOST=0.0.0.0 \
    OMNICORE_PORT=8080 \
    NODE_ENV=production

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.OMNICORE_PORT||8080)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "scripts/ops/serve.mjs"]
