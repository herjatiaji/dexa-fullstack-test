FROM node:22-alpine

ARG SERVICE
ENV SERVICE=${SERVICE}

WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/auth-service/package.json ./apps/auth-service/
COPY apps/employee-service/package.json ./apps/employee-service/
COPY apps/attendance-service/package.json ./apps/attendance-service/
COPY apps/api-gateway/package.json ./apps/api-gateway/

RUN npm install --workspace=@dexa/shared --workspace=@dexa/${SERVICE}

COPY packages/shared ./packages/shared
COPY apps/${SERVICE} ./apps/${SERVICE}

RUN npm run build --workspace=@dexa/shared && npm run build --workspace=@dexa/${SERVICE}

CMD ["sh", "-c", "node apps/${SERVICE}/dist/main.js"]
