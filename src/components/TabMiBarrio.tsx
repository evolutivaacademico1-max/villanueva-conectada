import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  Droplets,
  Lightbulb,
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Plus,
  Send,
  ThumbsUp,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  CitizenUser,
  CivicReport,
  CommentTargetType,
  CommunityComment,
  ReportCategory,
  ReportStatus,
  TrafficAlert,
} from '../types';
import { VILLA_NUEVA_ZONES, ZONE_COORDINATES } from '../data/villaNuevaSeed';
import { buildWhatsAppUrl } from '../services/database';
import { CommentThread } from './CommentThread';
import { RippleButton } from './InteractiveUI';

interface TabMiBarrioProps {
  reports: CivicReport[];
  trafficAlerts: TrafficAlert[];
  comments: CommunityComment[];
  currentUser: CitizenUser | null;
  onAddReport: (report: {
    category: ReportCategory;
    zone: string;
    description: string;
    coords: string;
  }) => Promise<void>;
  onSupportReport: (id: string) => Promise<void>;
  onCycleReportStatus: (id: string) => Promise<void>;
  onAddTrafficAlert: (alert: {
    corridor: string;
    severity: TrafficAlert['severity'];
    summary: string;
    alternateRoute: string;
  }) => Promise<void>;
  onAddComment: (targetType: CommentTargetType, targetId: string, text: string) => Promise<void>;
  onRequireAuth: (prompt: string) => void;
}

const CATEGORIES: ReportCategory[] = [
  'Bache',
  'Fuga de agua',
  'Lámpara quemada',
  'Basura',
  'Semáforo / Señalización',
];

const STATUS_FILTERS: ('Todos' | ReportStatus)[] = ['Todos', 'Recibido', 'En proceso', 'Resuelto'];

