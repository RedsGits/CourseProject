FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY prisma.config.ts ./
COPY src/prisma ./src/prisma
COPY migrations ./migrations

RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

ENV NODE_ENV=production

RUN mkdir -p /app/uploads

EXPOSE 5000

CMD ["npm", "start"]
