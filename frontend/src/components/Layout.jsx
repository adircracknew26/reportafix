import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  Settings2,
  LogOut,
  WifiOff,
  Download,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNetworkAndPWA } from '../hooks/useNetworkAndPWA';

const ROLE_LABELS = {
  SUPERADMIN: 'SuperAdmin',
  TECNICO: 'Técnico',
  REPORTANTE: 'Reportante',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { isOnline, canInstall, promptInstall } = useNetworkAndPWA();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Resumen', icon: LayoutDashboard, end: true },
    { to: '/incidencias', label: 'Incidencias', icon: ClipboardList },
    { to: '/incidencias/nueva', label: 'Nuevo reporte', icon: PlusCircle },
  ];

  if (user?.role === 'SUPERADMIN') {
    navItems.push({ to: '/catalogos', label: 'Catálogos y Usuarios', icon: Settings2 });
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Banner OFFLINE obligatorio para PWA (Cláusula [6]) */}
      {!isOnline && (
        <div
          role="status"
          className="bg-amber-500 text-slate-950 px-4 py-2 text-sm font-medium flex items-center justify-center gap-2 shadow-sm sticky top-0 z-50"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            Estás fuera de línea (modo OFFLINE). Puedes consultar información en caché; los cambios requieren conexión.
          </span>
        </div>
      )}

      <div className="flex flex-1">
        {/* Sidebar desktop */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200 px-4 py-6 justify-between shrink-0">
          <div>
            <Link to="/" className="flex items-center gap-2.5 px-2 mb-8">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-slate-900 leading-tight">ReportaFix</p>
                <p className="text-xs text-slate-500">Escolar &amp; Comunitario</p>
              </div>
            </Link>

            <nav className="space-y-1.5">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200">
            {canInstall && (
              <button
                onClick={promptInstall}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Instalar App (PWA)
              </button>
            )}

            <div className="px-2">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.full_name}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                {ROLE_LABELS[user?.role] || user?.role}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Cerrar sesión
            </button>
          </div>
        </aside>

        {/* Contenedor principal */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header móvil */}
          <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-900">ReportaFix</span>
            </Link>

            <div className="flex items-center gap-2">
              {canInstall && (
                <button
                  onClick={promptInstall}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Instalar
                </button>
              )}
              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Abrir menú"
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </header>

          {/* Drawer móvil */}
          {mobileMenuOpen && (
            <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-2 shadow-sm">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={linkClass}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              ))}
              <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{user?.full_name}</p>
                  <p className="text-xs text-slate-500">{ROLE_LABELS[user?.role]}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 bg-red-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Salir
                </button>
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
