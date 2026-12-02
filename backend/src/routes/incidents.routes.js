import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { uploadEvidence } from '../middleware/upload.js';

const router = Router();
router.use(authenticate);

const API_PREFIX = process.env.API_PREFIX || '/pro-1-api';

const createIncidentSchema = z.object({
  title: z.string().trim().min(4, 'El título debe tener al menos 4 caracteres').max(160),
  description: z.string().trim().min(10, 'Describe el problema con al menos 10 caracteres').max(2000),
  location_reference: z.string().trim().max(200).optional().nullable(),
  zone_id: z.coerce.number().int().positive('Selecciona una zona válida'),
  category_id: z.coerce.number().int().positive('Selecciona una categoría válida'),
  priority_id: z.coerce.number().int().positive('Selecciona una prioridad válida'),
});

const statusSchema = z.object({
  status: z.enum(['PENDIENTE', 'EN_PROCESO', 'RESUELTO', 'CERRADO', 'RECHAZADO']),
  note: z.string().trim().max(1000).optional().nullable(),
});

const assignSchema = z.object({
  assigned_to_id: z.coerce.number().int().positive().nullable(),
});

const commentSchema = z.object({
  comment: z.string().trim().min(2, 'El comentario es muy corto').max(1000),
});

function generateFolio(id) {
  const year = new Date().getFullYear();
  return `INC-${year}-${String(id).padStart(4, '0')}`;
}

const BASE_SELECT = `
  SELECT
    i.*,
    z.name AS zone_name,
    z.scope_type AS zone_scope,
    c.name AS category_name,
    p.name AS priority_name,
    p.color_hex AS priority_color,
    p.level_order AS priority_level,
    p.sla_hours AS priority_sla_hours,
    rep.full_name AS reporter_name,
    rep.email AS reporter_email,
    asg.full_name AS assigned_to_name,
    asg.email AS assigned_to_email
  FROM incidents i
  INNER JOIN zones z ON z.id = i.zone_id
  INNER JOIN categories c ON c.id = i.category_id
  INNER JOIN priorities p ON p.id = i.priority_id
  INNER JOIN users rep ON rep.id = i.reporter_id
  LEFT JOIN users asg ON asg.id = i.assigned_to_id
`;

