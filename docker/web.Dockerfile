FROM node:22-alpine AS builder

WORKDIR /app

COPY apps/web/package.json ./apps/web/
RUN cd apps/web && npm install

COPY apps/web ./apps/web
RUN cd apps/web && npm run build

FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
