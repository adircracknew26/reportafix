import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function initializeDatabase() {
  const dbName = process.env.DB_NAME || 'pro1_incidencias';

  // Conexión inicial sin base de datos para crearla si no existe
  const adminConn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  });

  try {
    await adminConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await adminConn.query(`USE \`${dbName}\`;`);

    const schemaSql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    await adminConn.query(schemaSql);

    // 1. Roles base
    const roles = [
      ['SUPERADMIN', 'Administrador general con gestión completa de catálogos, usuarios e incidencias'],
      ['TECNICO', 'Personal técnico o cuadrilla encargada de atender y resolver incidencias'],
      ['REPORTANTE', 'Estudiante, docente o vecino que levanta reportes y consulta seguimiento'],
    ];

    for (const [name, description] of roles) {
      await adminConn.query(
        'INSERT IGNORE INTO roles (name, description) VALUES (?, ?)',
        [name, description]
      );
    }

    const [roleRows] = await adminConn.query('SELECT id, name FROM roles');
    const roleMap = Object.fromEntries(roleRows.map((r) => [r.name, r.id]));

    // 2. Usuarios semilla (solo si no existen)
    const defaultPasswordHash = await bcrypt.hash('Admin123*', 10);
    const seedUsers = [
      ['Administrador General', 'admin@incidencias.local', defaultPasswordHash, '555-0100', roleMap.SUPERADMIN],
      ['Carlos Méndez (Técnico)', 'tecnico@incidencias.local', defaultPasswordHash, '555-0101', roleMap.TECNICO],
      ['Ana López (Reportante)', 'usuario@incidencias.local', defaultPasswordHash, '555-0102', roleMap.REPORTANTE],
    ];

    for (const u of seedUsers) {
      await adminConn.query(
        `INSERT IGNORE INTO users (full_name, email, password_hash, phone, role_id)
         VALUES (?, ?, ?, ?, ?)`,
        u
      );
    }

    // 3. Catálogos híbridos iniciales (Escolar + Comunitario)
    const zones = [
      ['Edificio A - Aulas', 'ESCOLAR', 'Planta baja y 1er nivel'],
      ['Laboratorio de Cómputo 1', 'ESCOLAR', 'Edificio B, 2do piso'],
      ['Parque Central / Área Verde', 'COMUNITARIO', 'Sector Norte, entrada principal'],
      ['Avenida Principal y Luminarias', 'COMUNITARIO', 'Tramo Norte - Sur'],
      ['Estacionamiento General', 'MIXTO', 'Acceso peatonal y vehicular'],
    ];

    for (const z of zones) {
      await adminConn.query(
        'INSERT IGNORE INTO zones (name, scope_type, location_detail) VALUES (?, ?, ?)',
        z
      );
    }

    const categories = [
      ['Alumbrado y Electricidad', 'Fallas de energía, luminarias fundidas o contactos dañados', 'MIXTO'],
      ['Agua y Plomería', 'Fugas de agua, sanitarios o drenaje obstruido', 'MIXTO'],
      ['Equipo de Cómputo y Red', 'Proyectores, computadoras, Wi-Fi o cableado escolar', 'ESCOLAR'],
      ['Mobiliario e Infraestructura', 'Bancos, puertas, ventanas, baches o banquetas', 'MIXTO'],
      ['Limpieza y Residuos', 'Acumulación de basura, poda o saneamiento de áreas comunes', 'COMUNITARIO'],
    ];

    for (const c of categories) {
      await adminConn.query(
        'INSERT IGNORE INTO categories (name, description, scope_type) VALUES (?, ?, ?)',
        c
      );
    }

    const priorities = [
      ['Baja', 1, 72, '#10b981'],
      ['Media', 2, 48, '#f59e0b'],
      ['Alta', 3, 24, '#f97316'],
      ['Crítica', 4, 6, '#ef4444'],
    ];

    for (const p of priorities) {
      await adminConn.query(
        'INSERT IGNORE INTO priorities (name, level_order, sla_hours, color_hex) VALUES (?, ?, ?, ?)',
        p
      );
    }

    console.log(`[DB] Base de datos "${dbName}" verificada e inicializada correctamente.`);
  } finally {
    await adminConn.end();
  }
}

// Permite ejecutar el script directamente: npm run db:init
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  initializeDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[DB] Error inicializando la base de datos:', err.message);
      process.exit(1);
    });
}
