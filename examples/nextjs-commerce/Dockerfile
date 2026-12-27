# Built from the repository root, as the checkout package and the SDK are read from their folders:
#   docker build -f examples/nextjs-commerce/Dockerfile -t nextjs-commerce .
FROM node:22-alpine AS build
WORKDIR /repo
COPY sdk/src sdk/src
COPY packages/checkout/src packages/checkout/src
COPY examples/nextjs-commerce/package.json examples/nextjs-commerce/package-lock.json examples/nextjs-commerce/
WORKDIR /repo/examples/nextjs-commerce
RUN npm ci --no-audit --no-fund
COPY examples/nextjs-commerce .
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /repo/examples/nextjs-commerce/.next/standalone ./
COPY --from=build --chown=node:node /repo/examples/nextjs-commerce/.next/static examples/nextjs-commerce/.next/static
USER node
EXPOSE 3000
CMD ["node", "examples/nextjs-commerce/server.js"]
