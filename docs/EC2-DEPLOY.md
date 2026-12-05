# Guía de Despliegue en EC2 (ReportaFix — `pro-1`)

Esta guía integra **ReportaFix** en tu EC2 reutilizando tu **Docker, Jenkins, MySQL, DuckDNS y Nginx Reverse Proxy (HTTPS)** existentes.

---

## 1. Verifica tu red Docker y contenedor MySQL en el EC2

Conéctate por SSH a tu EC2 y ejecuta:

```bash
docker network ls
docker ps --format "table {{.Names}}\t{{.Networks}}\t{{.Ports}}"
```

Anota dos valores:
1. El nombre exacto de la **red Docker** donde están tu Nginx Reverse Proxy y tu contenedor MySQL (ejemplo: `proxy_network` o `integradora_net`).
2. El nombre exacto del **contenedor MySQL** dentro de esa red (ejemplo: `mysql` o `db_mysql`).

*(Si tu MySQL y Nginx aún no comparten la misma red, conéctalos con `docker network connect <RED> <CONTENEDOR>`.)*

---

## 2. Configura las credenciales en Jenkins (No Funcional #5)

En **Jenkins → Manage Jenkins → Credentials → System → Global credentials**, crea **dos credenciales tipo `Secret file`** usando como plantilla [.env.example](../.env.example):

### A) Credencial para `test` — ID: `pro1-test-env`
```env
APP_ENV=test
VITE_BASE_PATH=/test/pro-1/
VITE_API_URL=/test/pro-1-api
API_PREFIX=/test/pro-1-api
DOCKER_NETWORK=<TU_RED_DOCKER>
DB_HOST=<TU_CONTENEDOR_MYSQL>
DB_PORT=3306
DB_USER=root
DB_PASSWORD=<TU_PASSWORD_MYSQL>
DB_NAME=pro1_incidencias_test
AUTO_INIT_DB=true
JWT_SECRET=<SECRETO_LARGO_TEST>
JWT_EXPIRES_IN=8h
CORS_ORIGIN=https://<TU_DOMINIO>.duckdns.org
```

### B) Credencial para `prod` — ID: `pro1-prod-env`
```env
APP_ENV=prod
VITE_BASE_PATH=/pro-1/
VITE_API_URL=/pro-1-api
API_PREFIX=/pro-1-api
DOCKER_NETWORK=<TU_RED_DOCKER>
DB_HOST=<TU_CONTENEDOR_MYSQL>
DB_PORT=3306
DB_USER=root
DB_PASSWORD=<TU_PASSWORD_MYSQL>
DB_NAME=pro1_incidencias
AUTO_INIT_DB=true
JWT_SECRET=<SECRETO_LARGO_PROD>
JWT_EXPIRES_IN=8h
CORS_ORIGIN=https://<TU_DOMINIO>.duckdns.org
```

---

## 3. Crea los Pipelines y Webhooks en Jenkins

Crea dos jobs tipo **Pipeline** en Jenkins (o un Multibranch Pipeline):
1. **`reportafix-test`**:
   - Trigger: **GitHub hook trigger for GITScm polling**
   - Definition: *Pipeline script from SCM* → Git → `https://github.com/adircracknew26/reportafix.git` → Branch: `*/test` → Script Path: `Jenkinsfile`
2. **`reportafix-prod`**:
   - Trigger: **GitHub hook trigger for GITScm polling**
   - Definition: *Pipeline script from SCM* → Git → `https://github.com/adircracknew26/reportafix.git` → Branch: `*/prod` → Script Path: `Jenkinsfile`

En tu repo de GitHub (**Settings → Webhooks → Add webhook**):
- **Payload URL**: `http://<IP_O_DOMINIO_EC2>:8080/github-webhook/`
- **Content type**: `application/json`
- **Events**: *Just the push event*

---

## 4. Agrega las rutas a tu Nginx Reverse Proxy existente (HTTPS)

Dentro del bloque `server { listen 443 ssl; ... }` de tu configuración actual de Nginx en el EC2, añade estos bloques `location`:

```nginx
    # ================= REPORTAFIX (PROD) =================
    location = /pro-1 {
        return 301 /pro-1/;
    }

    location /pro-1/ {
        proxy_pass http://pro1-prod-frontend:80/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /pro-1-api/ {
        proxy_pass http://pro1-prod-backend:4001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 10M;
    }

    # ================= REPORTAFIX (TEST) =================
    location = /test/pro-1 {
        return 301 /test/pro-1/;
    }

    location /test/pro-1/ {
        proxy_pass http://pro1-test-frontend:80/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /test/pro-1-api/ {
        proxy_pass http://pro1-test-backend:4001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 10M;
    }
```

Recarga Nginx sin downtime:
```bash
docker exec <TU_CONTENEDOR_NGINX> nginx -t && docker exec <TU_CONTENEDOR_NGINX> nginx -s reload
```

> **Tip**: Si levantas primero los contenedores de `test` y todavía no despliegas `prod` (o viceversa), usa `resolver 127.0.0.11 valid=30s;` y variables (`set $upstream ...`) en Nginx si tu Nginx falla al iniciar por un host que aún no existe.