export const TabMiBarrio: React.FC<TabMiBarrioProps> = ({
  reports,
  trafficAlerts,
  comments,
  currentUser,
  onAddReport,
  onSupportReport,
  onCycleReportStatus,
  onAddTrafficAlert,
  onAddComment,
  onRequireAuth,
}) => {
  const [category, setCategory] = useState<ReportCategory>('Bache');
  const [zone, setZone] = useState<string>(currentUser?.zone ?? VILLA_NUEVA_ZONES[0]);
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState('');
  const [scanningGps, setScanningGps] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'Todos' | ReportStatus>('Todos');
  const [zoneSearch, setZoneSearch] = useState('');

  const [showTrafficForm, setShowTrafficForm] = useState(false);
  const [corridor, setCorridor] = useState('Cuesta de Villalobos (CA-9 Sur)');
  const [severity, setSeverity] = useState<TrafficAlert['severity']>('Moderado');
  const [trafficSummary, setTrafficSummary] = useState('');
  const [alternateRoute, setAlternateRoute] = useState('');

  useEffect(() => {
    if (currentUser?.zone) {
      setZone(currentUser.zone);
    }
  }, [currentUser?.zone]);

  const handleCaptureGps = () => {
    setScanningGps(true);
    window.setTimeout(() => {
      const base = ZONE_COORDINATES[zone] ?? { lat: 14.5269, lng: -90.5875 };
      const jitterLat = (base.lat + (Math.random() - 0.5) * 0.0025).toFixed(4);
      const jitterLng = Math.abs(base.lng + (Math.random() - 0.5) * 0.0025).toFixed(4);
      setCoords(`${jitterLat}° N, ${jitterLng}° W`);
      setScanningGps(false);
    }, 850);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Inicia sesión o regístrate en Acceso Vecinal para publicar reportes (+20 pts).');
      return;
    }
    if (!description.trim()) return;
    const base = ZONE_COORDINATES[zone] ?? { lat: 14.5269, lng: -90.5875 };
    const finalCoords =
      coords || `${base.lat.toFixed(4)}° N, ${Math.abs(base.lng).toFixed(4)}° W`;

    await onAddReport({
      category,
      zone,
      description: description.trim(),
      coords: finalCoords,
    });
    setDescription('');
    setCoords('');
  };

  const handleSubmitTraffic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Inicia sesión o regístrate para publicar alertas viales (+15 pts).');
      return;
    }
    if (!trafficSummary.trim()) return;
    await onAddTrafficAlert({
      corridor,
      severity,
      summary: trafficSummary.trim(),
      alternateRoute:
        alternateRoute.trim() || 'Consultar vías alternas por Bulevar El Frutal o San José.',
    });
    setTrafficSummary('');
    setAlternateRoute('');
    setShowTrafficForm(false);
  };

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesStatus = statusFilter === 'Todos' || r.status === statusFilter;
      const q = zoneSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.zone.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [reports, statusFilter, zoneSearch]);

  const getCategoryIcon = (cat: ReportCategory) => {
    switch (cat) {
      case 'Fuga de agua':
        return <Droplets className="h-4 w-4 text-[#0055FF] dark:text-[#00E5FF]" />;
      case 'Lámpara quemada':
        return <Lightbulb className="h-4 w-4 text-amber-500" />;
      case 'Basura':
        return <Trash2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
      case 'Semáforo / Señalización':
        return <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
      default:
        return <Wrench className="h-4 w-4 text-[#0055FF] dark:text-[#00E5FF]" />;
    }
  };

  const getStatusIndicator = (status: ReportStatus) => {
    if (status === 'Resuelto') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Resuelto
        </span>
      );
    }
    if (status === 'En proceso') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
          <Clock className="h-3.5 w-3.5" />
          En proceso
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <AlertTriangle className="h-3.5 w-3.5" />
        Recibido
      </span>
    );
  };

  return (
    <div className="space-y-8 tab-enter w-full max-w-full box-border min-w-0">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
            Gestión Territorial y Movilidad
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Mi Comunidad en Tiempo Real
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md">
          Reporta incidencias georreferenciadas en Villa Nueva, comenta avances con tus vecinos y
          consulta alertas viales. Cada reporte suma +20 Puntos Resuelve.
        </p>
      </div>

      {/* Main Split: 1 column < 1100px, 2 columns >= 1100px */}
      <div className="grid grid-cols-1 min-[1100px]:grid-cols-12 gap-6 items-start w-full">
        {/* Report Form */}
        <section className="min-[1100px]:col-span-5 w-full min-w-0 box-border glass-elevated rounded-3xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Nuevo Reporte Ciudadano
            </h3>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              +20 pts
            </span>
          </div>

          <form onSubmit={handleSubmitReport} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tipo de incidencia
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-left transition-colors min-h-[44px] cursor-pointer border min-w-0 ${
                        active
                          ? 'bg-[#0055FF] text-white border-[#0055FF] shadow-sm'
                          : 'bg-white/70 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-[#0055FF]/40'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Zona de Villa Nueva
              </label>
              <div className="relative">
                <MapPin className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Ubicación GPS (Radar Smart City)
              </label>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 p-3">
                <div className="relative h-11 w-11 rounded-full bg-[#0055FF]/10 dark:bg-cyan-400/15 flex items-center justify-center shrink-0 overflow-hidden">
                  <Compass
                    className={`h-5 w-5 text-[#0055FF] dark:text-[#00E5FF] ${
                      scanningGps ? 'radar-sweep' : ''
                    }`}
                  />
                  {scanningGps && (
                    <span className="absolute inset-0 rounded-full border-2 border-cyan-400/60 vc-radar-ring" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono-tabular text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {scanningGps
                      ? 'Triangulando señal GPS...'
                      : coords || 'Sin coordenadas capturadas'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                    {coords ? `Precisión 6 m · ${zone}` : 'Presiona capturar para fijar punto'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  disabled={scanningGps}
                  className="w-full sm:w-auto rounded-xl bg-slate-900 dark:bg-cyan-400/20 text-white dark:text-[#00E5FF] px-3 py-2 text-xs font-semibold hover:bg-slate-800 transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {scanningGps ? 'Buscando...' : 'Capturar GPS'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Descripción exacta y referencia
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. Bache frente a escuela o esquina de la 3a calle..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
              />
            </div>

            <RippleButton
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0033CC] to-[#0055FF] hover:from-[#002699] hover:to-[#0044EE] text-white px-5 py-3 text-sm font-semibold shadow-md min-h-[48px]"
            >
              {currentUser ? <Send className="h-4 w-4 shrink-0" /> : <Lock className="h-4 w-4 shrink-0" />}
              <span>{currentUser ? 'Enviar reporte ciudadano' : 'Inicia sesión para reportar'}</span>
            </RippleButton>
          </form>
        </section>

        {/* Real-time Reports Wall */}
        <section className="min-[1100px]:col-span-7 w-full min-w-0 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full sm:w-auto">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white dark:bg-[#0055FF] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={zoneSearch}
              onChange={(e) => setZoneSearch(e.target.value)}
              placeholder="Filtrar por zona, autor o tema..."
              className="w-full sm:w-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF] min-h-[44px]"
            />
          </div>

          {filteredReports.length === 0 ? (
            <div className="glass-surface rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No hay reportes que coincidan con este filtro
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Prueba seleccionando «Todos» o limpia el buscador de zona.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5 w-full">
              {filteredReports.map((rep) => {
                const alreadySupported =
                  !!currentUser && rep.supportedByUserIds?.includes(currentUser.id);
                const whatsappHref =
                  rep.allowWhatsApp && rep.authorPhone
                    ? buildWhatsAppUrl(
                        rep.authorPhone,
                        `Hola ${rep.author}, vi tu reporte de ${rep.category} en ${rep.zone} en Villanueva Conectada.`
                      )
                    : null;

                return (
                  <article
                    key={rep.id}
                    className="w-full max-w-full box-border glass-surface smart-card rounded-2xl p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {getCategoryIcon(rep.category)}
                        <h4 className="font-display text-base font-bold text-slate-900 dark:text-white break-words">
                          {rep.category}
                        </h4>
                      </div>
                      {getStatusIndicator(rep.status)}
                    </div>

                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                      {rep.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {rep.zone}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rep.createdAt}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular break-all">{rep.coords}</span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-semibold">{rep.author}</span>
                        <span className="text-slate-400"> · {rep.authorZone}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-xs font-semibold min-h-[38px] whitespace-nowrap transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Escribir al Vecino
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => onCycleReportStatus(rep.id)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[38px] cursor-pointer whitespace-nowrap"
                          title="Actualizar estado de seguimiento"
                        >
                          Avanzar estado
                        </button>

                        <RippleButton
                          type="button"
                          onClick={() => {
                            if (!currentUser) {
                              onRequireAuth(
                                'Inicia sesión para apoyar reportes vecinales y sumar +5 pts.'
                              );
                              return;
                            }
                            onSupportReport(rep.id);
                          }}
                          disabled={alreadySupported}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold min-h-[38px] whitespace-nowrap ${
                            alreadySupported
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 cursor-default'
                              : 'bg-[#0055FF]/10 dark:bg-cyan-400/15 text-[#0055FF] dark:text-[#00E5FF] hover:bg-[#0055FF]/20'
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span className="tabular-nums">{rep.supports}</span>
                          <span>{alreadySupported ? 'Apoyado' : 'Apoyar'}</span>
                        </RippleButton>
                      </div>
                    </div>

                    <CommentThread
                      targetType="report"
                      targetId={rep.id}
                      comments={comments}
                      currentUser={currentUser}
                      onAddComment={onAddComment}
                      onRequireAuth={onRequireAuth}
                    />
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Community Traffic Alerts & Alternate Routes */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Car className="h-5 w-5 text-[#0055FF] dark:text-[#00E5FF]" />
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Alertas Viales y Rutas Alternas
            </h3>
          </div>
          <RippleButton
            type="button"
            onClick={() => {
              if (!currentUser) {
                onRequireAuth('Inicia sesión para publicar alertas viales (+15 pts).');
                return;
              }
              setShowTrafficForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 min-h-[44px]"
          >
            <Plus className="h-4 w-4" />
            {showTrafficForm ? 'Cerrar formulario' : 'Reportar estado vial (+15 pts)'}
          </RippleButton>
        </div>

        {showTrafficForm && (
          <form
            onSubmit={handleSubmitTraffic}
            className="glass-elevated rounded-2xl p-5 grid grid-cols-1 min-[1100px]:grid-cols-3 gap-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Corredor vial
              </label>
              <select
                value={corridor}
                onChange={(e) => setCorridor(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
              >
                <option value="Cuesta de Villalobos (CA-9 Sur)">Cuesta de Villalobos (CA-9 Sur)</option>
                <option value="Bulevar El Frutal">Bulevar El Frutal</option>
                <option value="Puente Tubac">Puente Tubac</option>
                <option value="Calzada Raúl Aguilar Batres">Calzada Raúl Aguilar Batres</option>
                <option value="Ingreso Bárcenas Km 21">Ingreso Bárcenas Km 21</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nivel de flujo
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as TrafficAlert['severity'])}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
              >
                <option value="Fluido">Fluido</option>
                <option value="Moderado">Moderado</option>
                <option value="Congestionado">Congestionado</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ruta alterna recomendada
              </label>
              <input
                type="text"
                value={alternateRoute}
                onChange={(e) => setAlternateRoute(e.target.value)}
                placeholder="Ej. Tomar Bulevar El Frutal"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
              />
            </div>
            <div className="min-[1100px]:col-span-2">
              <input
                type="text"
                required
                value={trafficSummary}
                onChange={(e) => setTrafficSummary(e.target.value)}
                placeholder="Describe brevemente la situación del tránsito..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
              />
            </div>
            <div>
              <RippleButton
                type="submit"
                className="w-full rounded-xl bg-[#0055FF] text-white py-2.5 text-sm font-semibold min-h-[44px]"
              >
                Publicar alerta vial
              </RippleButton>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 min-[1100px]:grid-cols-3 gap-4">
          {trafficAlerts.map((alert) => {
            const severityStyle =
              alert.severity === 'Congestionado'
                ? 'text-amber-700 dark:text-amber-400'
                : alert.severity === 'Moderado'
                ? 'text-[#0055FF] dark:text-[#00E5FF]'
                : 'text-emerald-700 dark:text-emerald-400';

            return (
              <article
                key={alert.id}
                className="glass-surface smart-card rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {alert.corridor}
                    </h4>
                    <span className={`text-xs font-bold whitespace-nowrap shrink-0 ${severityStyle}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {alert.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-1">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Navigation className="h-3.5 w-3.5 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
                    <span>{alert.alternateRoute}</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {alert.updatedAt}
                    {alert.authorName ? ` · ${alert.authorName}` : ''}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
