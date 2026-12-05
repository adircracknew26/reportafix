import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Clock, Wrench, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PriorityPill, ScopeBadge, StatusBadge } from '../components/StatusBadge';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getStats(), api.getIncidents()])
      .then(([s, list]) => {
        setStats(s);
        setRecent(list.slice(0, 6));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    {
      label: 'Total reportes',
      value: stats?.total ?? 0,
      icon: AlertTriangle,
      tone: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Pendientes',
      value: stats?.byStatus?.PENDIENTE ?? 0,
      icon: Clock,
      tone: 'text-amber-700 bg-amber-100',
    },
    {
      label: 'En proceso',
      value: stats?.byStatus?.EN_PROCESO ?? 0,
      icon: Wrench,
      tone: 'text-blue-700 bg-blue-100',
    },
    {
      label: 'Resueltos / Cerrados',
      value: (stats?.byStatus?.RESUELTO ?? 0) + (stats?.byStatus?.CERRADO ?? 0),
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-100',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hola, {user?.full_name?.split(' ')[0]}</h1>
          <p className="text-sm text-slate-500">
            Resumen general de reportes e incidencias en tu entorno.
          </p>
        </div>

        <Link
          to="/incidencias/nueva"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          Reportar incidencia
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-500">{c.label}</span>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${c.tone}`}>
                <c.icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900">{loading ? '—' : c.value}</p>
          </div>
        ))}
      </div>

      {/* Incidencias recientes */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Incidencias recientes</h2>
          <Link
            to="/incidencias"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            Ver todas <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Cargando reportes...</div>
        ) : recent.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500 mb-3">Aún no hay incidencias registradas.</p>
            <Link
              to="/incidencias/nueva"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline"
            >
              <PlusCircle className="w-4 h-4" /> Crear primer reporte
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((item) => (
              <Link
                key={item.id}
                to={`/incidencias/${item.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-semibold text-slate-500">{item.folio}</span>
                    <ScopeBadge scope={item.zone_scope} />
                    <PriorityPill name={item.priority_name} color={item.priority_color} />
                  </div>
                  <p className="font-semibold text-slate-900 truncate mt-1">{item.title}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {item.zone_name} • {item.category_name}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={item.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
