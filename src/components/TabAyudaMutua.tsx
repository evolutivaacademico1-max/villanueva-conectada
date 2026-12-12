import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  HeartHandshake,
  MessageCircle,
  PawPrint,
  Plus,
  Share2,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  CitizenUser,
  CommentTargetType,
  CommunityComment,
  PetPost,
  SolidarityItem,
} from '../types';
import { VILLA_NUEVA_ZONES } from '../data/villaNuevaSeed';
import { buildWhatsAppUrl } from '../services/database';
import { CommentThread } from './CommentThread';
import { RippleButton } from './InteractiveUI';

interface TabAyudaMutuaProps {
  pets: PetPost[];
  solidarity: SolidarityItem[];
  comments: CommunityComment[];
  currentUser: CitizenUser | null;
  onAddPet: (pet: {
    type: PetPost['type'];
    petName: string;
    species: PetPost['species'];
    zone: string;
    description: string;
    contactPhone: string;
  }) => Promise<void>;
  onAddSolidarity: (item: {
    mode: SolidarityItem['mode'];
    title: string;
    category: SolidarityItem['category'];
    zone: string;
    description: string;
    contactPhone: string;
  }) => Promise<void>;
  onToggleSolidarityClaim: (id: string) => Promise<void>;
  onAddComment: (targetType: CommentTargetType, targetId: string, text: string) => Promise<void>;
  onRequireAuth: (prompt: string) => void;
  onNotifyShare: (message: string) => void;
}

