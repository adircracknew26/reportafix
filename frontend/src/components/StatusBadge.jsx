const STATUS_STYLES = {
  PENDIENTE: 'bg-amber-50 text-amber-800 border-amber-200',
  EN_PROCESO: 'bg-blue-50 text-blue-800 border-blue-200',
  RESUELTO: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CERRADO: 'bg-slate-100 text-slate-700 border-slate-300',
  RECHAZADO: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_LABELS = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  RESUELTO: 'Resuelto',
  CERRADO: 'Cerrado',
  RECHAZADO: 'Rechazado',
};

const SCOPE_STYLES = {
  ESCOLAR: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  COMUNITARIO: 'bg-teal-50 text-teal-700 border-teal-200',
  MIXTO: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function ScopeBadge({ scope }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${
        SCOPE_STYLES[scope] || SCOPE_STYLES.MIXTO
      }`}
    >
      {scope}
    </span>
  );
}

export function PriorityPill({ name, color }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
      <span
        className="w-2.5 h-2.5 rounded-full shrink-0"
        style={{ backgroundColor: color || '#3b82f6' }}
      />
      {name}
    </span>
  );
}
