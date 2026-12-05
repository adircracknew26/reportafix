import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Trash2, UserCheck, Wrench, Send } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNetworkAndPWA } from '../hooks/useNetworkAndPWA';
import { PriorityPill, ScopeBadge, StatusBadge } from '../components/StatusBadge';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOnline } = useNetworkAndPWA();

  const [incident, setIncident] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newStatus, setNewStatus] = useState('EN_PROCESO');
  const [statusNote, setStatusNote] = useState('');
  const [resolutionFile, setResolutionFile] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadIncident() {
    try {
      const data = await api.getIncident(id);
      setIncident(data);
      setNewStatus(data.status);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIncident();
    if (user?.role === 'SUPERADMIN') {
      api.getTechnicians().then(setTechnicians).catch(() => {});
    }
  }, [id]);

  async function handleAssign(assignedToId) {
    setSaving(true);
    setError('');
    try {
      await api.assignIncident(id, assignedToId ? Number(assignedToId) : null);
      await loadIncident();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('status', newStatus);
      if (statusNote.trim()) fd.append('note', statusNote.trim());
      if (resolutionFile) fd.append('resolution_evidence', resolutionFile);

      await api.updateIncidentStatus(id, fd);
      setStatusNote('');
      setResolutionFile(null);
      await loadIncident();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSaving(true);
    setError('');
    try {
      await api.addComment(id, commentText.trim());
      setCommentText('');
      await loadIncident();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('¿Seguro que deseas eliminar esta incidencia?')) return;
    try {
      await api.deleteIncident(id);
      navigate('/incidencias');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Cargando detalle...</div>;
  if (!incident) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-sm text-red-600">{error || 'Incidencia no encontrada'}</p>
        <button onClick={() => navigate('/incidencias')} className="text-sm text-blue-600 font-semibold">
          Volver al listado
        </button>
      </div>
    );
  }

  const canManage = user?.role === 'SUPERADMIN' || user?.role === 'TECNICO';
  const canDelete =
    user?.role === 'SUPERADMIN' ||
    (user?.role === 'REPORTANTE' && incident.reporter_id === user.id && incident.status === 'PENDIENTE');

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/incidencias')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Incidencias
        </button>

        {canDelete && (
          <button
            onClick={handleDelete}
            disabled={!isOnline}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Eliminar
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna principal */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold text-slate-500">{incident.folio}</span>
                <ScopeBadge scope={incident.zone_scope} />
                <PriorityPill name={incident.priority_name} color={incident.priority_color} />
              </div>
              <StatusBadge status={incident.status} />
            </div>

            <h1 className="text-xl font-bold text-slate-900">{incident.title}</h1>
            <p className="text-sm text-slate-700 whitespace-pre-line">{incident.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-900">Zona:</span> {incident.zone_name}
              </div>
              <div>
                <span className="font-semibold text-slate-900">Categoría:</span> {incident.category_name}
              </div>
              {incident.location_reference && (
                <div>
                  <span className="font-semibold text-slate-900">Referencia:</span> {incident.location_reference}
                </div>
              )}
              <div>
                <span className="font-semibold text-slate-900">Reportado por:</span> {incident.reporter_name}
              </div>
              <div>
                <span className="font-semibold text-slate-900">Técnico asignado:</span>{' '}
                {incident.assigned_to_name || 'Sin asignar'}
              </div>
              <div>
                <span className="font-semibold text-slate-900">Fecha:</span>{' '}
                {new Date(incident.created_at).toLocaleString('es-MX')}
              </div>
            </div>

            {incident.evidence_url && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2">Evidencia del reporte</p>
                <img
                  src={incident.evidence_url}
                  alt="Evidencia del reporte"
                  className="rounded-xl max-h-72 object-cover border border-slate-200"
                />
              </div>
            )}

            {incident.resolution_evidence_url && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-emerald-700 mb-2">Evidencia de resolución</p>
                <img
                  src={incident.resolution_evidence_url}
                  alt="Evidencia de resolución"
                  className="rounded-xl max-h-72 object-cover border border-emerald-200"
                />
              </div>
            )}
          </div>

          {/* Historial / Comentarios */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600" /> Bitácora de seguimiento
            </h2>

            <div className="space-y-3">
              {(incident.comments || []).map((c) => (
                <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {c.user_name} <span className="font-normal text-slate-500">({c.user_role})</span>
                    </span>
                    <span className="text-slate-400">{new Date(c.created_at).toLocaleString('es-MX')}</span>
                  </div>
                  <p className="text-sm text-slate-700 mt-1">{c.comment}</p>
                  {c.status_changed_to && (
                    <div className="mt-2">
                      <StatusBadge status={c.status_changed_to} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Escribe una actualización o comentario..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={saving || !isOnline || !commentText.trim()}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Panel de acciones técnicas / SuperAdmin */}
        {canManage && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" /> Asignación técnica
              </h3>

              {user.role === 'SUPERADMIN' ? (
                <select
                  value={incident.assigned_to_id || ''}
                  disabled={saving || !isOnline}
                  onChange={(e) => handleAssign(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">Sin asignar</option>
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  disabled={saving || !isOnline || incident.assigned_to_id === user.id}
                  onClick={() => handleAssign(user.id)}
                  className="w-full py-2 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 text-xs font-semibold cursor-pointer"
                >
                  {incident.assigned_to_id === user.id ? 'Asignado a ti' : 'Tomar esta incidencia'}
                </button>
              )}
            </div>

            <form
              onSubmit={handleStatusUpdate}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
            >
              <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-600" /> Actualizar estado
              </h3>

              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="PENDIENTE">Pendiente</option>
                <option value="EN_PROCESO">En proceso</option>
                <option value="RESUELTO">Resuelto</option>
                <option value="CERRADO">Cerrado</option>
                <option value="RECHAZADO">Rechazado</option>
              </select>

              <textarea
                rows={3}
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Nota técnica o detalle de solución..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />

              <div>
                <label className="block text-xs text-slate-600 mb-1">Foto de solución (opcional)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setResolutionFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600 w-full"
                />
              </div>

              <button
                type="submit"
                disabled={saving || !isOnline}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                Guardar actualización
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
