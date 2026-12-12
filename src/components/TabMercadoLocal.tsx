import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Clock,
  MessageCircle,
  Plus,
  Search,
  Star,
  Store,
  X,
} from 'lucide-react';
import {
  CitizenUser,
  CommentTargetType,
  CommunityComment,
  LocalBusiness,
  TradeCategory,
} from '../types';
import { VILLA_NUEVA_ZONES } from '../data/villaNuevaSeed';
import { buildWhatsAppUrl } from '../services/database';
import { CommentThread } from './CommentThread';
import { RippleButton } from './InteractiveUI';

interface TabMercadoLocalProps {
  businesses: LocalBusiness[];
  comments: CommunityComment[];
  currentUser: CitizenUser | null;
  onAddBusiness: (biz: {
    name: string;
    owner: string;
    category: TradeCategory;
    zone: string;
    description: string;
    phone: string;
    hours: string;
  }) => Promise<void>;
  onAddComment: (targetType: CommentTargetType, targetId: string, text: string) => Promise<void>;
  onRequireAuth: (prompt: string) => void;
}

const TRADE_CATEGORIES: ('Todos' | TradeCategory)[] = [
  'Todos',
  'Plomería',
  'Electricidad',
  'Computación',
  'Tutorías',
  'Gastronomía',
  'Veterinaria',
  'Mecánica',
  'Hogar y Costura',
];

