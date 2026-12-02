import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, Filter } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PriorityPill, ScopeBadge, StatusBadge } from '../components/StatusBadge';

export default function IncidentsListPage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    scope_type: '',
    category_id: '',
    mine: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    const query = {
      ...filters,
      mine: filters.mine ? 'true' : '',
    };
    api
      .getIncidents(query)
      .then(setIncidents)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Incidencias</h1>
          <p className="text-sm text-slate-500">
            {user?.role === 'REPORTANTE'
              ? 'Consulta el estado y seguimiento de tus reportes.'
              : 'Filtra, asigna y da seguimiento a los reportes registrados.'}
          </p>
        </div>
        <Link
          to="/incidencias/nueva"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          Nuevo reporte
        </Link>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Buscar folio, título o zona..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos los estados</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="EN_PROCESO">En proceso</option>
            <option value="RESUELTO">Resuelto</option>
            <option value="CERRADO">Cerrado</option>
            <option value="RECHAZADO">Rechazado</option>
          </select>

          <select
            value={filters.scope_type}
            onChange={(e) => setFilters({ ...filters, scope_type: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos los entornos</option>
            <option value="ESCOLAR">Escolar</option>
            <option value="COMUNITARIO">Comunitario</option>
            <option value="MIXTO">Mixto</option>
          </select>

          <select
            value={filters.category_id}
            onChange={(e) => setFilters({ ...filters, category_id: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {user?.role === 'TECNICO' && (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.mine}
              onChange={(e) => setFilters({ ...filters, mine: e.target.checked })}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Mostrar solo incidencias asignadas a mí
          </label>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Lista */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Cargando incidencias...</div>
        ) : incidents.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Filter className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-600">No se encontraron incidencias con esos filtros.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {incidents.map((item) => (
              <Link
                key={item.id}
                to={`/incidencias/${item.id}`}
                className="block px-5 py-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-semibold text-slate-500">{item.folio}</span>
                      <ScopeBadge scope={item.zone_scope} />
                      <PriorityPill name={item.priority_name} color={item.priority_color} />
                    </div>
                    <h3 className="font-semibold text-slate-900 mt-1 truncate">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.zone_name} • {item.category_name} • Reportó: {item.reporter_name}
                      {item.assigned_to_name ? ` • Técnico: ${item.assigned_to_name}` : ' • Sin asignar'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
