import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Cpu,
  Download,
  ExternalLink,
  Share2,
  X,
} from 'lucide-react';
import { MUNI_LOGO_SRC, MuniCrestContainer, VillanuevaLogoSVG } from './BrandIdentity';
import { RippleButton } from './InteractiveUI';
import { usePWAInstall } from '../hooks/usePWA';

export const MUNDO_VIRTUAL_URL = 'https://mundo-virtual-techstore-v2.netlify.app/#inicio';

export const SplashScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setClosing(true), 1650);
    const t2 = window.setTimeout(() => onDone(), 1950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 bg-gradient-to-br from-[#020B2D] via-[#00289E] to-[#0055FF] text-white transition-opacity duration-300 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="dialog"
      aria-label="Bienvenida a Villanueva Conectada"
    >
      <div className="relative flex flex-col items-center max-w-sm w-full text-center">
        <div className="relative flex items-center justify-center mb-6">
          <div className="absolute h-32 w-32 rounded-full border border-cyan-400/35 vc-radar-ring" />
          <div className="absolute h-44 w-44 rounded-full border border-cyan-300/20 vc-radar-ring" />
          <VillanuevaLogoSVG size={84} animated />
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Villanueva Conectada
        </h1>
        <p className="mt-2 text-xs font-medium tracking-wide text-cyan-200">
          En alianza con
        </p>

        <div className="mt-4 flex items-center gap-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 px-4 py-3">
          <MuniCrestContainer size="md" />
          <div className="text-left">
            <p className="text-sm font-bold text-white leading-tight">
              Municipalidad de Villa Nueva
            </p>
            <p className="text-xs text-cyan-200 mt-0.5">¡Resuelve! · Guatemala</p>
          </div>
        </div>

        <div className="mt-8 w-full max-w-[240px] h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-[#00E5FF] to-[#10B981] splash-progress-fill" />
        </div>

        <button
          type="button"
          onClick={onDone}
          className="mt-5 text-xs font-medium text-cyan-100/80 hover:text-white underline underline-offset-4 cursor-pointer min-h-[44px] px-4"
        >
          Entrar ahora
        </button>
      </div>
    </div>
  );
};

