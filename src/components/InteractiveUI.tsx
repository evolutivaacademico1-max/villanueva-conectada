import React, { useEffect, useRef, useState } from 'react';

interface RippleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const RippleButton: React.FC<RippleButtonProps> = ({
  children,
  className = '',
  onClick,
  ...props
}) => {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; size: number }[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), { id, x, y, size }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 550);
    onClick?.(e);
  };

  return (
    <button
      {...props}
      onClick={handleClick}
      className={`ripple-host cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${className}`}
    >
      {children}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="ripple-wave"
          style={{
            left: r.x,
            top: r.y,
            width: r.size,
            height: r.size,
          }}
        />
      ))}
    </button>
  );
};

export const AnimatedCounter: React.FC<{ value: number; className?: string }> = ({
  value,
  className = '',
}) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;

    const duration = 520;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{display.toLocaleString('es-GT')}</span>;
};

export interface ToastMessage {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'cyan' | 'emerald' | 'amber';
}

export const ToastStack: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-16 right-3 left-3 sm:left-auto sm:right-4 z-50 flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClasses = {
          cyan: 'border-blue-500/30 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white',
          emerald:
            'border-emerald-500/35 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white',
          amber:
            'border-amber-500/35 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white',
        }[toast.tone];

        const barClass = {
          cyan: 'bg-[#0055FF] dark:bg-[#00E5FF]',
          emerald: 'bg-emerald-500',
          amber: 'bg-amber-500',
        }[toast.tone];

        return (
          <div
            key={toast.id}
            onClick={() => onDismiss(toast.id)}
            className={`toast-enter pointer-events-auto cursor-pointer rounded-2xl border backdrop-blur-xl px-4 py-3 shadow-lg flex items-start gap-3 ${toneClasses}`}
          >
            <span className={`mt-1 h-2.5 w-2.5 rounded-full shrink-0 ${barClass}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.subtitle && (
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                  {toast.subtitle}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface ConfettiPiece {
  id: number;
  left: string;
  top: string;
  tx: string;
  ty: string;
  rot: string;
  color: string;
}

export const ConfettiBurst: React.FC<{ triggerKey: number }> = ({ triggerKey }) => {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (triggerKey === 0) return;
    const colors = ['#0055FF', '#00E5FF', '#10B981', '#F59E0B', '#FFFFFF'];
    const batch: ConfettiPiece[] = Array.from({ length: 28 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.4;
      const dist = 90 + Math.random() * 140;
      return {
        id: triggerKey * 100 + i,
        left: '50%',
        top: '42%',
        tx: `${Math.round(Math.cos(angle) * dist)}px`,
        ty: `${Math.round(Math.sin(angle) * dist + 70)}px`,
        rot: `${Math.round(180 + Math.random() * 480)}deg`,
        color: colors[i % colors.length],
      };
    });
    setPieces(batch);
    const timer = window.setTimeout(() => setPieces([]), 1350);
    return () => window.clearTimeout(timer);
  }, [triggerKey]);

  if (pieces.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={
            {
              left: p.left,
              top: p.top,
              backgroundColor: p.color,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

export const FeedShimmer: React.FC = () => (
  <div className="grid grid-cols-1 gap-4 min-[1100px]:grid-cols-2 w-full" aria-hidden="true">
    {[0, 1].map((idx) => (
      <div
        key={idx}
        className="glass-surface rounded-2xl p-5 space-y-3"
      >
        <div className="h-4 w-2/5 rounded-md bg-slate-200 dark:bg-slate-800 shimmer-box" />
        <div className="h-5 w-4/5 rounded-md bg-slate-200 dark:bg-slate-800 shimmer-box" />
        <div className="h-12 w-full rounded-lg bg-slate-200/80 dark:bg-slate-800/80 shimmer-box" />
      </div>
    ))}
  </div>
);
