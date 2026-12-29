# Builds the application, then serves the static files with nginx as a normal user.

# The result is the same for every processor, so the build always runs on the native one.
FROM --platform=$BUILDPLATFORM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build && node docker/nginx-headers.ts > dist-headers.conf

FROM nginx/nginx-unprivileged:1.30-alpine
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
# Without the start scripts of the base image, which would change the configuration.
ENTRYPOINT []
CMD ["nginx", "-g", "daemon off;"]