router.get('/stats', async (req, res, next) => {
  try {
    const params = [];
    let where = 'WHERE 1=1';

    if (req.user.role === 'REPORTANTE') {
      where += ' AND reporter_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'TECNICO' && req.query.mine === 'true') {
      where += ' AND assigned_to_id = ?';
      params.push(req.user.id);
    }

    const [statusRows] = await pool.query(
      `SELECT status, COUNT(*) AS total FROM incidents ${where} GROUP BY status`,
      params
    );

    const [priorityRows] = await pool.query(
      `SELECT p.name, p.color_hex, COUNT(i.id) AS total
       FROM priorities p
       LEFT JOIN incidents i ON i.priority_id = p.id ${
         req.user.role === 'REPORTANTE' ? 'AND i.reporter_id = ?' : ''
       }
       WHERE p.is_active = 1
       GROUP BY p.id, p.name, p.color_hex
       ORDER BY p.level_order ASC`,
      req.user.role === 'REPORTANTE' ? [req.user.id] : []
    );

    const byStatus = {
      PENDIENTE: 0,
      EN_PROCESO: 0,
      RESUELTO: 0,
      CERRADO: 0,
      RECHAZADO: 0,
    };
    let total = 0;
    for (const row of statusRows) {
      byStatus[row.status] = Number(row.total);
      total += Number(row.total);
    }

    return res.json({ total, byStatus, byPriority: priorityRows });
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { status, zone_id, category_id, priority_id, scope_type, search, mine } = req.query;
    const conditions = ['1=1'];
    const params = [];

    if (req.user.role === 'REPORTANTE') {
      conditions.push('i.reporter_id = ?');
      params.push(req.user.id);
    } else if (req.user.role === 'TECNICO' && mine === 'true') {
      conditions.push('i.assigned_to_id = ?');
      params.push(req.user.id);
    }

    if (status) {
      conditions.push('i.status = ?');
      params.push(status);
    }
    if (zone_id) {
      conditions.push('i.zone_id = ?');
      params.push(Number(zone_id));
    }
    if (category_id) {
      conditions.push('i.category_id = ?');
      params.push(Number(category_id));
    }
    if (priority_id) {
      conditions.push('i.priority_id = ?');
      params.push(Number(priority_id));
    }
    if (scope_type) {
      conditions.push('z.scope_type = ?');
      params.push(scope_type);
    }
    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      conditions.push('(i.folio LIKE ? OR i.title LIKE ? OR i.description LIKE ? OR z.name LIKE ?)');
      params.push(term, term, term, term);
    }

    const [rows] = await pool.query(
      `${BASE_SELECT} WHERE ${conditions.join(' AND ')} ORDER BY i.created_at DESC LIMIT 200`,
      params
    );

    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`${BASE_SELECT} WHERE i.id = ? LIMIT 1`, [req.params.id]);
    if (!rows.length) {
      return res.status(404).json({ message: 'Incidencia no encontrada' });
    }

    const incident = rows[0];
    if (req.user.role === 'REPORTANTE' && incident.reporter_id !== req.user.id) {
      return res.status(403).json({ message: 'No tienes permiso para ver esta incidencia' });
    }

    const [comments] = await pool.query(
      `SELECT ic.id, ic.comment, ic.status_changed_to, ic.created_at,
              u.id AS user_id, u.full_name AS user_name, r.name AS user_role
       FROM incident_comments ic
       INNER JOIN users u ON u.id = ic.user_id
       INNER JOIN roles r ON r.id = u.role_id
       WHERE ic.incident_id = ?
       ORDER BY ic.created_at ASC`,
      [incident.id]
    );

    return res.json({ ...incident, comments });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  uploadEvidence.single('evidence'),
  validateBody(createIncidentSchema),
  async (req, res, next) => {
    try {
      const { title, description, location_reference, zone_id, category_id, priority_id } = req.body;
      const evidenceUrl = req.file ? `${API_PREFIX}/uploads/${req.file.filename}` : null;
      const tempFolio = `TMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const [result] = await pool.query(
        `INSERT INTO incidents
         (folio, title, description, location_reference, zone_id, category_id, priority_id, reporter_id, evidence_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tempFolio,
          title,
          description,
          location_reference || null,
          zone_id,
          category_id,
          priority_id,
          req.user.id,
          evidenceUrl,
        ]
      );

      const finalFolio = generateFolio(result.insertId);
      await pool.query('UPDATE incidents SET folio = ? WHERE id = ?', [finalFolio, result.insertId]);

      await pool.query(
        'INSERT INTO incident_comments (incident_id, user_id, comment, status_changed_to) VALUES (?, ?, ?, ?)',
        [result.insertId, req.user.id, 'Reporte creado y registrado en el sistema.', 'PENDIENTE']
      );

      const [rows] = await pool.query(`${BASE_SELECT} WHERE i.id = ? LIMIT 1`, [result.insertId]);
      return res.status(201).json(rows[0]);
    } catch (err) {
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({ message: 'La zona, categoría o prioridad seleccionada no existe' });
      }
      return next(err);
    }
  }
);

