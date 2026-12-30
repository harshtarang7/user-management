FROM node:22-alpine AS dependencies

WORKDIR /app

COPY package*.json ./

RUN npm ci

# stage 2 build 
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./

COPY --from=dependencies /app/node_modules ./node_modules

COPY . .

RUN npm run build

# stage 3 production

FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./

RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

EXPOSE 3000

CMD ["npm", "start"]
