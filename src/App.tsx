import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Cpu,
  ExternalLink,
  HeartHandshake,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  Moon,
  QrCode,
  Store,
  Sun,
  User,
  X,
} from 'lucide-react';
import {
  AppTab,
  CitizenUser,
  CommentTargetType,
  CommunityStore,
  ReportCategory,
  RewardCoupon,
  TrafficAlert,
} from './types';
import {
  addComment,
  CloudSyncError,
  createBusiness,
  createPetPost,
  createReport,
  createSolidarityItem,
  createTrafficAlert,
  cycleReportStatus,
  getInitialStoreSnapshot,
  loadActiveUserId,
  loadSavedTheme,
  loadSessionUser,
  logRecycling,
  logoutCitizen,
  redeemReward,
  resetLocalDemoStore,
  saveActiveUserId,
  saveSessionUser,
  saveThemePreference,
  subscribeCommunityStore,
  supportReport,
  toggleSolidarityClaim,
} from './services/database';
import { MuniCrestContainer, VillanuevaLogoSVG } from './components/BrandIdentity';
import {
  AnimatedCounter,
  ConfettiBurst,
  FeedShimmer,
  ToastMessage,
  ToastStack,
} from './components/InteractiveUI';
import {
  AllianceModal,
  MUNDO_VIRTUAL_URL,
  PWAInstallButton,
  QRShareModal,
  SplashScreen,
} from './components/SplashAndModals';
import { CitizenAuthGate, CitizenProfileModal } from './components/CitizenAuthModal';
import { TabMiBarrio } from './components/TabMiBarrio';
import { TabMercadoLocal } from './components/TabMercadoLocal';
import { TabAyudaMutua } from './components/TabAyudaMutua';
import { TabEcoPuntos } from './components/TabEcoPuntos';
import { useOnlineStatus } from './hooks/usePWA';

const TABS: { id: AppTab; label: string; icon: typeof MapPin }[] = [
  { id: 'barrio', label: 'Mi Comunidad', icon: MapPin },
  { id: 'mercado', label: 'Mercado Local', icon: Store },
  { id: 'ayuda', label: 'Ayuda Mutua', icon: HeartHandshake },
  { id: 'eco', label: 'Eco y Puntos', icon: Leaf },
];