router.patch(
  '/:id/assign',
  requireRoles('SUPERADMIN', 'TECNICO'),
  validateBody(assignSchema),
  async (req, res, next) => {
    try {
      let targetTechId = req.body.assigned_to_id;

      // Un técnico solo puede autoasignarse
      if (req.user.role === 'TECNICO') {
        targetTechId = req.user.id;
      }

      const [result] = await pool.query(
        `UPDATE incidents
         SET assigned_to_id = ?,
             status = CASE WHEN status = 'PENDIENTE' AND ? IS NOT NULL THEN 'EN_PROCESO' ELSE status END
         WHERE id = ?`,
        [targetTechId, targetTechId, req.params.id]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: 'Incidencia no encontrada' });
      }

      const note = targetTechId
        ? 'Incidencia asignada para atención técnica.'
        : 'Se removió la asignación del técnico.';

      await pool.query(
        'INSERT INTO incident_comments (incident_id, user_id, comment) VALUES (?, ?, ?)',
        [req.params.id, req.user.id, note]
      );

      const [rows] = await pool.query(`${BASE_SELECT} WHERE i.id = ? LIMIT 1`, [req.params.id]);
      return res.json(rows[0]);
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id/status',
  requireRoles('SUPERADMIN', 'TECNICO'),
  uploadEvidence.single('resolution_evidence'),
  validateBody(statusSchema),
  async (req, res, next) => {
    try {
      const { status, note } = req.body;
      const resolutionEvidenceUrl = req.file ? `${API_PREFIX}/uploads/${req.file.filename}` : null;
      const resolvedAt = status === 'RESUELTO' || status === 'CERRADO' ? new Date() : null;

      const [result] = await pool.query(
        `UPDATE incidents
         SET status = ?,
             resolution_note = COALESCE(?, resolution_note),
             resolution_evidence_url = COALESCE(?, resolution_evidence_url),
             resolved_at = COALESCE(?, resolved_at),
             assigned_to_id = COALESCE(assigned_to_id, ?)
         WHERE id = ?`,
        [status, note || null, resolutionEvidenceUrl, resolvedAt, req.user.id, req.params.id]
      );

      if (!result.affectedRows) {
        return res.status(404).json({ message: 'Incidencia no encontrada' });
      }

      const commentText = note || `Estado actualizado a ${status}.`;
      await pool.query(
        'INSERT INTO incident_comments (incident_id, user_id, comment, status_changed_to) VALUES (?, ?, ?, ?)',
        [req.params.id, req.user.id, commentText, status]
      );

      const [rows] = await pool.query(`${BASE_SELECT} WHERE i.id = ? LIMIT 1`, [req.params.id]);
      return res.json(rows[0]);
    } catch (err) {
      return next(err);
    }
  }
);

router.post('/:id/comments', validateBody(commentSchema), async (req, res, next) => {
  try {
    const [existing] = await pool.query('SELECT id, reporter_id FROM incidents WHERE id = ? LIMIT 1', [
      req.params.id,
    ]);
    if (!existing.length) return res.status(404).json({ message: 'Incidencia no encontrada' });

    if (req.user.role === 'REPORTANTE' && existing[0].reporter_id !== req.user.id) {
      return res.status(403).json({ message: 'No tienes permiso para comentar esta incidencia' });
    }

    const [result] = await pool.query(
      'INSERT INTO incident_comments (incident_id, user_id, comment) VALUES (?, ?, ?)',
      [req.params.id, req.user.id, req.body.comment]
    );

    const [rows] = await pool.query(
      `SELECT ic.id, ic.comment, ic.status_changed_to, ic.created_at,
              u.id AS user_id, u.full_name AS user_name, r.name AS user_role
       FROM incident_comments ic
       INNER JOIN users u ON u.id = ic.user_id
       INNER JOIN roles r ON r.id = u.role_id
       WHERE ic.id = ?`,
      [result.insertId]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, reporter_id, status FROM incidents WHERE id = ? LIMIT 1', [
      req.params.id,
    ]);
    if (!rows.length) return res.status(404).json({ message: 'Incidencia no encontrada' });

    const incident = rows[0];
    const isOwnerPending = req.user.role === 'REPORTANTE' && incident.reporter_id === req.user.id && incident.status === 'PENDIENTE';
    if (req.user.role !== 'SUPERADMIN' && !isOwnerPending) {
      return res.status(403).json({
        message: 'Solo el SuperAdmin o el autor (si sigue pendiente) puede eliminar el reporte',
      });
    }

    await pool.query('DELETE FROM incidents WHERE id = ?', [req.params.id]);
    return res.json({ message: 'Incidencia eliminada correctamente' });
  } catch (err) {
    return next(err);
  }
});

export default router;
