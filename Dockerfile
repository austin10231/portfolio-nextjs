# Assignment 3: the portfolio web app runs in Docker next to PostgreSQL (see docker-compose.yml).
FROM node:24-alpine

# Prisma's query engine needs the OpenSSL library on Alpine.
RUN apk add --no-cache openssl

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY . .

# Placeholder for `next build`; the real value comes from docker-compose.yml at runtime.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public"
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

EXPOSE 3000

# Apply Prisma migrations, add seed data, then start the Next.js server.
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && npx next start -p 3000"]