export const AllianceModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSponsorClick?: () => void;
}> = ({ open, onClose, onSponsorClick }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="glass-elevated w-full max-w-xl rounded-3xl p-6 sm:p-7 text-slate-900 dark:text-white max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="alliance-title"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
              Ecosistema Cívico Smart City
            </p>
            <h2 id="alliance-title" className="font-display text-xl font-bold mt-1">
              Alianza Ciudadana por Villa Nueva
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-gradient-to-br from-[#020B2D] via-[#0033CC] to-[#0055FF] p-5 text-white items-center">
          <div className="flex flex-col items-center text-center">
            <VillanuevaLogoSVG size={56} animated={false} />
            <span className="mt-2 text-xs font-bold">Villanueva Conectada</span>
            <span className="text-[11px] text-cyan-200">Plataforma Vecinal</span>
          </div>

          <div className="flex flex-col items-center text-center">
            <MuniCrestContainer size="md" className="h-14 w-14" />
            <span className="mt-2 text-xs font-bold">Muni Villa Nueva</span>
            <span className="text-[11px] text-cyan-200">Alianza Municipal</span>
          </div>

          <a
            href={MUNDO_VIRTUAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onSponsorClick}
            className="group flex flex-col items-center text-center rounded-2xl border border-cyan-300/50 bg-white/10 hover:bg-white/15 px-3 py-3 transition-colors"
          >
            <div className="h-12 w-12 rounded-2xl bg-cyan-400/20 border border-cyan-300/60 flex items-center justify-center text-[#00E5FF] shadow-[0_0_16px_rgba(0,229,255,0.28)]">
              <Cpu className="h-6 w-6" />
            </div>
            <span className="mt-2 text-xs font-bold inline-flex items-center gap-1">
              MundoVirtual
              <ExternalLink className="h-3 w-3 text-cyan-200 group-hover:translate-x-0.5 transition-transform" />
            </span>
            <span className="text-[10px] font-semibold text-[#00E5FF]">
              Patrocinador Tecnológico Oficial
            </span>
          </a>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Villanueva Conectada integra la participación vecinal con la gestión territorial en
          alianza con la Municipalidad de Villa Nueva («¡Resuelve!») y el respaldo de{' '}
          <strong className="text-slate-900 dark:text-white">MundoVirtual</strong> como{' '}
          <strong className="text-[#0055FF] dark:text-[#00E5FF]">
            Patrocinador Tecnológico Oficial
          </strong>
          , impulsando reportes georreferenciados, movilidad segura, comercio local verificado,
          rescate animal y puntos de reciclaje con recompensas ciudadanas.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-200/80 dark:border-slate-800 pt-4 text-center">
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-[#0055FF] dark:text-[#00E5FF]">
              12
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Zonas conectadas</p>
          </div>
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              +15 pts
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Por kg reciclado</p>
          </div>
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
              24/7
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Modo offline PWA</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <a
            href={MUNDO_VIRTUAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onSponsorClick}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/45 bg-cyan-500/10 hover:bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-[#0033CC] dark:text-[#00E5FF] min-h-[44px] transition-colors"
          >
            <Cpu className="h-4 w-4 shrink-0" />
            Visitar MundoVirtual
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>

          <RippleButton
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0055FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0033CC] transition-colors min-h-[44px]"
          >
            Entendido
          </RippleButton>
        </div>
      </div>
    </div>
  );
};

export const QRShareModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://villanuevaconectada.gt';

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    QRCode.toCanvas(
      canvasRef.current,
      shareUrl,
      {
        width: 210,
        margin: 2,
        color: {
          dark: '#06143D',
          light: '#FFFFFF',
        },
      },
      () => {}
    );
  }, [open, shareUrl]);

  if (!open) return null;

  const drawRoundedRect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  const handleDownloadCard = async () => {
    const out = document.createElement('canvas');
    out.width = 720;
    out.height = 920;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 720, 920);
    grad.addColorStop(0, '#020B2D');
    grad.addColorStop(0.55, '#0033CC');
    grad.addColorStop(1, '#0055FF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 920);

    // Card inner container
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    drawRoundedRect(ctx, 60, 70, 600, 780, 36);
    ctx.fill();

    ctx.fillStyle = '#06143D';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Villanueva Conectada', 360, 150);

    ctx.fillStyle = '#0055FF';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('En alianza con Municipalidad de Villa Nueva', 360, 190);

    // Draw QR onto offscreen canvas
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, shareUrl, {
      width: 360,
      margin: 2,
      color: { dark: '#06143D', light: '#FFFFFF' },
    });
    ctx.drawImage(qrCanvas, 180, 235, 360, 360);

    // Draw same-origin municipal crest thumbnail
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        ctx.save();
        drawRoundedRect(ctx, 310, 620, 100, 100, 20);
        ctx.clip();
        ctx.drawImage(img, 310, 620, 100, 100);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = MUNI_LOGO_SRC;
    });

    ctx.fillStyle = '#334155';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('Escanea para abrir o instalar la PWA ciudadana', 360, 765);

    ctx.fillStyle = '#64748B';
    ctx.font = '500 15px monospace';
    ctx.fillText(shareUrl.slice(0, 52), 360, 805);

    const triggerDownload = (href: string, revokeAfter: boolean) => {
      const link = document.createElement('a');
      link.download = 'villanueva-conectada-qr.png';
      link.href = href;
      link.rel = 'noopener noreferrer';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (revokeAfter) {
        window.setTimeout(() => URL.revokeObjectURL(href), 2000);
      }
    };

    out.toBlob((blob) => {
      if (blob) {
        const blobUrl = URL.createObjectURL(blob);
        triggerDownload(blobUrl, true);
      } else {
        triggerDownload(out.toDataURL('image/png'), false);
      }
    }, 'image/png');
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Vecino, únete a Villanueva Conectada para reportar incidencias, apoyar comercios locales, ayudar a mascotas y ganar Puntos Resuelve: ${shareUrl}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="glass-elevated w-full max-w-md rounded-3xl p-6 text-slate-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
              Invitación Vecinal
            </p>
            <h2 id="qr-title" className="font-display text-xl font-bold mt-0.5">
              Comparte con tu Vecino
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal QR"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#0033CC] to-[#0055FF] p-5 text-white text-center shadow-lg">
          <div className="flex items-center justify-center gap-3 mb-4">
            <VillanuevaLogoSVG size={40} animated={false} />
            <span className="text-cyan-200 font-bold">+</span>
            <MuniCrestContainer size="sm" className="h-10 w-10" />
          </div>

          <div className="inline-flex rounded-2xl bg-white p-3 shadow-inner">
            <canvas ref={canvasRef} className="block rounded-lg" />
          </div>

          <p className="mt-3 text-xs font-medium text-cyan-100">
            Escanea este código desde cualquier teléfono en Villa Nueva
          </p>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <RippleButton
            type="button"
            onClick={handleDownloadCard}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-4 py-2.5 text-sm font-semibold min-h-[44px]"
          >
            <Download className="h-4 w-4" />
            Descargar QR
          </RippleButton>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-sm font-semibold min-h-[44px] transition-colors"
          >
            <Share2 className="h-4 w-4" />
            WhatsApp
          </a>
        </div>

        <button
          type="button"
          onClick={handleCopyUrl}
          className="mt-2.5 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 min-h-[40px] cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : null}
          {copied ? 'Enlace copiado al portapapeles' : 'Copiar enlace directo'}
        </button>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC<{
  compact?: boolean;
  iconOnly?: boolean;
  fullWidth?: boolean;
}> = ({ compact = false, iconOnly = false, fullWidth = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowGuide(true);
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <RippleButton
        type="button"
        onClick={handleClick}
        title="Instalar App Villanueva Conectada"
        aria-label="Instalar App Villanueva Conectada"
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0033CC] to-[#0055FF] hover:from-[#002699] hover:to-[#0044EE] text-white font-semibold shadow-sm whitespace-nowrap shrink-0 ${
          fullWidth
            ? 'w-full min-h-[44px] px-4 py-2.5 text-sm'
            : iconOnly
            ? 'h-8 w-8 xl:h-9 xl:w-9 min-[1660px]:w-auto min-[1660px]:px-3 min-[1660px]:py-2 text-xs'
            : compact
            ? 'min-h-[40px] px-3 py-1.5 text-xs'
            : 'min-h-[44px] px-3.5 py-2 text-xs'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span className={iconOnly ? 'hidden min-[1660px]:inline' : ''}>Instalar App</span>
      </RippleButton>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="glass-elevated w-full max-w-md rounded-3xl p-6 text-slate-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF]">
                  Aplicación Web Progresiva (PWA)
                </p>
                <h3 id="pwa-guide-title" className="font-display text-lg font-bold mt-0.5">
                  Instala Villanueva Conectada en tu celular
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía de instalación"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isInstalled ? (
              <p className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 text-sm text-emerald-800 dark:text-emerald-300">
                Ya estás ejecutando Villanueva Conectada en modo aplicación instalada.
              </p>
            ) : (
              <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                  <p className="font-display text-xs font-bold text-[#0055FF] dark:text-[#00E5FF]">
                    Android (Google Chrome)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed">
                    1. Toca el menú de 3 puntos (<strong>⋮</strong>) arriba a la derecha.
                    <br />
                    2. Elige <strong>Instalar aplicación</strong> o{' '}
                    <strong>Agregar a pantalla principal</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                  <p className="font-display text-xs font-bold text-slate-900 dark:text-white">
                    iPhone / iPad (Safari){isIOS ? ' · Tu dispositivo' : ''}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed">
                    1. Toca el ícono <strong>Compartir</strong> en la barra inferior de Safari.
                    <br />
                    2. Desliza y selecciona <strong>Agregar a inicio</strong>.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#0055FF] hover:bg-[#0033CC] py-2.5 text-sm font-semibold text-white min-h-[44px] cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

