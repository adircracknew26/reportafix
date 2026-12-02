FROM node:22-alpine

WORKDIR /app

# Instala únicamente dependencias de producción
COPY package*.json ./
RUN npm ci --omit=dev

# Copia el código fuente y prepara la carpeta de evidencias
COPY src ./src
RUN mkdir -p /app/uploads

ENV NODE_ENV=production
ENV PORT=4001

# Solo se expone internamente en la red Docker (sin publicar al host)
EXPOSE 4001

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4001) + (process.env.API_PREFIX || '/pro-1-api') + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
