# Etapa 1: Build de React + Vite PWA
FROM node:22-alpine AS builder

WORKDIR /app

ARG VITE_BASE_PATH=/pro-1/
ARG VITE_API_URL=/pro-1-api

ENV VITE_BASE_PATH=${VITE_BASE_PATH}
ENV VITE_API_URL=${VITE_API_URL}

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Etapa 2: Servidor ligero Nginx (HTTP interno, HTTPS lo maneja el Reverse Proxy del EC2)
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

# Solo se expone internamente en la red Docker (sin publicar al host)
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