export const TabMercadoLocal: React.FC<TabMercadoLocalProps> = ({
  businesses,
  comments,
  currentUser,
  onAddBusiness,
  onAddComment,
  onRequireAuth,
}) => {
  const [rawSearch, setRawSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Todos' | TradeCategory>('Todos');
  const [selectedZone, setSelectedZone] = useState<string>('Todas');
  const [showAddForm, setShowAddForm] = useState(false);

  const [name, setName] = useState('');
  const [owner, setOwner] = useState(currentUser?.name ?? '');
  const [category, setCategory] = useState<TradeCategory>('Plomería');
  const [zone, setZone] = useState<string>(currentUser?.zone ?? VILLA_NUEVA_ZONES[0]);
  const [phoneDigits, setPhoneDigits] = useState(currentUser?.phone ?? '');
  const [hours, setHours] = useState('Lun–Sáb · 08:00–18:00');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (currentUser) {
      setOwner((prev) => prev || currentUser.name);
      setZone(currentUser.zone);
      setPhoneDigits((prev) => prev || currentUser.phone);
    }
  }, [currentUser]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(rawSearch.trim().toLowerCase());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [rawSearch]);

  const filteredBusinesses = useMemo(() => {
    return businesses.filter((b) => {
      const catOk = selectedCategory === 'Todos' || b.category === selectedCategory;
      const zoneOk = selectedZone === 'Todas' || b.zone === selectedZone;
      const queryOk =
        !debouncedSearch ||
        b.name.toLowerCase().includes(debouncedSearch) ||
        b.owner.toLowerCase().includes(debouncedSearch) ||
        b.category.toLowerCase().includes(debouncedSearch) ||
        b.description.toLowerCase().includes(debouncedSearch) ||
        b.zone.toLowerCase().includes(debouncedSearch);
      return catOk && zoneOk && queryOk;
    });
  }, [businesses, selectedCategory, selectedZone, debouncedSearch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Inicia sesión para publicar tu oficio o comercio en Villa Nueva (+20 pts).');
      return;
    }
    if (!name.trim() || !owner.trim() || !description.trim()) return;

    await onAddBusiness({
      name: name.trim(),
      owner: owner.trim(),
      category,
      zone,
      description: description.trim(),
      phone: phoneDigits || currentUser.phone,
      hours: hours.trim() || 'Lun–Sáb · 08:00–18:00',
    });

    setName('');
    setDescription('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6 tab-enter w-full max-w-full box-border min-w-0">
      {/* Header */}
      <div className="flex flex-col min-[1100px]:flex-row min-[1100px]:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
            Economía Circular y Oficios
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Mercado Local Villanováno
          </h2>
        </div>

        <RippleButton
          type="button"
          onClick={() => {
            if (!currentUser) {
              onRequireAuth(
                'Inicia sesión o regístrate para publicar tu negocio u oficio en Villa Nueva (+20 pts).'
              );
              return;
            }
            setShowAddForm((v) => !v);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0055FF] hover:bg-[#0033CC] text-white px-4 py-2.5 text-sm font-semibold min-h-[44px] self-start min-[1100px]:self-auto"
        >
          {showAddForm ? <X className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0" />}
          <span>{showAddForm ? 'Cerrar registro' : 'Registrar oficio o comercio (+20 pts)'}</span>
        </RippleButton>
      </div>

      {/* Add Business Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="w-full box-border glass-elevated rounded-3xl p-4 sm:p-6 grid grid-cols-1 min-[1100px]:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nombre del negocio u oficio
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Cerrajería Segura VN"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Responsable
            </label>
            <input
              type="text"
              required
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Nombre completo"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Especialidad
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TradeCategory)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
            >
              {TRADE_CATEGORIES.filter((c) => c !== 'Todos').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Zona de atención
            </label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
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
              Teléfono WhatsApp (8 dígitos)
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <span className="px-3 py-2.5 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                +502
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={8}
                required
                value={phoneDigits}
                onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Ej. 55123456"
                className="w-full bg-transparent px-3 py-2.5 text-sm font-mono-tabular text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Horario de atención
            </label>
            <input
              type="text"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
            />
          </div>
          <div className="min-[1100px]:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Servicios que ofrece
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe tus servicios, precios base o cobertura..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
            />
          </div>
          <div className="flex items-end">
            <RippleButton
              type="submit"
              className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-sm font-semibold min-h-[44px]"
            >
              Publicar en directorio
            </RippleButton>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="w-full box-border glass-surface rounded-2xl p-4 space-y-3">
        <div className="flex flex-col min-[1100px]:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={rawSearch}
              onChange={(e) => setRawSearch(e.target.value)}
              placeholder="Buscar plomero, electricista, tutorías, pastelería..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF] min-h-[44px]"
            />
          </div>

          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            aria-label="Filtrar por zona"
            className="w-full min-[1100px]:w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white min-h-[44px]"
          >
            <option value="Todas">Todas las zonas de Villa Nueva</option>
            {VILLA_NUEVA_ZONES.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TRADE_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] cursor-pointer ${
                  active
                    ? 'bg-[#0055FF] text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Directory Grid */}
      {filteredBusinesses.length === 0 ? (
        <div className="glass-surface rounded-2xl p-10 text-center">
          <Store className="h-8 w-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No encontramos comercios con ese criterio
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Intenta cambiar la categoría o buscar en todas las zonas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[1100px]:grid-cols-3 gap-5 items-start w-full">
          {filteredBusinesses.map((biz) => {
            const whatsappUrl = biz.allowWhatsApp
              ? buildWhatsAppUrl(
                  biz.phone,
                  `Hola ${biz.owner}, te contacto desde Villanueva Conectada por tus servicios de ${biz.name}.`
                )
              : null;

            return (
              <article
                key={biz.id}
                className="w-full max-w-full box-border min-w-0 glass-surface smart-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
                        {biz.category} · {biz.zone}
                      </p>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5 leading-snug break-words">
                        {biz.name}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {biz.rating.toFixed(1)}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                    {biz.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {biz.owner}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 shrink-0" />
                      {biz.hours}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                  {biz.verified ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <BadgeCheck className="h-4 w-4 shrink-0" />
                      Comercio Verificado
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">Registro comunitario</span>
                  )}

                  {whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Escribir al Vecino
                    </a>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Solo mensajes en la app
                    </span>
                  )}
                </div>

                <CommentThread
                  targetType="business"
                  targetId={biz.id}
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
    </div>
  );
};