export default function App() {
  const [store, setStore] = useState<CommunityStore>(() => getInitialStoreSnapshot());
  const [activeUserId, setActiveUserId] = useState<string | null>(() => loadActiveUserId());
  const [sessionUser, setSessionUser] = useState<CitizenUser | null>(() => loadSessionUser());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadSavedTheme());

  const [activeTab, setActiveTab] = useState<AppTab>('barrio');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showAlliance, setShowAlliance] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confettiKey, setConfettiKey] = useState(0);
  const isOnline = useOnlineStatus();

  const pushToast = useCallback(
    (title: string, subtitle?: string, tone: ToastMessage['tone'] = 'cyan') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { id, title, subtitle, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const notifyIfCloudError = useCallback(
    (err?: CloudSyncError) => {
      if (!err) return;
      pushToast(`Error Firebase (${err.code})`, err.message, 'amber');
    },
    [pushToast]
  );

  // Real-time community store subscription (Firestore merged with LocalStorage)
  useEffect(() => {
    const unsubscribe = subscribeCommunityStore(
      (nextStore) => {
        setStore(nextStore);
      },
      (err) => {
        pushToast(`Error Firebase (${err.code})`, err.message, 'amber');
      }
    );
    return unsubscribe;
  }, [pushToast]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  const currentUser = useMemo(() => {
    if (!activeUserId) return null;
    return (
      store.users.find((u) => u.id === activeUserId) ??
      (sessionUser?.id === activeUserId ? sessionUser : null)
    );
  }, [store.users, activeUserId, sessionUser]);

  useEffect(() => {
    if (!activeUserId) return;
    const synced = store.users.find((u) => u.id === activeUserId);
    if (synced) {
      setSessionUser(synced);
      saveSessionUser(synced);
    }
  }, [store.users, activeUserId]);

  const handleDismissToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleTabChange = (tab: AppTab) => {
    setShowMobileMenu(false);
    if (tab === activeTab) return;
    setIsTransitioning(true);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setIsTransitioning(false), 160);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleOpenSponsor = () => {
    pushToast('Abriendo tienda oficial del patrocinador MundoVirtual...', undefined, 'cyan');
  };

  const handleAuthSuccess = (
    user: CitizenUser,
    isNewRegistration: boolean,
    cloudError?: CloudSyncError,
    cloudSyncPromise?: Promise<CloudSyncError | undefined>
  ) => {
    saveActiveUserId(user.id);
    saveSessionUser(user);
    setActiveUserId(user.id);
    setSessionUser(user);
    setStore((prev) => ({
      ...prev,
      users: [user, ...prev.users.filter((u) => u.id !== user.id)],
    }));
    setActiveTab('barrio');

    if (isNewRegistration) {
      setConfettiKey((k) => k + 1);
      pushToast(
        `¡Bienvenido, ${user.name}! +50 Puntos Resuelve`,
        `Cuenta activada en ${user.zone}`,
        'emerald'
      );
    } else {
      pushToast(
        `Hola de nuevo, ${user.name}`,
        `${user.points} Puntos Resuelve disponibles`,
        'cyan'
      );
    }

    notifyIfCloudError(cloudError);
    if (cloudSyncPromise) {
      void cloudSyncPromise.then(notifyIfCloudError);
    }
  };

  const handleLogout = () => {
    logoutCitizen();
    setActiveUserId(null);
    setSessionUser(null);
    setShowProfileModal(false);
    setShowMobileMenu(false);
    pushToast('Sesión cerrada', 'Ingresa nuevamente con tu teléfono y PIN', 'amber');
  };

  const handleResetDemo = () => {
    resetLocalDemoStore();
    setActiveUserId(null);
    setSessionUser(null);
    setShowProfileModal(false);
    setShowMobileMenu(false);
    pushToast('Datos de demostración restaurados', 'Base comunitaria lista', 'cyan');
  };

  // Action Handlers: Optimistic UI at millisecond 0 + background Firestore setDoc
  const handleAddReport = async (draft: {
    category: ReportCategory;
    zone: string;
    description: string;
    coords: string;
  }) => {
    if (!currentUser) return;
    const { report, updatedUser, syncPromise } = createReport(currentUser, draft);
    setSessionUser(updatedUser);
    setStore((prev) => ({
      ...prev,
      reports: [report, ...prev.reports.filter((r) => r.id !== report.id)],
      users: [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)],
    }));
    pushToast('Reporte enviado +20 Puntos Resuelve', `${draft.category} · ${draft.zone}`, 'cyan');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleSupportReport = async (reportId: string) => {
    if (!currentUser) return;
    const { supported, updatedUser, syncPromise } = supportReport(currentUser, reportId);
    if (!supported) return;

    if (updatedUser) setSessionUser(updatedUser);
    setStore((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              supports: r.supports + 1,
              supportedByUserIds: [...(r.supportedByUserIds ?? []), currentUser.id],
            }
          : r
      ),
      users: updatedUser
        ? [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)]
        : prev.users,
    }));
    pushToast('Apoyo registrado +5 Puntos Resuelve', 'Gracias por validar este reporte', 'emerald');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleCycleReportStatus = async (reportId: string) => {
    const { syncPromise } = cycleReportStatus(reportId);
    setStore((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => {
        if (r.id !== reportId) return r;
        const nextStatus =
          r.status === 'Recibido'
            ? 'En proceso'
            : r.status === 'En proceso'
            ? 'Resuelto'
            : 'Recibido';
        return { ...r, status: nextStatus };
      }),
    }));
    pushToast('Estado actualizado', 'Seguimiento municipal actualizado', 'cyan');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleAddTrafficAlert = async (draft: {
    corridor: string;
    severity: TrafficAlert['severity'];
    summary: string;
    alternateRoute: string;
  }) => {
    if (!currentUser) return;
    const { alert, updatedUser, syncPromise } = createTrafficAlert(currentUser, draft);
    setSessionUser(updatedUser);
    setStore((prev) => ({
      ...prev,
      trafficAlerts: [alert, ...prev.trafficAlerts.filter((a) => a.id !== alert.id)],
      users: [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)],
    }));
    pushToast('Alerta vial publicada +15 pts', draft.corridor, 'amber');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleAddBusiness = async (draft: Parameters<typeof createBusiness>[1]) => {
    if (!currentUser) return;
    const { business, updatedUser, syncPromise } = createBusiness(currentUser, draft);
    setSessionUser(updatedUser);
    setStore((prev) => ({
      ...prev,
      businesses: [business, ...prev.businesses.filter((b) => b.id !== business.id)],
      users: [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)],
    }));
    pushToast('Comercio publicado +20 Puntos Resuelve', draft.name, 'emerald');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleAddPet = async (draft: Parameters<typeof createPetPost>[1]) => {
    if (!currentUser) return;
    const { pet, updatedUser, syncPromise } = createPetPost(currentUser, draft);
    setSessionUser(updatedUser);
    setStore((prev) => ({
      ...prev,
      pets: [pet, ...prev.pets.filter((p) => p.id !== pet.id)],
      users: [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)],
    }));
    pushToast('Publicado en Huellitas +30 pts', `${draft.type} · ${draft.petName}`, 'amber');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleAddSolidarity = async (draft: Parameters<typeof createSolidarityItem>[1]) => {
    if (!currentUser) return;
    const { item, updatedUser, syncPromise } = createSolidarityItem(currentUser, draft);
    setSessionUser(updatedUser);
    setStore((prev) => ({
      ...prev,
      solidarity: [item, ...prev.solidarity.filter((s) => s.id !== item.id)],
      users: [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)],
    }));
    pushToast('Ayuda publicada +30 Puntos Resuelve', draft.title, 'emerald');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleToggleSolidarityClaim = async (itemId: string) => {
    const { syncPromise } = toggleSolidarityClaim(itemId);
    setStore((prev) => ({
      ...prev,
      solidarity: prev.solidarity.map((item) =>
        item.id === itemId ? { ...item, claimed: !item.claimed } : item
      ),
    }));
    void syncPromise.then(notifyIfCloudError);
  };

  const handleAddComment = async (
    targetType: CommentTargetType,
    targetId: string,
    text: string
  ) => {
    if (!currentUser) return;
    const { comment, updatedUser, syncPromise } = addComment(currentUser, targetType, targetId, text);
    if (!comment) return;

    if (updatedUser) setSessionUser(updatedUser);
    setStore((prev) => ({
      ...prev,
      comments: [...prev.comments.filter((c) => c.id !== comment.id), comment],
      users: updatedUser
        ? [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)]
        : prev.users,
    }));
    pushToast('Comentario publicado +5 Puntos Resuelve', 'Gracias por apoyar a tus vecinos', 'emerald');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleLogRecycling = async (ecoPointId: string, material: string, kg: number) => {
    if (!currentUser) return;
    const { earned, updatedUser, syncPromise } = logRecycling(currentUser, ecoPointId, material, kg);
    setSessionUser(updatedUser);
    setStore((prev) => ({
      ...prev,
      ecoPoints: prev.ecoPoints.map((e) =>
        e.id === ecoPointId ? { ...e, totalKgCollected: e.totalKgCollected + kg } : e
      ),
      users: [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)],
    }));
    setConfettiKey((k) => k + 1);
    pushToast(`¡Reciclaje validado +${earned} pts!`, `${kg} kg de ${material} registrados`, 'emerald');
    void syncPromise.then(notifyIfCloudError);
  };

  const handleRedeemCoupon = async (reward: RewardCoupon) => {
    if (!currentUser) return;
    try {
      const { code, updatedUser, syncPromise } = redeemReward(currentUser, reward);
      setSessionUser(updatedUser);
      setStore((prev) => ({
        ...prev,
        users: [updatedUser, ...prev.users.filter((u) => u.id !== updatedUser.id)],
      }));
      setConfettiKey((k) => k + 1);
      pushToast('¡Cupón desbloqueado!', `${reward.title} · Código ${code}`, 'emerald');
      void syncPromise.then(notifyIfCloudError);
    } catch (err) {
      pushToast(
        'No se pudo canjear el cupón',
        err instanceof Error ? err.message : undefined,
        'amber'
      );
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip box-border flex flex-col smart-grid-bg text-slate-900 dark:text-slate-100">
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
      <ConfettiBurst triggerKey={confettiKey} />
      <ToastStack toasts={toasts} onDismiss={handleDismissToast} />

      {/* Top Responsive Header */}
      <header className="sticky top-0 z-30 w-full max-w-full glass-surface border-b border-slate-200/80 dark:border-cyan-500/20">
        <div className="w-full max-w-[1640px] mx-auto h-14 sm:h-16 px-2.5 sm:px-5 xl:px-6 flex items-center justify-between gap-2 md:gap-4 xl:gap-6">
          {/* Zone 1: Brand + Official Crest Badge (strict shrink-0 from md+ with right margin) */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink md:shrink-0 md:mr-3 lg:mr-4 xl:mr-6">
            <VillanuevaLogoSVG size={26} animated className="shrink-0 xl:w-7 xl:h-7" />
            <span className="font-display text-xs sm:text-sm xl:text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate md:overflow-visible md:whitespace-nowrap">
              Villanueva Conectada
            </span>
            <button
              type="button"
              onClick={() => setShowAlliance(true)}
              title="Ver Alianza con Municipalidad de Villa Nueva y MundoVirtual"
              aria-label="Alianza Ciudadana con Municipalidad de Villa Nueva"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl p-1 xl:pr-2.5 bg-[#0033CC]/10 dark:bg-cyan-400/10 hover:bg-[#0033CC]/15 transition-colors cursor-pointer shrink-0"
            >
              <MuniCrestContainer size="sm" className="h-6 w-6 xl:h-7 xl:w-7 rounded-lg shrink-0" />
              <span className="hidden xl:inline text-xs font-semibold text-[#0033CC] dark:text-[#00E5FF] whitespace-nowrap">
                Alianza Muni
              </span>
            </button>
          </div>

          {/* Zone 2: Desktop Single-Row Navigation (>= 1024px ONLY, hidden below lg) */}
          {currentUser && (
            <nav
              className="hidden lg:flex items-center gap-2.5 xl:gap-5 shrink-0"
              aria-label="Navegación principal"
            >
              {TABS.map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleTabChange(t.id)}
                    className={`inline-flex items-center h-16 border-b-2 text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#0055FF] dark:border-[#00E5FF] text-[#0055FF] dark:text-[#00E5FF]'
                        : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Sponsor + Points + Responsive Utility Actions */}
          <div className="flex items-center gap-1 xl:gap-1.5 shrink-0">
            {/* Official Sponsor Button: MundoVirtual */}
            <a
              href={MUNDO_VIRTUAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleOpenSponsor}
              title="Visitar tienda oficial del patrocinador MundoVirtual"
              className="inline-flex items-center gap-1 xl:gap-1.5 rounded-xl border border-cyan-400/60 dark:border-[#00E5FF]/55 bg-cyan-50/80 dark:bg-slate-900/85 px-2 xl:px-2.5 h-8 xl:h-9 shadow-[0_0_12px_rgba(0,229,255,0.2)] hover:shadow-[0_0_16px_rgba(0,229,255,0.34)] transition-all whitespace-nowrap shrink-0"
            >
              <Cpu className="h-3.5 w-3.5 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
              <span className="text-[11px] xl:text-xs font-bold text-slate-900 dark:text-white">
                MundoVirtual
              </span>
              <span className="hidden min-[380px]:inline rounded-md bg-[#0055FF]/10 dark:bg-[#00E5FF]/15 border border-cyan-500/35 px-1 xl:px-1.5 py-0.5 text-[9px] xl:text-[10px] font-semibold text-[#0055FF] dark:text-[#00E5FF]">
                Patrocinador
              </span>
            </a>

            {currentUser && (
              <button
                type="button"
                onClick={() => handleTabChange('eco')}
                title="Billetera Puntos Resuelve"
                aria-label="Ir a Billetera Puntos Resuelve"
                className="inline-flex items-center gap-1 rounded-xl bg-[#0055FF]/10 dark:bg-cyan-400/15 px-2 xl:px-2.5 text-[11px] xl:text-xs font-bold text-[#0055FF] dark:text-[#00E5FF] h-8 xl:h-9 whitespace-nowrap cursor-pointer shrink-0"
              >
                <Award className="h-3.5 w-3.5 shrink-0" />
                <AnimatedCounter value={currentUser.points} />
                <span className="hidden sm:inline">pts</span>
              </button>
            )}

            {/* Tablet & Desktop Utility Actions (>= 768px) */}
            <div className="hidden md:flex items-center gap-1 xl:gap-1.5 shrink-0">
              {currentUser && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(true)}
                    title="Mi Perfil Vecinal"
                    aria-label="Editar perfil vecinal"
                    className="h-8 w-8 xl:h-9 xl:w-9 min-[1660px]:w-auto min-[1660px]:px-2.5 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer shrink-0"
                  >
                    <User className="h-4 w-4 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
                    <span className="hidden min-[1660px]:block leading-tight">
                      <span className="block text-xs font-bold text-slate-900 dark:text-white max-w-[100px] truncate">
                        {currentUser.name}
                      </span>
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400 max-w-[100px] truncate">
                        {currentUser.zone}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowQR(true)}
                    title="QR Vecinal"
                    aria-label="Comparte con tu Vecino (Código QR)"
                    className="h-8 w-8 xl:h-9 xl:w-9 min-[1660px]:w-auto min-[1660px]:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    <QrCode className="h-4 w-4 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
                    <span className="hidden min-[1660px]:inline">QR Vecinal</span>
                  </button>
                </>
              )}

              <PWAInstallButton iconOnly />

              {currentUser && (
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Cerrar Sesión"
                  aria-label="Cerrar Sesión"
                  className="h-8 w-8 xl:h-9 xl:w-9 min-[1660px]:w-auto min-[1660px]:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50/80 dark:bg-red-950/35 hover:bg-red-100 dark:hover:bg-red-950/60 text-xs font-semibold text-red-700 dark:text-red-300 whitespace-nowrap cursor-pointer shrink-0"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span className="hidden min-[1660px]:inline">Salir</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="h-8 w-8 xl:h-9 xl:w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-700" />
                )}
              </button>
            </div>

            {/* Mobile Menu / Profile Trigger (< 768px) */}
            <button
              type="button"
              onClick={() => setShowMobileMenu((v) => !v)}
              aria-expanded={showMobileMenu}
              aria-label="Abrir menú y perfil"
              title="Menú y Perfil"
              className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white/75 dark:bg-slate-900/75 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
            >
              {showMobileMenu ? (
                <X className="h-4 w-4" />
              ) : currentUser ? (
                <User className="h-4 w-4 text-[#0055FF] dark:text-[#00E5FF]" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Tablet Secondary Navigation Bar (768px–1023px ONLY, strictly hidden >= lg) */}
        {currentUser && (
          <nav
            className="hidden md:flex lg:hidden items-center justify-center gap-6 px-4 h-11 border-t border-slate-200/70 dark:border-cyan-500/15 bg-white/45 dark:bg-slate-950/35"
            aria-label="Navegación tablet"
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabChange(t.id)}
                  className={`inline-flex items-center gap-1.5 h-full border-b-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#0055FF] dark:border-[#00E5FF] text-[#0055FF] dark:text-[#00E5FF]'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Mobile Dropdown / Quick Menu (< 768px) */}
        {showMobileMenu && (
          <div className="md:hidden border-t border-slate-200/80 dark:border-cyan-500/20 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl px-4 py-4 space-y-3 shadow-lg">
            {currentUser && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-[#0055FF]/10 dark:bg-cyan-400/15 text-[#0055FF] dark:text-[#00E5FF] flex items-center justify-center shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {currentUser.zone} · {currentUser.points} pts
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    setShowProfileModal(true);
                  }}
                  className="rounded-xl bg-[#0055FF]/10 dark:bg-cyan-400/15 px-3 py-2 text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF] min-h-[40px] whitespace-nowrap cursor-pointer"
                >
                  Mi Perfil
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {currentUser && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    setShowQR(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 min-h-[44px] cursor-pointer"
                >
                  <QrCode className="h-4 w-4 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
                  QR Vecinal
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 min-h-[44px] cursor-pointer ${
                  !currentUser ? 'col-span-2' : ''
                }`}
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-4 w-4 text-amber-400 shrink-0" />
                    Modo Claro
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-slate-700 shrink-0" />
                    Modo Oscuro
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMenu(false);
                  setShowAlliance(true);
                }}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF] min-h-[44px] cursor-pointer"
              >
                <MuniCrestContainer size="sm" className="h-5 w-5 rounded-md" />
                Alianza Municipal y MundoVirtual
              </button>

              <a
                href={MUNDO_VIRTUAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setShowMobileMenu(false);
                  handleOpenSponsor();
                }}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/55 bg-cyan-50/70 dark:bg-slate-900 px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-white min-h-[44px]"
              >
                <Cpu className="h-4 w-4 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
                Visitar MundoVirtual · Patrocinador
                <ExternalLink className="h-3.5 w-3.5 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
              </a>
            </div>

            <PWAInstallButton fullWidth />

            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  setShowMobileMenu(false);
                  handleLogout();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50/80 dark:bg-red-950/35 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300 min-h-[44px] cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Cerrar Sesión
              </button>
            )}
          </div>
        )}
      </header>

      {/* Main Content or Full-Screen Acceso Vecinal Gate */}
      {!currentUser ? (
        <main className="flex-1 w-full max-w-full box-border flex flex-col justify-center">
          <div className="md:hidden w-full max-w-5xl mx-auto px-4 pt-4 flex flex-wrap items-center justify-between gap-2 box-border">
            <button
              type="button"
              onClick={() => setShowAlliance(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF] min-h-[36px] cursor-pointer"
            >
              <MuniCrestContainer size="sm" className="h-6 w-6 rounded-md" />
              Alianza Municipal
            </button>
            <PWAInstallButton compact />
          </div>
          <CitizenAuthGate onAuthSuccess={handleAuthSuccess} />
        </main>
      ) : (
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8 box-border min-w-0">

          {!isOnline && (
            <div className="mb-5 rounded-2xl border border-amber-500/40 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3 text-xs font-semibold text-amber-800 dark:text-amber-300">
              Modo sin conexión activo · Estás consultando y guardando datos localmente en tu dispositivo.
            </div>
          )}

          {isTransitioning ? (
            <FeedShimmer />
          ) : (
            <>
              {activeTab === 'barrio' && (
                <TabMiBarrio
                  reports={store.reports}
                  trafficAlerts={store.trafficAlerts}
                  comments={store.comments}
                  currentUser={currentUser}
                  onAddReport={handleAddReport}
                  onSupportReport={handleSupportReport}
                  onCycleReportStatus={handleCycleReportStatus}
                  onAddTrafficAlert={handleAddTrafficAlert}
                  onAddComment={handleAddComment}
                  onRequireAuth={() => setShowProfileModal(true)}
                />
              )}
              {activeTab === 'mercado' && (
                <TabMercadoLocal
                  businesses={store.businesses}
                  comments={store.comments}
                  currentUser={currentUser}
                  onAddBusiness={handleAddBusiness}
                  onAddComment={handleAddComment}
                  onRequireAuth={() => setShowProfileModal(true)}
                />
              )}
              {activeTab === 'ayuda' && (
                <TabAyudaMutua
                  pets={store.pets}
                  solidarity={store.solidarity}
                  comments={store.comments}
                  currentUser={currentUser}
                  onAddPet={handleAddPet}
                  onAddSolidarity={handleAddSolidarity}
                  onToggleSolidarityClaim={handleToggleSolidarityClaim}
                  onAddComment={handleAddComment}
                  onRequireAuth={() => setShowProfileModal(true)}
                  onNotifyShare={(msg) => pushToast(msg, undefined, 'cyan')}
                />
              )}
              {activeTab === 'eco' && (
                <TabEcoPuntos
                  currentUser={currentUser}
                  ecoPoints={store.ecoPoints}
                  onLogRecycling={handleLogRecycling}
                  onRedeemCoupon={handleRedeemCoupon}
                  onRequireAuth={() => setShowProfileModal(true)}
                />
              )}
            </>
          )}
        </main>
      )}

      {/* Institutional Footer */}
      <footer
        className={`w-full max-w-full box-border border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-950/60 backdrop-blur-md ${
          currentUser ? 'pb-20 md:pb-6' : 'pb-6'
        }`}
      >
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-3 min-w-0">
            <MuniCrestContainer size="sm" className="shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Iniciativa ciudadana en alianza con la Municipalidad de Villa Nueva
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                © 2026 Villanueva Conectada. Todos los derechos reservados. Desarrollado por Allan Gabriel Cifuentes Vásquez.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowAlliance(true)}
              className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF] hover:underline min-h-[40px] px-2 cursor-pointer"
            >
              Alianza Ciudadana
            </button>
            <div className="md:hidden">
              <PWAInstallButton compact />
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Bottom Navigation Bar (< 768px when signed in) */}
      {currentUser && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-elevated border-t border-slate-200/90 dark:border-cyan-500/20 pb-safe"
          aria-label="Navegación inferior móvil"
        >
          <div className="grid grid-cols-4 h-16 items-center w-full max-w-full">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabChange(t.id)}
                  className={`flex flex-col items-center justify-center h-full min-h-[44px] min-w-0 px-1 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0055FF] dark:text-[#00E5FF]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap truncate max-w-full">
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Modals */}
      <AllianceModal
        open={showAlliance}
        onClose={() => setShowAlliance(false)}
        onSponsorClick={handleOpenSponsor}
      />
      <QRShareModal open={showQR} onClose={() => setShowQR(false)} />
      {currentUser && (
        <CitizenProfileModal
          open={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          currentUser={currentUser}
          onProfileUpdated={(name, zone, updatedUser, cloudError) => {
            const updated = updatedUser ?? loadSessionUser();
            if (updated) {
              setSessionUser(updated);
              setStore((prev) => ({
                ...prev,
                users: [updated, ...prev.users.filter((u) => u.id !== updated.id)],
              }));
            }
            pushToast('Perfil actualizado', `${name} · ${zone}`, 'cyan');
            notifyIfCloudError(cloudError);
          }}
          onLogout={handleLogout}
          onResetDemo={handleResetDemo}
        />
      )}
    </div>
  );
}
