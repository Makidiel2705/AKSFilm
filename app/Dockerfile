# syntax=docker/dockerfile:1

# Comments are provided throughout this file to help you get started.
# If you need more help, visit the Dockerfile reference guide at
# https://docs.docker.com/go/dockerfile-reference/

# Want to help us make this template better? Share your feedback here: https://forms.gle/ybq9Krt8jtBL3iCk7

ARG NODE_VERSION=22
ARG LINUX_VERSION=

FROM node:${NODE_VERSION}-alpine${LINUX_VERSION} AS base

# Use production node environment by default.
ENV NODE_ENV=production

# đưa source code vào 1 folder riêng (owner root)
WORKDIR /usr/src/app

COPY package*.json .

# Development stage (docker build --target development)
FROM base AS development
# Download dependencies as a separate step to take advantage of Docker's caching.
RUN --mount=type=cache,target=/root/.npm \
    npm ci

ENV NODE_ENV=development

COPY . .

EXPOSE 3000

CMD ["npm","run","dev"]

# Production stage (docker build --target production)
FROM base AS production
# Download dependencies as a separate step to take advantage of Docker's caching.
# Xóa npm/npx sau khi cài xong vì production chạy trực tiếp bằng `node`, giúp loại bỏ lỗ hổng trong global npm.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev && \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

ENV NODE_ENV=production

# upgrade OS packages (vá CVE Alpine như busybox) và install tini for PID 1 manager
RUN apk upgrade --no-cache && apk add --no-cache tini

# Copy the rest of the source files into the image.
COPY --chown=node:node . .

# Run the application as a non-root user.
USER node

# Expose the port that the application listens on.
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
CMD wget --spider http://localhost:3000/health || exit 1

# Run application by tini
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server.js"]