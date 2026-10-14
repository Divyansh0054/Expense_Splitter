# syntax=docker/dockerfile:1

# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Copy root workspace package.json and server package.json
COPY package*.json ./
COPY server/package*.json ./server/
COPY server/tsconfig.json ./server/
COPY server/prisma ./server/prisma/

# Install dependencies for server
WORKDIR /app/server
RUN npm ci

# Generate Prisma Client
RUN npx prisma generate

# Copy server source code
COPY server/src ./src

# Build TypeScript to JavaScript
RUN npm run build

# Stage 2: Production Runner
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

# Copy package files and install production-only dependencies
COPY server/package*.json ./
COPY server/prisma ./prisma/

RUN npm ci --only=production
RUN npx prisma generate

# Copy built code from builder
COPY --from=builder /app/server/dist ./dist

EXPOSE 5000

CMD ["node", "dist/index.js"]
