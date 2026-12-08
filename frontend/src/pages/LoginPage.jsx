import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  WifiOff,
  Loader2,
  CheckCircle2,
  XCircle,
  Circle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNetworkAndPWA } from '../hooks/useNetworkAndPWA';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasswordChecks(password) {
  return [
    { id: 'len', label: 'Mínimo 8 caracteres', ok: password.length >= 8 },
    { id: 'upper', label: 'Al menos una letra mayúscula (A-Z)', ok: /[A-Z]/.test(password) },
    { id: 'num', label: 'Al menos un número (0-9)', ok: /[0-9]/.test(password) },
  ];
}

function validateFields(mode, form) {
  const errors = {};

  if (mode === 'register') {
    const name = form.full_name.trim();
    if (!name) errors.full_name = 'Ingresa tu nombre completo';
    else if (name.length < 3) errors.full_name = 'Debe tener al menos 3 caracteres';

    if (form.phone && form.phone.length !== 10) {
      errors.phone = 'El teléfono debe tener exactamente 10 dígitos';
    }
  }

  const email = form.email.trim();
  if (!email) errors.email = 'Ingresa tu correo electrónico';
  else if (!EMAIL_REGEX.test(email)) errors.email = 'Ingresa un correo electrónico válido';

  if (!form.password) {
    errors.password = 'Ingresa tu contraseña';
  } else if (mode === 'register') {
    const failed = getPasswordChecks(form.password).filter((c) => !c.ok);
    if (failed.length > 0) {
      errors.password = 'La contraseña aún no cumple todos los requisitos';
    }
  }

  return errors;
}

export default function LoginPage() {
  const { login, register } = useAuth();
  const { isOnline } = useNetworkAndPWA();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone: '' });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fieldErrors = validateFields(mode, form);
  const passwordChecks = getPasswordChecks(form.password);

  function switchMode(nextMode) {
    setMode(nextMode);
    setServerError('');
    setTouched({});
    setSubmitted(false);
  }

  function handleChange(field, value) {
    setServerError('');
    if (field === 'phone') {
      // Solo dígitos y máximo 10 caracteres
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setForm((prev) => ({ ...prev, phone: digitsOnly }));
      setTouched((prev) => ({ ...prev, phone: true }));
      return;
    }
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function markTouched(field) {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }

  function showError(field) {
    return (touched[field] || submitted) && fieldErrors[field];
  }

  function inputClass(field) {
    const hasErr = Boolean(showError(field));
    return `w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-colors ${
      hasErr
        ? 'border-red-400 bg-red-50/40 focus:ring-red-400'
        : 'border-slate-300 focus:ring-blue-500'
    }`;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setServerError('');

    if (Object.keys(fieldErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form.email.trim(), form.password);
      } else {
        await register({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone || null,
        });
      }
      navigate('/');
    } catch (err) {
      setServerError(err.message || 'No se pudo completar la operación');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4">
      {!isOnline && (
        <div className="mb-4 max-w-md w-full bg-amber-400 text-slate-950 rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          Sin conexión a internet. Necesitas conexión para iniciar sesión o registrarte.
        </div>
      )}

      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">ReportaFix</h1>
            <p className="text-xs text-slate-500">Gestión de Incidencias Escolares y Comunitarias</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Crear cuenta
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre completo
                </label>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(e) => handleChange('full_name', e.target.value)}
                  onBlur={() => markTouched('full_name')}
                  placeholder="Ej. María González"
                  className={inputClass('full_name')}
                />
                {showError('full_name') && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.full_name}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Teléfono (opcional)
                  </label>
                  {form.phone.length > 0 && (
                    <span
                      className={`text-[11px] font-medium ${
                        form.phone.length === 10 ? 'text-emerald-600' : 'text-slate-500'
                      }`}
                    >
                      {form.phone.length}/10 dígitos
                    </span>
                  )}
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  onBlur={() => markTouched('phone')}
                  placeholder="10 dígitos (ej. 7771234567)"
                  className={inputClass('phone')}
                />
                {showError('phone') && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
                )}
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Correo electrónico
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => markTouched('email')}
              placeholder="correo@ejemplo.com"
              className={inputClass('email')}
            />
            {showError('email') && (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contraseña</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => {
                  handleChange('password', e.target.value);
                  if (!touched.password) markTouched('password');
                }}
                onBlur={() => markTouched('password')}
                placeholder="••••••••"
                className={`${inputClass('password')} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {mode === 'login' && showError('password') && (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>
            )}

            {mode === 'register' && (
              <ul className="mt-2 space-y-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                {passwordChecks.map((rule) => {
                  const active = form.password.length > 0 || submitted;
                  return (
                    <li
                      key={rule.id}
                      className={`flex items-center gap-2 text-xs transition-colors ${
                        rule.ok
                          ? 'text-emerald-700 font-medium'
                          : active
                            ? 'text-red-600'
                            : 'text-slate-500'
                      }`}
                    >
                      {rule.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : active ? (
                        <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span>{rule.label}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !isOnline}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'login' ? 'Entrar a la plataforma' : 'Registrarme'}
          </button>
        </form>
      </div>
    </div>
  );
}
