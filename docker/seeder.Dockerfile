FROM node:22-alpine

WORKDIR /app

RUN npm init -y && npm install mysql2 bcryptjs dotenv && npm install -D typescript@5.7.2 @types/node @types/bcryptjs

COPY scripts ./scripts
RUN npx tsc -p scripts/tsconfig.json

CMD ["node", "scripts/dist/seed.js"]
