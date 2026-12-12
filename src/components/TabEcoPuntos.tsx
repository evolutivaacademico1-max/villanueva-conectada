import React, { useState } from 'react';
import { Award, Check, Gift, Leaf, Lock, MapPin, Recycle, Ticket } from 'lucide-react';
import { CitizenUser, EcoPoint, RewardCoupon } from '../types';
import { REWARD_CATALOG } from '../data/villaNuevaSeed';
import { getCitizenLevel } from '../utils/storage';
import { AnimatedCounter, RippleButton } from './InteractiveUI';

interface TabEcoPuntosProps {
  currentUser: CitizenUser | null;
  ecoPoints: EcoPoint[];
  onLogRecycling: (ecoPointId: string, material: string, kg: number) => Promise<void>;
  onRedeemCoupon: (reward: RewardCoupon) => Promise<void>;
  onRequireAuth: (prompt: string) => void;
}

export const TabEcoPuntos: React.FC<TabEcoPuntosProps> = ({
  currentUser,
  ecoPoints,
  onLogRecycling,
  onRedeemCoupon,
  onRequireAuth,
}) => {
  const [selectedEcoId, setSelectedEcoId] = useState(ecoPoints[0]?.id ?? 'eco-1');
  const [material, setMaterial] = useState('PET');
  const [kg, setKg] = useState(2);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activePoints = currentUser?.points ?? 0;
  const activeLifetime = currentUser?.lifetimePoints ?? 0;
  const level = getCitizenLevel(activeLifetime);
  const redeemedCoupons = currentUser?.redeemedCoupons ?? [];
  const pointHistory = currentUser?.pointHistory ?? [];

  const handleRecycleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Inicia sesión o regístrate para validar entregas de reciclaje (+30 pts).');
      return;
    }
    if (kg <= 0) return;
    await onLogRecycling(selectedEcoId, material, kg);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="space-y-8 tab-enter w-full max-w-full box-border min-w-0">
      {/* Header */}
      <div className="flex flex-col min-[1100px]:flex-row min-[1100px]:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Sostenibilidad y Gamificación
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Eco y Puntos Resuelve
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md">
          Recicla en los Ecopuntos municipales (+30 pts por entrega), sube de nivel ciudadano y
          canjea cupones en comercios locales de Villa Nueva.
        </p>
      </div>

      {/* Citizen Wallet + Recycling Logger (1 col < 1100px) */}
      <div className="grid grid-cols-1 min-[1100px]:grid-cols-12 gap-6 items-stretch w-full">
        {/* Wallet Hero */}
        <section className="min-[1100px]:col-span-7 w-full min-w-0 box-border rounded-3xl bg-gradient-to-br from-[#020B2D] via-[#0033CC] to-[#0055FF] text-white p-5 sm:p-7 flex flex-col justify-between shadow-lg">
          {currentUser ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-cyan-200">Billetera Ciudadana</p>
                  <h3 className="font-display text-2xl font-bold mt-1">{currentUser.name}</h3>
                  <p className="text-xs text-cyan-100/90 mt-0.5">{currentUser.zone}</p>
                </div>
                <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2.5 text-right">
                  <p className="text-xs text-cyan-200">Nivel actual</p>
                  <p className="font-display text-sm font-bold flex items-center gap-1.5 mt-0.5">
                    <Award className="h-4 w-4 text-amber-300" />
                    {level.title}
                  </p>
                </div>
              </div>

              <div className="my-6 flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-cyan-200">Saldo disponible</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <AnimatedCounter
                      value={activePoints}
                      className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight"
                    />
                    <span className="text-sm font-semibold text-cyan-200">Puntos Resuelve</span>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-cyan-200">Acumulado histórico</p>
                  <p className="font-mono-tabular text-lg font-bold">
                    {activeLifetime.toLocaleString('es-GT')} pts
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-cyan-100 mb-1.5">
                  <span>Progreso de rango</span>
                  <span className="tabular-nums">
                    {level.nextTitle
                      ? `${level.progressPercent}% hacia ${level.nextTitle}`
                      : 'Nivel máximo alcanzado'}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] to-[#10B981] transition-all duration-500"
                    style={{ width: `${level.progressPercent}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col justify-between h-full gap-6">
              <div>
                <p className="text-xs font-semibold text-cyan-200">Billetera Ciudadana</p>
                <h3 className="font-display text-2xl font-bold mt-1">
                  Activa tu cuenta de vecino
                </h3>
                <p className="mt-2 text-sm text-cyan-100 leading-relaxed max-w-md">
                  Regístrate con tu número de Guatemala y recibe <strong>+50 Puntos Resuelve</strong>{' '}
                  de bienvenida para comenzar a acumular puntos por reportar, comentar y reciclar.
                </p>
              </div>
              <div>
                <RippleButton
                  type="button"
                  onClick={() =>
                    onRequireAuth(
                      'Crea tu Acceso Vecinal para activar tu billetera y recibir +50 pts.'
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-[#0033CC] px-5 py-3 text-sm font-bold min-h-[44px]"
                >
                  <Lock className="h-4 w-4" />
                  Registrarme o iniciar sesión
                </RippleButton>
              </div>
            </div>
          )}
        </section>

        {/* Log Recycling Delivery */}
        <section className="min-[1100px]:col-span-5 w-full min-w-0 box-border glass-elevated rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Recycle className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Registrar Entrega
                </h3>
              </div>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                +30 pts
              </span>
            </div>

            <form onSubmit={handleRecycleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ecopunto de Villa Nueva
                </label>
                <select
                  value={selectedEcoId}
                  onChange={(e) => setSelectedEcoId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {ecoPoints.map((ep) => (
                    <option key={ep.id} value={ep.id}>
                      {ep.name} ({ep.zone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Material
                  </label>
                  <select
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="PET">Plástico PET</option>
                    <option value="Cartón">Cartón y Papel</option>
                    <option value="Aluminio">Latas Aluminio</option>
                    <option value="Vidrio">Vidrio</option>
                    <option value="Electrónicos">RAEE / Electrónicos</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Peso estimado (kg)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={kg}
                    onChange={(e) => setKg(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <RippleButton
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-3 text-sm font-semibold min-h-[48px]"
              >
                <Leaf className="h-4 w-4" />
                {currentUser ? 'Validar entrega (+30 pts)' : 'Inicia sesión para registrar (+30 pts)'}
              </RippleButton>
            </form>
          </div>
        </section>
      </div>

      {/* Rewards Catalog & Redeemed Coupons */}
      <div className="grid grid-cols-1 min-[1100px]:grid-cols-12 gap-6 items-start w-full">
        <section className="min-[1100px]:col-span-8 w-full min-w-0 space-y-4">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-[#0055FF] dark:text-[#00E5FF] shrink-0" />
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Canje de Recompensas Locales
            </h3>
          </div>

          <div className="grid grid-cols-1 min-[1100px]:grid-cols-2 gap-4 w-full">
            {REWARD_CATALOG.map((reward) => {
              const canAfford = !!currentUser && activePoints >= reward.cost;

              return (
                <article
                  key={reward.id}
                  className="w-full max-w-full box-border min-w-0 glass-surface smart-card rounded-2xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0055FF] dark:text-[#00E5FF]">
                        {reward.partner}
                      </span>
                      <span className="font-mono-tabular text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        {reward.discountLabel}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-white mt-1.5 break-words">
                      {reward.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {reward.zone}
                    </p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                      {reward.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                    <span className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                      {reward.cost} pts
                    </span>

                    <RippleButton
                      type="button"
                      disabled={!!currentUser && !canAfford}
                      onClick={() => {
                        if (!currentUser) {
                          onRequireAuth('Inicia sesión para canjear cupones en comercios locales.');
                          return;
                        }
                        onRedeemCoupon(reward);
                      }}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold min-h-[40px] whitespace-nowrap ${
                        !currentUser || canAfford
                          ? 'bg-[#0055FF] hover:bg-[#0033CC] text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {!currentUser
                        ? 'Ingresar para canjear'
                        : canAfford
                        ? 'Canjear cupón'
                        : `Faltan ${reward.cost - activePoints} pts`}
                    </RippleButton>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Redeemed Coupons & Point History */}
        <aside className="min-[1100px]:col-span-4 w-full min-w-0 space-y-5">
          <div className="glass-surface rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Ticket className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Mis Cupones Digitales
              </h3>
            </div>

            {redeemedCoupons.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {currentUser
                  ? 'Aún no has canjeado cupones. Usa tus Puntos Resuelve en cualquier comercio aliado.'
                  : 'Inicia sesión para guardar y mostrar tus cupones canjeados.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {redeemedCoupons.map((coupon) => (
                  <div
                    key={coupon.id}
                    className="rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/30 p-3"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {coupon.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {coupon.partner} · {coupon.redeemedAt}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <code className="font-mono-tabular text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {coupon.code}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(coupon.code)}
                        className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF] cursor-pointer inline-flex items-center gap-1"
                      >
                        {copiedCode === coupon.code ? (
                          <>
                            <Check className="h-3 w-3" /> Copiado
                          </>
                        ) : (
                          'Copiar'
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-surface rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">
              Historial de Puntos
            </h3>
            {pointHistory.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aquí aparecerán tus movimientos al registrarte, reportar, comentar y reciclar.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {pointHistory.slice(0, 6).map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-start justify-between gap-2 text-xs pb-2 border-b border-slate-200/60 dark:border-slate-800/80 last:border-0 last:pb-0"
                  >
                    <div>
                      <p className="font-medium text-slate-800 dark:text-slate-200">{tx.label}</p>
                      <p className="text-slate-500 dark:text-slate-400">{tx.date}</p>
                    </div>
                    <span
                      className={`font-mono-tabular font-bold shrink-0 ${
                        tx.amount >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Ecopuntos Directory */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Directorio de Ecopuntos en Villa Nueva
          </h3>
        </div>

        <div className="grid grid-cols-1 min-[1100px]:grid-cols-2 gap-4 w-full">
          {ecoPoints.map((ep) => (
            <article key={ep.id} className="w-full max-w-full box-border min-w-0 glass-surface smart-card rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {ep.zone}
                  </p>
                  <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {ep.name}
                  </h4>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                    {ep.totalKgCollected.toLocaleString('es-GT')} kg
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">recuperados</p>
                </div>
              </div>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{ep.address}</p>

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>{ep.schedule}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{ep.coords}</span>
              </div>

              <p className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                <strong>Acepta:</strong> {ep.materials.join(' · ')}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
