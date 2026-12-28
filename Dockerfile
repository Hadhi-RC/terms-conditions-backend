FROM node:24-alpine AS build
WORKDIR /app
ENV CI=true
RUN npm install --global pnpm@12

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY apps ./apps
COPY libs ./libs
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
RUN pnpm run build && pnpm prune --prod

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./

USER node
EXPOSE 3000
CMD ["node", "dist/apps/terms-api/src/main.js"]