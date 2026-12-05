# =========================
# Etapa 1: Build (React + Vite PWA)
# =========================
FROM node:22-alpine AS build

WORKDIR /app

ARG VITE_BASE_PATH=/pro-1/
ARG VITE_API_URL=/pro-1-api

ENV VITE_BASE_PATH=${VITE_BASE_PATH}
ENV VITE_API_URL=${VITE_API_URL}

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# =========================
# Etapa 2: Runtime (Nginx HTTP interno)
# =========================
FROM nginx:alpine

# Eliminar archivos por defecto
RUN rm -rf /usr/share/nginx/html/*

# Copiar configuración SPA/PWA y build compilado
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
