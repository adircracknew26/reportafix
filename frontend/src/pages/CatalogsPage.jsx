import { useEffect, useState } from 'react';
import { MapPin, Tags, Flame, Users, Plus, Pencil, Power, Eye, EyeOff } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ScopeBadge } from '../components/StatusBadge';

const TABS = [
  { id: 'zones', label: 'Zonas / Ubicaciones', icon: MapPin },
  { id: 'categories', label: 'Categorías', icon: Tags },
  { id: 'priorities', label: 'Prioridades', icon: Flame },
  { id: 'users', label: 'Usuarios y Roles', icon: Users },
];

export default function CatalogsPage() {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState('zones');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({});
  const [showUserPassword, setShowUserPassword] = useState(false);

  const isEditingSelf = tab === 'users' && editingId === currentUser?.id;

  async function loadTab(currentTab) {
    setLoading(true);
    setError('');
    try {
      if (currentTab === 'zones') setItems(await api.getZones(true));
      else if (currentTab === 'categories') setItems(await api.getCategories(true));
      else if (currentTab === 'priorities') setItems(await api.getPriorities(true));
      else if (currentTab === 'users') setItems(await api.getUsers());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    resetForm(tab);
    loadTab(tab);
  }, [tab]);

  function resetForm(currentTab = tab) {
    setEditingId(null);
    if (currentTab === 'zones') {
      setForm({ name: '', scope_type: 'MIXTO', location_detail: '', is_active: true });
    } else if (currentTab === 'categories') {
      setForm({ name: '', description: '', scope_type: 'MIXTO', is_active: true });
    } else if (currentTab === 'priorities') {
      setForm({ name: '', level_order: 2, sla_hours: 24, color_hex: '#3b82f6', is_active: true });
    } else {
      setForm({ full_name: '', email: '', password: '', phone: '', role: 'TECNICO', is_active: true });
    }
  }

  function startEdit(item) {
    setEditingId(item.id);
    if (tab === 'zones') {
      setForm({
        name: item.name,
        scope_type: item.scope_type,
        location_detail: item.location_detail || '',
        is_active: Boolean(item.is_active),
      });
    } else if (tab === 'categories') {
      setForm({
        name: item.name,
        description: item.description || '',
        scope_type: item.scope_type,
        is_active: Boolean(item.is_active),
      });
    } else if (tab === 'priorities') {
      setForm({
        name: item.name,
        level_order: item.level_order,
        sla_hours: item.sla_hours,
        color_hex: item.color_hex,
        is_active: Boolean(item.is_active),
      });
    } else {
      setForm({
        full_name: item.full_name,
        email: item.email,
        password: '',
        phone: item.phone || '',
        role: item.role,
        is_active: Boolean(item.is_active),
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (tab === 'zones') {
        if (editingId) await api.updateZone(editingId, form);
        else await api.createZone(form);
      } else if (tab === 'categories') {
        if (editingId) await api.updateCategory(editingId, form);
        else await api.createCategory(form);
      } else if (tab === 'priorities') {
        const payload = {
          ...form,
          level_order: Number(form.level_order),
          sla_hours: Number(form.sla_hours),
        };
        if (editingId) await api.updatePriority(editingId, payload);
        else await api.createPriority(payload);
      } else if (tab === 'users') {
        if (editingId) {
          await api.updateUser(editingId, {
            full_name: form.full_name,
            phone: form.phone || null,
            role: form.role,
            is_active: Boolean(form.is_active),
          });
        } else {
          await api.createUser({
            full_name: form.full_name,
            email: form.email,
            password: form.password,
            phone: form.phone || null,
            role: form.role,
          });
        }
      }
      resetForm();
      await loadTab(tab);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleActive(item) {
    setError('');
    try {
      const nextActive = !item.is_active;
      if (tab === 'zones') {
        await api.updateZone(item.id, {
          name: item.name,
          scope_type: item.scope_type,
          location_detail: item.location_detail,
          is_active: nextActive,
        });
      } else if (tab === 'categories') {
        await api.updateCategory(item.id, {
          name: item.name,
          description: item.description,
          scope_type: item.scope_type,
          is_active: nextActive,
        });
      } else if (tab === 'priorities') {
        await api.updatePriority(item.id, {
          name: item.name,
          level_order: item.level_order,
          sla_hours: item.sla_hours,
          color_hex: item.color_hex,
          is_active: nextActive,
        });
      } else if (tab === 'users') {
        await api.updateUser(item.id, {
          full_name: item.full_name,
          phone: item.phone,
          role: item.role,
          is_active: nextActive,
        });
      }
      await loadTab(tab);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Catálogos y Usuarios</h1>
        <p className="text-sm text-slate-500">
          Configura la plataforma para entornos escolares, comunitarios o híbridos desde un solo panel.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario CRUD */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 text-sm">
              {editingId ? 'Editar registro' : 'Nuevo registro'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => resetForm()}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>

          {tab === 'zones' && (
            <>
              <input
                required
                placeholder="Nombre de zona (ej. Edificio B / Colonia Centro)"
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={form.scope_type || 'MIXTO'}
                onChange={(e) => setForm({ ...form, scope_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="ESCOLAR">Escolar</option>
                <option value="COMUNITARIO">Comunitario</option>
                <option value="MIXTO">Mixto</option>
              </select>
              <input
                placeholder="Detalle de ubicación (opcional)"
                value={form.location_detail || ''}
                onChange={(e) => setForm({ ...form, location_detail: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </>
          )}

          {tab === 'categories' && (
            <>
              <input
                required
                placeholder="Nombre de categoría"
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={form.scope_type || 'MIXTO'}
                onChange={(e) => setForm({ ...form, scope_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="ESCOLAR">Escolar</option>
                <option value="COMUNITARIO">Comunitario</option>
                <option value="MIXTO">Mixto</option>
              </select>
              <textarea
                rows={2}
                placeholder="Descripción breve (opcional)"
                value={form.description || ''}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </>
          )}

          {tab === 'priorities' && (
            <>
              <input
                required
                placeholder="Nombre (ej. Alta, Crítica)"
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Nivel (1-10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={form.level_order ?? 1}
                    onChange={(e) => setForm({ ...form, level_order: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">SLA (horas)</label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    required
                    value={form.sla_hours ?? 24}
                    onChange={(e) => setForm({ ...form, sla_hours: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="text-xs text-slate-600">Color:</label>
                <input
                  type="color"
                  value={form.color_hex || '#3b82f6'}
                  onChange={(e) => setForm({ ...form, color_hex: e.target.value })}
                  className="h-9 w-16 rounded border border-slate-300 cursor-pointer"
                />
              </div>
            </>
          )}

          {tab === 'users' && (
            <>
              <input
                required
                placeholder="Nombre completo"
                value={form.full_name || ''}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              {!editingId && (
                <>
                  <input
                    type="email"
                    required
                    placeholder="Correo electrónico"
                    value={form.email || ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="relative">
                    <input
                      type={showUserPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      placeholder="Contraseña (mín. 8 caracteres)"
                      value={form.password || ''}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-300 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowUserPassword((prev) => !prev)}
                      aria-label={showUserPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showUserPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </>
              )}
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="Teléfono (10 dígitos, opcional)"
                value={form.phone || ''}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div>
                <select
                  value={form.role || 'TECNICO'}
                  disabled={isEditingSelf}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                >
                  <option value="SUPERADMIN">SuperAdmin</option>
                  <option value="TECNICO">Técnico</option>
                  <option value="REPORTANTE">Reportante</option>
                </select>
                {isEditingSelf && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    No puedes modificar tus propios permisos de SuperAdmin.
                  </p>
                )}
              </div>
            </>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Guardar cambios' : 'Agregar'}
          </button>
        </form>

        {/* Tabla / Lista */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Cargando catálogo...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No hay registros todavía.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {tab === 'priorities' && (
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.color_hex }}
                        />
                      )}
                      <p
                        className={`font-semibold text-sm truncate ${
                          item.is_active ? 'text-slate-900' : 'text-slate-400 line-through'
                        }`}
                      >
                        {item.name || item.full_name}
                      </p>
                      {item.scope_type && <ScopeBadge scope={item.scope_type} />}
                      {item.role && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          {item.role}
                        </span>
                      )}
                      {tab === 'users' && item.id === currentUser?.id && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-900 text-white">
                          Tú
                        </span>
                      )}
                      {!item.is_active && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-500">
                          Inactivo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {tab === 'zones' && (item.location_detail || 'Sin detalle adicional')}
                      {tab === 'categories' && (item.description || 'Sin descripción')}
                      {tab === 'priorities' && `Nivel ${item.level_order} • SLA ${item.sla_hours} horas`}
                      {tab === 'users' && `${item.email}${item.phone ? ` • ${item.phone}` : ''}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => startEdit(item)}
                      title="Editar"
                      className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleActive(item)}
                      disabled={tab === 'users' && item.id === currentUser?.id}
                      title={
                        tab === 'users' && item.id === currentUser?.id
                          ? 'No puedes desactivar tu propia cuenta'
                          : item.is_active
                            ? 'Desactivar'
                            : 'Activar'
                      }
                      className={`p-2 rounded-lg ${
                        tab === 'users' && item.id === currentUser?.id
                          ? 'text-slate-300 cursor-not-allowed'
                          : item.is_active
                            ? 'text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer'
                            : 'text-emerald-600 hover:bg-emerald-50 cursor-pointer'
                      }`}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
