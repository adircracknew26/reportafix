# ReportaFix

Plataforma híbrida (escolar y comunitaria) para la gestión de reportes e incidencias, construida como monorepo con **Backend en Node.js/Express + MySQL** y **Frontend PWA en React + Vite**.

## Estructura del monorepo

```text
reportafix/
├── backend/    # API REST (/pro-1-api) con JWT, RBAC, Zod y MySQL
└── frontend/   # Aplicación Web Progresiva (/pro-1) con soporte offline
```

## Roles del sistema

- **SuperAdmin**: administración completa de catálogos (Zonas, Categorías, Prioridades) y gestión de usuarios/roles.
- **Técnico**: toma y atención de incidencias, actualización de estados y carga de evidencia de resolución.
- **Reportante**: creación de reportes con fotografía y seguimiento en tiempo real.

## Ejecución local

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### 2. Frontend (PWA)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

La aplicación estará disponible en `http://localhost:5173/pro-1/`.

## Flujo de ramas

- `main`: subida inicial base.
- `dev`: desarrollo activo de funcionalidades.
- `test`: rama de pruebas integrada vía Pull Request desde `dev`.
