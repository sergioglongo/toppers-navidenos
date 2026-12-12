FROM node:22-alpine

WORKDIR /app

# Instalamos dependencias primero para aprovechar cache de Docker
COPY package.json package-lock.json* ./
RUN npm ci

# Copiamos el resto del proyecto (incluyendo public/motifs/)
COPY . .

# Compilamos el frontend con Vite en /app/dist
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "server/index.js"]
