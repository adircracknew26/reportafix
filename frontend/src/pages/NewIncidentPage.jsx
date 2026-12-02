import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Loader2, Send } from 'lucide-react';
import { api } from '../api/client';
import { useNetworkAndPWA } from '../hooks/useNetworkAndPWA';

export default function NewIncidentPage() {
  const navigate = useNavigate();
  const { isOnline } = useNetworkAndPWA();

  const [zones, setZones] = useState([]);
  const [categories, setCategories] = useState([]);
  const [priorities, setPriorities] = useState([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);

  const [form, setForm] = useState({
    title: '',
    description: '',
    location_reference: '',
    zone_id: '',
    category_id: '',
    priority_id: '',
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getZones(), api.getCategories(), api.getPriorities()])
      .then(([z, c, p]) => {
        setZones(z);
        setCategories(c);
        setPriorities(p);
        setForm((prev) => ({
          ...prev,
          zone_id: z[0]?.id ? String(z[0].id) : '',
          category_id: c[0]?.id ? String(c[0].id) : '',
          priority_id: p[1]?.id ? String(p[1].id) : p[0]?.id ? String(p[0].id) : '',
        }));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingCatalogs(false));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      if (form.location_reference) fd.append('location_reference', form.location_reference);
      fd.append('zone_id', form.zone_id);
      fd.append('category_id', form.category_id);
      fd.append('priority_id', form.priority_id);
      if (file) fd.append('evidence', file);

      const created = await api.createIncident(fd);
      navigate(`/incidencias/${created.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Volver
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reportar nueva incidencia</h1>
          <p className="text-sm text-slate-500">
            Completa los datos clave para canalizar el reporte al equipo correspondiente.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {loadingCatalogs ? (
          <p className="text-sm text-slate-500">Cargando catálogos...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Título del reporte *</label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ej. Luminaria fundida frente al Edificio A / Fuga en sanitarios"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Zona / Ubicación *</label>
                <select
                  required
                  value={form.zone_id}
                  onChange={(e) => setForm({ ...form, zone_id: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      [{z.scope_type}] {z.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría *</label>
                <select
                  required
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prioridad *</label>
                <select
                  required
                  value={form.priority_id}
                  onChange={(e) => setForm({ ...form, priority_id: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {priorities.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (SLA {p.sla_hours}h)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Referencia exacta (opcional)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={form.location_reference}
                  onChange={(e) => setForm({ ...form, location_reference: e.target.value })}
                  placeholder="Ej. Salón 204, poste #12, esquina norte"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción detallada *</label>
              <textarea
                required
                rows={4}
                minLength={10}
                maxLength={2000}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe qué ocurre, desde cuándo y si representa algún riesgo..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Foto de evidencia (opcional, máx. 5 MB)
              </label>
              <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 cursor-pointer text-sm text-slate-600 transition-colors">
                <Camera className="w-4 h-4 text-slate-400" />
                <span>{file ? file.name : 'Seleccionar o tomar fotografía'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || !isOnline}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Enviar reporte
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
