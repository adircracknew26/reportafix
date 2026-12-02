import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

const scopeEnum = z.enum(['ESCOLAR', 'COMUNITARIO', 'MIXTO']);

// ===================== ZONES =====================
const zoneSchema = z.object({
  name: z.string().trim().min(2).max(120),
  scope_type: scopeEnum.default('MIXTO'),
  location_detail: z.string().trim().max(200).optional().nullable(),
  is_active: z.boolean().optional(),
});

router.get('/zones', async (req, res, next) => {
  try {
    const includeInactive = req.query.all === 'true' && req.user.role === 'SUPERADMIN';
    const sql = includeInactive
      ? 'SELECT * FROM zones ORDER BY is_active DESC, name ASC'
      : 'SELECT * FROM zones WHERE is_active = 1 ORDER BY name ASC';
    const [rows] = await pool.query(sql);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.post('/zones', requireRoles('SUPERADMIN'), validateBody(zoneSchema), async (req, res, next) => {
  try {
    const { name, scope_type, location_detail } = req.body;
    const [result] = await pool.query(
      'INSERT INTO zones (name, scope_type, location_detail) VALUES (?, ?, ?)',
      [name, scope_type, location_detail || null]
    );
    const [rows] = await pool.query('SELECT * FROM zones WHERE id = ?', [result.insertId]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe una zona con ese nombre' });
    }
    return next(err);
  }
});

router.put('/zones/:id', requireRoles('SUPERADMIN'), validateBody(zoneSchema), async (req, res, next) => {
  try {
    const { name, scope_type, location_detail, is_active } = req.body;
    const [result] = await pool.query(
      `UPDATE zones SET name = ?, scope_type = ?, location_detail = ?, is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [name, scope_type, location_detail || null, is_active ?? null, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Zona no encontrada' });
    const [rows] = await pool.query('SELECT * FROM zones WHERE id = ?', [req.params.id]);
    return res.json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe una zona con ese nombre' });
    }
    return next(err);
  }
});

router.delete('/zones/:id', requireRoles('SUPERADMIN'), async (req, res, next) => {
  try {
    const [result] = await pool.query('UPDATE zones SET is_active = 0 WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Zona no encontrada' });
    return res.json({ message: 'Zona desactivada correctamente' });
  } catch (err) {
    return next(err);
  }
});

// ===================== CATEGORIES =====================
const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(200).optional().nullable(),
  scope_type: scopeEnum.default('MIXTO'),
  is_active: z.boolean().optional(),
});

router.get('/categories', async (req, res, next) => {
  try {
    const includeInactive = req.query.all === 'true' && req.user.role === 'SUPERADMIN';
    const sql = includeInactive
      ? 'SELECT * FROM categories ORDER BY is_active DESC, name ASC'
      : 'SELECT * FROM categories WHERE is_active = 1 ORDER BY name ASC';
    const [rows] = await pool.query(sql);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.post('/categories', requireRoles('SUPERADMIN'), validateBody(categorySchema), async (req, res, next) => {
  try {
    const { name, description, scope_type } = req.body;
    const [result] = await pool.query(
      'INSERT INTO categories (name, description, scope_type) VALUES (?, ?, ?)',
      [name, description || null, scope_type]
    );
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe una categoría con ese nombre' });
    }
    return next(err);
  }
});

router.put('/categories/:id', requireRoles('SUPERADMIN'), validateBody(categorySchema), async (req, res, next) => {
  try {
    const { name, description, scope_type, is_active } = req.body;
    const [result] = await pool.query(
      `UPDATE categories SET name = ?, description = ?, scope_type = ?, is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [name, description || null, scope_type, is_active ?? null, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Categoría no encontrada' });
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    return res.json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe una categoría con ese nombre' });
    }
    return next(err);
  }
});

router.delete('/categories/:id', requireRoles('SUPERADMIN'), async (req, res, next) => {
  try {
    const [result] = await pool.query('UPDATE categories SET is_active = 0 WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Categoría no encontrada' });
    return res.json({ message: 'Categoría desactivada correctamente' });
  } catch (err) {
    return next(err);
  }
});

// ===================== PRIORITIES =====================
const prioritySchema = z.object({
  name: z.string().trim().min(2).max(50),
  level_order: z.coerce.number().int().min(1).max(10),
  sla_hours: z.coerce.number().int().min(1).max(720),
  color_hex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Color hexadecimal inválido'),
  is_active: z.boolean().optional(),
});

router.get('/priorities', async (req, res, next) => {
  try {
    const includeInactive = req.query.all === 'true' && req.user.role === 'SUPERADMIN';
    const sql = includeInactive
      ? 'SELECT * FROM priorities ORDER BY is_active DESC, level_order ASC'
      : 'SELECT * FROM priorities WHERE is_active = 1 ORDER BY level_order ASC';
    const [rows] = await pool.query(sql);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.post('/priorities', requireRoles('SUPERADMIN'), validateBody(prioritySchema), async (req, res, next) => {
  try {
    const { name, level_order, sla_hours, color_hex } = req.body;
    const [result] = await pool.query(
      'INSERT INTO priorities (name, level_order, sla_hours, color_hex) VALUES (?, ?, ?, ?)',
      [name, level_order, sla_hours, color_hex]
    );
    const [rows] = await pool.query('SELECT * FROM priorities WHERE id = ?', [result.insertId]);
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe una prioridad con ese nombre' });
    }
    return next(err);
  }
});

router.put('/priorities/:id', requireRoles('SUPERADMIN'), validateBody(prioritySchema), async (req, res, next) => {
  try {
    const { name, level_order, sla_hours, color_hex, is_active } = req.body;
    const [result] = await pool.query(
      `UPDATE priorities
       SET name = ?, level_order = ?, sla_hours = ?, color_hex = ?, is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [name, level_order, sla_hours, color_hex, is_active ?? null, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Prioridad no encontrada' });
    const [rows] = await pool.query('SELECT * FROM priorities WHERE id = ?', [req.params.id]);
    return res.json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe una prioridad con ese nombre' });
    }
    return next(err);
  }
});

router.delete('/priorities/:id', requireRoles('SUPERADMIN'), async (req, res, next) => {
  try {
    const [result] = await pool.query('UPDATE priorities SET is_active = 0 WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Prioridad no encontrada' });
    return res.json({ message: 'Prioridad desactivada correctamente' });
  } catch (err) {
    return next(err);
  }
});

// ===================== USERS & ROLES (SUPERADMIN) =====================
router.get('/roles', requireRoles('SUPERADMIN'), async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, name, description FROM roles ORDER BY id ASC');
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.get('/technicians', requireRoles('SUPERADMIN', 'TECNICO'), async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE r.name IN ('TECNICO', 'SUPERADMIN') AND u.is_active = 1
       ORDER BY u.full_name ASC`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

const createUserSchema = z.object({
  full_name: z.string().trim().min(3).max(120),
  email: z.string().trim().email().max(150).toLowerCase(),
  password: z.string().min(8).max(72),
  phone: z.string().trim().max(30).optional().nullable(),
  role: z.enum(['SUPERADMIN', 'TECNICO', 'REPORTANTE']),
});

const updateUserSchema = z.object({
  full_name: z.string().trim().min(3).max(120),
  phone: z.string().trim().max(30).optional().nullable(),
  role: z.enum(['SUPERADMIN', 'TECNICO', 'REPORTANTE']),
  is_active: z.boolean(),
});

router.get('/users', requireRoles('SUPERADMIN'), async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at, r.name AS role
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       ORDER BY u.created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.post('/users', requireRoles('SUPERADMIN'), validateBody(createUserSchema), async (req, res, next) => {
  try {
    const { full_name, email, password, phone, role } = req.body;
    const [roleRows] = await pool.query('SELECT id FROM roles WHERE name = ? LIMIT 1', [role]);
    if (!roleRows.length) return res.status(400).json({ message: 'Rol inválido' });

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password_hash, phone, role_id) VALUES (?, ?, ?, ?, ?)',
      [full_name, email, passwordHash, phone || null, roleRows[0].id]
    );

    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at, r.name AS role
       FROM users u INNER JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
      [result.insertId]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ya existe un usuario con ese correo' });
    }
    return next(err);
  }
});

router.put('/users/:id', requireRoles('SUPERADMIN'), validateBody(updateUserSchema), async (req, res, next) => {
  try {
    const { full_name, phone, role, is_active } = req.body;
    if (Number(req.params.id) === req.user.id && (!is_active || role !== 'SUPERADMIN')) {
      return res.status(400).json({ message: 'No puedes desactivar ni quitar el rol a tu propia cuenta' });
    }

    const [roleRows] = await pool.query('SELECT id FROM roles WHERE name = ? LIMIT 1', [role]);
    if (!roleRows.length) return res.status(400).json({ message: 'Rol inválido' });

    const [result] = await pool.query(
      'UPDATE users SET full_name = ?, phone = ?, role_id = ?, is_active = ? WHERE id = ?',
      [full_name, phone || null, roleRows[0].id, is_active ? 1 : 0, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Usuario no encontrado' });

    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at, r.name AS role
       FROM users u INNER JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
      [req.params.id]
    );
    return res.json(rows[0]);
  } catch (err) {
    return next(err);
  }
});

export default router;
