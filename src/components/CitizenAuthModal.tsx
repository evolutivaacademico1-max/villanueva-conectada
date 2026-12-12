import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  KeyRound,
  LogOut,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { CitizenUser } from '../types';
import { VILLA_NUEVA_ZONES } from '../data/villaNuevaSeed';
import { getCitizenLevel } from '../utils/storage';
import {
  CloudSyncError,
  getDatabaseMode,
  loginCitizen,
  registerCitizen,
  updateCitizenProfile,
} from '../services/database';
import { RippleButton } from './InteractiveUI';
import { MuniCrestContainer, VillanuevaLogoSVG } from './BrandIdentity';

interface CitizenAuthPanelProps {
  onAuthSuccess: (
    user: CitizenUser,
    isNewRegistration: boolean,
    cloudError?: CloudSyncError,
    cloudSyncPromise?: Promise<CloudSyncError | undefined>
  ) => void;
}

export const CitizenAuthGate: React.FC<CitizenAuthPanelProps> = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [zone, setZone] = useState<string>(VILLA_NUEVA_ZONES[0]);
  const [pin, setPin] = useState('');
  const [allowWhatsApp, setAllowWhatsApp] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const dbMode = getDatabaseMode();

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 8));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { user: created, cloudError, cloudSyncPromise } = await registerCitizen({
        name,
        phone: phoneDigits,
        zone,
        pin,
        allowWhatsApp,
      });
      onAuthSuccess(created, true, cloudError, cloudSyncPromise);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos completar tu registro.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { user, cloudError } = await loginCitizen(phoneDigits, pin);
      onAuthSuccess(user, false, cloudError);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-10 box-border flex items-center justify-center">
      <div className="w-full grid grid-cols-1 min-[1100px]:grid-cols-12 gap-6 min-[1100px]:gap-8 items-center">
        {/* Left: Futuristic Civic Alliance Welcome */}
        <section className="min-[1100px]:col-span-6 w-full min-w-0 space-y-5 text-center min-[1100px]:text-left">
          <div className="inline-flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 rounded-2xl glass-surface px-3.5 sm:px-4 py-2.5 max-w-full">
            <VillanuevaLogoSVG size={36} animated className="shrink-0" />
            <span className="text-[#0055FF] dark:text-[#00E5FF] font-bold text-sm">+</span>
            <MuniCrestContainer size="sm" className="h-9 w-9 sm:h-10 sm:w-10 shrink-0" />
            <div className="text-left min-w-0">
              <p className="font-display text-xs font-bold text-slate-900 dark:text-white leading-tight">
                Villanueva Conectada
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Municipalidad de Villa Nueva
              </p>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
            Acceso Exclusivo para Vecinos de Villa Nueva
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mx-auto min-[1100px]:mx-0">
            Para proteger la comunidad y habilitar publicaciones, comentarios en tiempo real y
            contacto vecinal, regístrate con tu nombre, número de teléfono de Guatemala y tu zona
            de Villa Nueva.
          </p>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-md mx-auto min-[1100px]:mx-0 pt-2">
            <div className="glass-surface rounded-2xl p-2.5 sm:p-3 text-center min-w-0">
              <p className="font-display text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                +50 pts
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Bienvenida</p>
            </div>
            <div className="glass-surface rounded-2xl p-2.5 sm:p-3 text-center min-w-0">
              <p className="font-display text-base sm:text-lg font-extrabold text-[#0055FF] dark:text-[#00E5FF] tabular-nums">
                4
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Módulos vivos</p>
            </div>
            <div className="glass-surface rounded-2xl p-2.5 sm:p-3 text-center min-w-0">
              <p className="font-display text-base sm:text-lg font-extrabold text-amber-600 dark:text-amber-400">
                100%
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Verificado</p>
            </div>
          </div>
        </section>

        {/* Right: Registration / Login Card */}
        <section className="min-[1100px]:col-span-6 w-full min-w-0 box-border glass-elevated rounded-3xl p-5 sm:p-7 text-slate-900 dark:text-white">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
                Acceso Vecinal Obligatorio
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold">
                {mode === 'register' ? 'Crear cuenta ciudadana' : 'Ingresar a mi cuenta'}
              </h2>
            </div>
            <ShieldCheck className="h-6 w-6 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[11px] sm:text-xs font-semibold transition-colors min-h-[42px] cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#0055FF] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Registrarme (+50 pts)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[11px] sm:text-xs font-semibold transition-colors min-h-[42px] cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#0055FF] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Iniciar sesión</span>
            </button>
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              {error}
            </p>
          )}

          {mode === 'register' ? (
            <form onSubmit={handleRegister} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. María Fernanda López"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Teléfono de Guatemala (8 dígitos)
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 focus-within:ring-2 focus-within:ring-[#0055FF] dark:focus-within:ring-[#00E5FF] overflow-hidden">
                  <span className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    <Phone className="h-3.5 w-3.5 text-[#0055FF] dark:text-[#00E5FF]" />
                    +502
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={8}
                    required
                    value={phoneDigits}
                    onChange={handlePhoneChange}
                    placeholder="Ej. 55123456"
                    className="w-full bg-transparent px-3 py-2.5 text-sm font-mono-tabular text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {phoneDigits.length}/8 dígitos ingresados
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Zona / Colonia
                  </label>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                  >
                    {VILLA_NUEVA_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    PIN de seguridad (4 dígitos)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    pattern="\d{4}"
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4 dígitos"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 font-mono-tabular tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowWhatsApp}
                  onChange={(e) => setAllowWhatsApp(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0055FF]"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Permitir contacto directo por <strong>WhatsApp</strong> en mis publicaciones
                  (puedes cambiarlo luego en tu perfil).
                </span>
              </label>

              <RippleButton
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0033CC] to-[#0055FF] text-white py-3 text-sm font-semibold min-h-[48px]"
              >
                <Check className="h-4 w-4" />
                {busy ? 'Creando cuenta...' : 'Registrarme y entrar (+50 pts)'}
              </RippleButton>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Teléfono registrado (8 dígitos)
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 focus-within:ring-2 focus-within:ring-[#0055FF] dark:focus-within:ring-[#00E5FF] overflow-hidden">
                  <span className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    <Phone className="h-3.5 w-3.5 text-[#0055FF] dark:text-[#00E5FF]" />
                    +502
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={8}
                    required
                    value={phoneDigits}
                    onChange={handlePhoneChange}
                    placeholder="Ej. 55123456"
                    className="w-full bg-transparent px-3 py-2.5 text-sm font-mono-tabular text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  PIN de 4 dígitos
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4 dígitos"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 font-mono-tabular tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                />
              </div>

              <RippleButton
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0055FF] hover:bg-[#0033CC] text-white py-3 text-sm font-semibold min-h-[48px]"
              >
                <ShieldCheck className="h-4 w-4" />
                {busy ? 'Verificando...' : 'Ingresar a Villanueva Conectada'}
              </RippleButton>
            </form>
          )}

          <p className="mt-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
            {dbMode === 'firebase'
              ? 'Sincronización multiusuario activa con Firebase Firestore.'
              : 'Modo Demo Local activo: tu cuenta se guarda de forma segura en este navegador.'}
          </p>
        </section>
      </div>
    </div>
  );
};

interface CitizenProfileModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: CitizenUser;
  onProfileUpdated: (
    name: string,
    zone: string,
    updatedUser?: CitizenUser | null,
    cloudError?: CloudSyncError
  ) => void;
  onLogout: () => void;
  onResetDemo: () => void;
}

export const CitizenProfileModal: React.FC<CitizenProfileModalProps> = ({
  open,
  onClose,
  currentUser,
  onProfileUpdated,
  onLogout,
  onResetDemo,
}) => {
  const [editName, setEditName] = useState(currentUser.name);
  const [editPhoneDigits, setEditPhoneDigits] = useState(currentUser.phone);
  const [editZone, setEditZone] = useState(currentUser.zone);
  const [editAllowWhatsApp, setEditAllowWhatsApp] = useState(currentUser.allowWhatsApp);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError(null);
    setEditName(currentUser.name);
    setEditPhoneDigits(currentUser.phone);
    setEditZone(currentUser.zone);
    setEditAllowWhatsApp(currentUser.allowWhatsApp);
  }, [currentUser, open]);

  if (!open) return null;

  const dbMode = getDatabaseMode();
  const level = getCitizenLevel(currentUser.lifetimePoints);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { updatedUser, cloudError } = await updateCitizenProfile(currentUser.id, {
        name: editName,
        phone: editPhoneDigits,
        zone: editZone,
        allowWhatsApp: editAllowWhatsApp,
      });
      onProfileUpdated(editName.trim(), editZone, updatedUser, cloudError);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar tu perfil.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="glass-elevated w-full max-w-md rounded-3xl p-6 text-slate-900 dark:text-white max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#0055FF]/10 dark:bg-cyan-400/15 text-[#0055FF] dark:text-[#00E5FF] flex items-center justify-center">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 id="profile-modal-title" className="font-display text-lg font-bold">
                Mi Perfil Vecinal
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {level.title} · <span className="tabular-nums">{currentUser.lifetimePoints}</span> pts acumulados
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar perfil"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-gradient-to-r from-[#0033CC] to-[#0055FF] text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-amber-300" />
            <div>
              <p className="text-xs text-cyan-200">Saldo Puntos Resuelve</p>
              <p className="font-display text-xl font-extrabold tabular-nums">
                {currentUser.points} pts
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-cyan-100">
            {dbMode === 'firebase' ? 'Nube Firestore' : 'Modo Demo Local'}
          </span>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
            {error}
          </p>
        )}

        <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nombre completo
            </label>
            <input
              type="text"
              required
              maxLength={60}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Teléfono Guatemala (8 dígitos)
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 overflow-hidden">
              <span className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                <Phone className="h-3.5 w-3.5 text-[#0055FF] dark:text-[#00E5FF]" />
                +502
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={8}
                required
                value={editPhoneDigits}
                onChange={(e) =>
                  setEditPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 8))
                }
                placeholder="Ej. 55123456"
                className="w-full bg-transparent px-3 py-2.5 text-sm font-mono-tabular text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Zona o colonia
            </label>
            <div className="relative">
              <MapPin className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={editZone}
                onChange={(e) => setEditZone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
              >
                {VILLA_NUEVA_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={editAllowWhatsApp}
              onChange={(e) => setEditAllowWhatsApp(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#0055FF]"
            />
            <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Mostrar botón de <strong>WhatsApp</strong> en mis publicaciones. Si lo desactivas,
              solo recibirás respuestas en los comentarios de la app.
            </span>
          </label>

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50/70 dark:bg-red-950/30 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 min-h-[44px] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar Sesión
            </button>

            <RippleButton
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#0055FF] hover:bg-[#0033CC] text-white px-5 py-2.5 text-sm font-semibold min-h-[44px]"
            >
              {busy ? 'Guardando...' : 'Guardar cambios'}
            </RippleButton>
          </div>
        </form>

        {dbMode === 'local' && (
          <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex justify-center">
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer min-h-[36px]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar datos de demostración
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
