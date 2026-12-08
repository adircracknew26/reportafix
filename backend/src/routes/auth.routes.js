import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const registerSchema = z.object({
  full_name: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres').max(120),
  email: z.string().trim().email('Correo electrónico inválido').max(150).toLowerCase(),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72)
    .regex(/[A-Z]/, 'Debe incluir al menos una letra mayúscula')
    .regex(/[0-9]/, 'Debe incluir al menos un número'),
  phone: z
    .string()
    .trim()
    .transform((v) => (v === '' ? null : v))
    .refine((v) => v === null || /^\d{10}$/.test(v), 'El teléfono debe tener exactamente 10 dígitos numéricos')
    .optional()
    .nullable(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido').toLowerCase(),
  password: z.string().min(1, 'La contraseña es requerida'),
});

router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { full_name, email, password, phone } = req.body;

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length) {
      return res.status(409).json({ message: 'Ya existe una cuenta registrada con este correo' });
    }

    const [roleRows] = await pool.query("SELECT id FROM roles WHERE name = 'REPORTANTE' LIMIT 1");
    if (!roleRows.length) {
      return res.status(500).json({ message: 'Rol base REPORTANTE no encontrado' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password_hash, phone, role_id) VALUES (?, ?, ?, ?, ?)',
      [full_name, email, passwordHash, phone || null, roleRows[0].id]
    );

    const user = {
      id: result.insertId,
      full_name,
      email,
      phone: phone || null,
      role: 'REPORTANTE',
    };

    const token = signToken({ sub: user.id, role: user.role });
    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.password_hash, u.is_active, r.name AS role
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE u.email = ? LIMIT 1`,
      [email]
    );

    if (!rows.length) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const userRow = rows[0];
    if (!userRow.is_active) {
      return res.status(403).json({ message: 'Tu cuenta está desactivada. Contacta al administrador.' });
    }

    const validPassword = await bcrypt.compare(password, userRow.password_hash);
    if (!validPassword) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const user = {
      id: userRow.id,
      full_name: userRow.full_name,
      email: userRow.email,
      phone: userRow.phone,
      role: userRow.role,
    };

    const token = signToken({ sub: user.id, role: user.role });
    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  return res.json({ user: req.user });
});

export default router;
