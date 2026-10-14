# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Copy root & client package files
COPY package*.json ./
COPY client/package*.json ./client/
COPY client/tsconfig*.json ./client/
COPY client/vite.config.ts ./client/
COPY client/tailwind.config.js ./client/
COPY client/postcss.config.js ./client/
COPY client/index.html ./client/

# Install dependencies
WORKDIR /app/client
RUN npm ci

# Copy client source files
COPY client/src ./src
COPY client/public ./public

# Build production bundle
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine

# Copy built assets
COPY --from=builder /app/client/dist /usr/share/nginx/html

# Copy custom Nginx configuration
COPY client/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