export const TabAyudaMutua: React.FC<TabAyudaMutuaProps> = ({
  pets,
  solidarity,
  comments,
  currentUser,
  onAddPet,
  onAddSolidarity,
  onToggleSolidarityClaim,
  onAddComment,
  onRequireAuth,
  onNotifyShare,
}) => {
  const [section, setSection] = useState<'huellitas' | 'banco'>('huellitas');
  const [petFilter, setPetFilter] = useState<'Todas' | PetPost['type']>('Todas');
  const [solidarityFilter, setSolidarityFilter] = useState<'Todos' | SolidarityItem['mode']>(
    'Todos'
  );

  const [showPetForm, setShowPetForm] = useState(false);
  const [petType, setPetType] = useState<PetPost['type']>('Perdida');
  const [petName, setPetName] = useState('');
  const [petSpecies, setPetSpecies] = useState<PetPost['species']>('Perro');
  const [petZone, setPetZone] = useState<string>(currentUser?.zone ?? VILLA_NUEVA_ZONES[0]);
  const [petPhoneDigits, setPetPhoneDigits] = useState(currentUser?.phone ?? '');
  const [petDescription, setPetDescription] = useState('');

  const [showSolidarityForm, setShowSolidarityForm] = useState(false);
  const [solMode, setSolMode] = useState<SolidarityItem['mode']>('Ofrezco');
  const [solTitle, setSolTitle] = useState('');
  const [solCategory, setSolCategory] = useState<SolidarityItem['category']>('Movilidad');
  const [solZone, setSolZone] = useState<string>(currentUser?.zone ?? VILLA_NUEVA_ZONES[0]);
  const [solPhoneDigits, setSolPhoneDigits] = useState(currentUser?.phone ?? '');
  const [solDescription, setSolDescription] = useState('');

  useEffect(() => {
    if (currentUser) {
      setPetZone(currentUser.zone);
      setSolZone(currentUser.zone);
      setPetPhoneDigits((prev) => prev || currentUser.phone);
      setSolPhoneDigits((prev) => prev || currentUser.phone);
    }
  }, [currentUser]);

  const filteredPets = useMemo(() => {
    if (petFilter === 'Todas') return pets;
    return pets.filter((p) => p.type === petFilter);
  }, [pets, petFilter]);

  const filteredSolidarity = useMemo(() => {
    if (solidarityFilter === 'Todos') return solidarity;
    return solidarity.filter((s) => s.mode === solidarityFilter);
  }, [solidarity, solidarityFilter]);

  const handleSharePet = async (pet: PetPost) => {
    const shareText = `Huellitas Villa Nueva (${pet.type}): ${pet.petName} en ${pet.zone}. ${pet.description}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Huellitas Villa Nueva · ${pet.petName}`,
          text: shareText,
          url: window.location.href,
        });
        onNotifyShare('Alerta de Huellitas compartida con éxito');
        return;
      } catch {
        // Fallback to WhatsApp
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      '_blank',
      'noopener,noreferrer'
    );
    onNotifyShare('Enlace preparado para compartir por WhatsApp');
  };

  const handleSubmitPet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Inicia sesión para publicar en Huellitas Villa Nueva (+30 pts).');
      return;
    }
    if (!petName.trim() || !petDescription.trim()) return;

    await onAddPet({
      type: petType,
      petName: petName.trim(),
      species: petSpecies,
      zone: petZone,
      description: petDescription.trim(),
      contactPhone: petPhoneDigits || currentUser.phone,
    });
    setPetName('');
    setPetDescription('');
    setShowPetForm(false);
  };

  const handleSubmitSolidarity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Inicia sesión para publicar en el Banco Solidario (+30 pts).');
      return;
    }
    if (!solTitle.trim() || !solDescription.trim()) return;

    await onAddSolidarity({
      mode: solMode,
      title: solTitle.trim(),
      category: solCategory,
      zone: solZone,
      description: solDescription.trim(),
      contactPhone: solPhoneDigits || currentUser.phone,
    });
    setSolTitle('');
    setSolDescription('');
    setShowSolidarityForm(false);
  };

  return (
    <div className="space-y-6 tab-enter w-full max-w-full box-border min-w-0">
      {/* Header + Sub-module Switcher */}
      <div className="flex flex-col min-[1100px]:flex-row min-[1100px]:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
            Red Vecinal de Solidaridad
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Ayuda Mutua y Huellitas
          </h2>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start max-w-full">
          <button
            type="button"
            onClick={() => setSection('huellitas')}
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              section === 'huellitas'
                ? 'bg-white dark:bg-[#0055FF] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <PawPrint className="h-4 w-4 shrink-0" />
            Huellitas Villa Nueva
          </button>
          <button
            type="button"
            onClick={() => setSection('banco')}
            className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-colors min-h-[40px] cursor-pointer whitespace-nowrap ${
              section === 'banco'
                ? 'bg-white dark:bg-[#0055FF] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <HeartHandshake className="h-4 w-4 shrink-0" />
            Banco Solidario
          </button>
        </div>
      </div>

      {/* Huellitas Villa Nueva */}
      {section === 'huellitas' && (
        <div className="space-y-5 w-full min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center flex-wrap justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Todas', 'Perdida', 'Encontrada', 'Adopción'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPetFilter(t)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                    petFilter === t
                      ? 'bg-[#0055FF] text-white'
                      : 'bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <RippleButton
              type="button"
              onClick={() => {
                if (!currentUser) {
                  onRequireAuth(
                    'Inicia sesión o regístrate para publicar una alerta de mascota (+30 pts).'
                  );
                  return;
                }
                setShowPetForm((v) => !v);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 px-4 py-2 text-xs font-bold min-h-[44px]"
            >
              {showPetForm ? <X className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0" />}
              <span>{showPetForm ? 'Cancelar' : 'Publicar alerta de mascota (+30 pts)'}</span>
            </RippleButton>
          </div>

          {showPetForm && (
            <form
              onSubmit={handleSubmitPet}
              className="w-full box-border glass-elevated rounded-3xl p-4 sm:p-6 grid grid-cols-1 min-[1100px]:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tipo de alerta</label>
                <select
                  value={petType}
                  onChange={(e) => setPetType(e.target.value as PetPost['type'])}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                >
                  <option value="Perdida">Mascota Perdida</option>
                  <option value="Encontrada">Mascota Encontrada</option>
                  <option value="Adopción">En Adopción</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Nombre o apodo</label>
                <input
                  type="text"
                  required
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder="Ej. Max"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Especie</label>
                <select
                  value={petSpecies}
                  onChange={(e) => setPetSpecies(e.target.value as PetPost['species'])}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                >
                  <option value="Perro">Perro</option>
                  <option value="Gato">Gato</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Zona de Villa Nueva</label>
                <select
                  value={petZone}
                  onChange={(e) => setPetZone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                >
                  {VILLA_NUEVA_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Teléfono WhatsApp (8 dígitos)</label>
                <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                  <span className="px-3 py-2.5 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    +502
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={8}
                    required
                    value={petPhoneDigits}
                    onChange={(e) =>
                      setPetPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 8))
                    }
                    placeholder="Ej. 55219988"
                    className="w-full bg-transparent px-3 py-2.5 text-sm font-mono-tabular text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>
              <div className="min-[1100px]:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Señas particulares</label>
                <textarea
                  rows={2}
                  required
                  value={petDescription}
                  onChange={(e) => setPetDescription(e.target.value)}
                  placeholder="Color, collar, lugar exacto donde fue visto o requisitos de adopción..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                />
              </div>
              <div className="min-[1100px]:col-span-3 flex justify-end">
                <RippleButton
                  type="submit"
                  className="w-full sm:w-auto rounded-xl bg-[#0055FF] text-white px-6 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  Publicar en Huellitas
                </RippleButton>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 min-[1100px]:grid-cols-3 gap-5 items-start w-full">
            {filteredPets.map((pet) => {
              const typeColor =
                pet.type === 'Perdida'
                  ? 'text-amber-700 dark:text-amber-400'
                  : pet.type === 'Adopción'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[#0055FF] dark:text-[#00E5FF]';

              const whatsappHref = pet.allowWhatsApp
                ? buildWhatsAppUrl(
                    pet.contactPhone,
                    `Hola ${pet.authorName}, te escribo por ${pet.petName} (${pet.type}) en Huellitas Villa Nueva.`
                  )
                : null;

              return (
                <article
                  key={pet.id}
                  className="w-full max-w-full box-border min-w-0 glass-surface smart-card rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div
                    className="h-28 px-5 py-4 flex items-center justify-between gap-2 text-white"
                    style={{
                      background: `linear-gradient(135deg, #06143D 0%, ${pet.accentColor} 100%)`,
                    }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white/85 truncate">
                        {pet.type} · {pet.species}
                      </p>
                      <h3 className="font-display text-xl font-extrabold mt-0.5 truncate">{pet.petName}</h3>
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
                      <PawPrint className="h-6 w-6 text-white" />
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className={`font-bold ${typeColor}`}>{pet.type}</span>
                        <span className="text-slate-500 dark:text-slate-400">{pet.postedAt}</span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {pet.zone} · Por {pet.authorName}
                      </p>
                      <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                        {pet.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center gap-2">
                      {whatsappHref ? (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 text-xs font-semibold min-h-[40px] whitespace-nowrap"
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                          Escribir al Vecino
                        </a>
                      ) : (
                        <span className="flex-1 text-xs text-slate-500 dark:text-slate-400">
                          Contacto vía comentarios
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSharePet(pet)}
                        aria-label={`Compartir alerta de ${pet.petName}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] cursor-pointer whitespace-nowrap"
                      >
                        <Share2 className="h-3.5 w-3.5 shrink-0" />
                        Compartir
                      </button>
                    </div>

                    <CommentThread
                      targetType="pet"
                      targetId={pet.id}
                      comments={comments}
                      currentUser={currentUser}
                      onAddComment={onAddComment}
                      onRequireAuth={onRequireAuth}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Banco Solidario */}
      {section === 'banco' && (
        <div className="space-y-5 w-full min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center flex-wrap justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Todos', 'Ofrezco', 'Solicito'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSolidarityFilter(m)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                    solidarityFilter === m
                      ? 'bg-[#0055FF] text-white'
                      : 'bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <RippleButton
              type="button"
              onClick={() => {
                if (!currentUser) {
                  onRequireAuth(
                    'Inicia sesión para publicar una donación o solicitud solidaria (+30 pts).'
                  );
                  return;
                }
                setShowSolidarityForm((v) => !v);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold min-h-[44px]"
            >
              {showSolidarityForm ? <X className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0" />}
              <span>{showSolidarityForm ? 'Cancelar' : 'Publicar ayuda solidaria (+30 pts)'}</span>
            </RippleButton>
          </div>

          {showSolidarityForm && (
            <form
              onSubmit={handleSubmitSolidarity}
              className="w-full box-border glass-elevated rounded-3xl p-4 sm:p-6 grid grid-cols-1 min-[1100px]:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Modalidad</label>
                <select
                  value={solMode}
                  onChange={(e) => setSolMode(e.target.value as SolidarityItem['mode'])}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                >
                  <option value="Ofrezco">Ofrezco donación / préstamo</option>
                  <option value="Solicito">Solicito apoyo vecinal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Artículo o insumo</label>
                <input
                  type="text"
                  required
                  value={solTitle}
                  onChange={(e) => setSolTitle(e.target.value)}
                  placeholder="Ej. Silla de ruedas, andador, glucómetro"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Categoría</label>
                <select
                  value={solCategory}
                  onChange={(e) => setSolCategory(e.target.value as SolidarityItem['category'])}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                >
                  <option value="Movilidad">Movilidad (sillas, muletas)</option>
                  <option value="Medicamentos">Medicamentos sellados vigentes</option>
                  <option value="Insumos">Insumos médicos</option>
                  <option value="Apoyo Vecinal">Apoyo Vecinal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Zona</label>
                <select
                  value={solZone}
                  onChange={(e) => setSolZone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                >
                  {VILLA_NUEVA_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">WhatsApp (8 dígitos)</label>
                <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                  <span className="px-3 py-2.5 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    +502
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={8}
                    required
                    value={solPhoneDigits}
                    onChange={(e) =>
                      setSolPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 8))
                    }
                    placeholder="Ej. 55331100"
                    className="w-full bg-transparent px-3 py-2.5 text-sm font-mono-tabular text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>
              <div className="min-[1100px]:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Detalles y condiciones</label>
                <textarea
                  rows={2}
                  required
                  value={solDescription}
                  onChange={(e) => setSolDescription(e.target.value)}
                  placeholder="Estado del insumo, vigencia o punto de entrega seguro en Villa Nueva..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF]"
                />
              </div>
              <div className="min-[1100px]:col-span-3 flex justify-end">
                <RippleButton
                  type="submit"
                  className="w-full sm:w-auto rounded-xl bg-emerald-600 text-white px-6 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  Publicar en Banco Solidario
                </RippleButton>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 min-[1100px]:grid-cols-3 gap-5 items-start w-full">
            {filteredSolidarity.map((item) => {
              const whatsappHref = item.allowWhatsApp
                ? buildWhatsAppUrl(
                    item.contactPhone,
                    `Hola ${item.authorName}, vi tu publicación "${item.title}" en el Banco Solidario de Villanueva Conectada.`
                  )
                : null;

              return (
                <article
                  key={item.id}
                  className={`w-full max-w-full box-border min-w-0 glass-surface smart-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between ${
                    item.claimed ? 'opacity-75' : ''
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold inline-flex items-center gap-1.5 ${
                          item.mode === 'Ofrezco'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <Stethoscope className="h-3.5 w-3.5 shrink-0" />
                        {item.mode} · {item.category}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.postedAt}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-2 leading-snug break-words">
                      {item.title}
                    </h3>
                    <p className="text-xs font-medium text-[#0055FF] dark:text-[#00E5FF] mt-1">
                      {item.zone} · Por {item.authorName}
                    </p>
                    <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleSolidarityClaim(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold min-h-[40px] cursor-pointer whitespace-nowrap ${
                        item.claimed
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      {item.claimed ? 'Atendido' : 'Marcar atendido'}
                    </button>

                    {whatsappHref ? (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0055FF] hover:bg-[#0033CC] text-white px-3.5 py-2 text-xs font-semibold min-h-[40px] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        Escribir al Vecino
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Solo comentarios en app
                      </span>
                    )}
                  </div>

                  <CommentThread
                    targetType="solidarity"
                    targetId={item.id}
                    comments={comments}
                    currentUser={currentUser}
                    onAddComment={onAddComment}
                    onRequireAuth={onRequireAuth}
                  />
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
