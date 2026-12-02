import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes.js';
import catalogsRoutes from './routes/catalogs.routes.js';
import incidentsRoutes from './routes/incidents.routes.js';

dotenv.config();

const app = express();
const API_PREFIX = process.env.API_PREFIX || '/pro-1-api';

// Confía en el primer proxy inverso (Nginx en EC2)
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.includes('*') ? true : allowedOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Demasiados intentos, intenta de nuevo en unos minutos' },
});

const apiRouter = express.Router();

apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'pro-1-api',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
apiRouter.use('/auth', authLimiter, authRoutes);
apiRouter.use('/catalogs', catalogsRoutes);
apiRouter.use('/incidents', incidentsRoutes);

// Montamos las rutas en /pro-1-api (coincide con el Reverse Proxy)
app.use(API_PREFIX, apiRouter);

// Manejador de 404
app.use((_req, res) => {
  res.status(404).json({ message: 'Recurso no encontrado' });
});

// Manejador global de errores
app.use((err, _req, res, _next) => {
  if (err?.message?.includes('Solo se permiten imágenes')) {
    return res.status(400).json({ message: err.message });
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'La imagen excede el tamaño máximo de 5 MB' });
  }
  console.error('[API Error]', err);
  return res.status(500).json({ message: 'Error interno del servidor' });
});

export default app;
