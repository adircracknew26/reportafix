import dotenv from 'dotenv';
import app from './app.js';
import { testConnection } from './config/db.js';
import { initializeDatabase } from './database/init.js';

dotenv.config();

const PORT = Number(process.env.PORT || 4001);
const API_PREFIX = process.env.API_PREFIX || '/pro-1-api';

async function bootstrap() {
  try {
    if (process.env.AUTO_INIT_DB !== 'false') {
      await initializeDatabase();
    }
    await testConnection();
    console.log('[DB] Conexión a MySQL verificada.');
  } catch (err) {
    console.warn(
      `[DB] Advertencia: no se pudo conectar a MySQL al arrancar (${err.message}). Verifica tu .env y que MySQL esté activo.`
    );
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[API] Servidor escuchando en http://localhost:${PORT}${API_PREFIX}`);
  });
}

bootstrap();
