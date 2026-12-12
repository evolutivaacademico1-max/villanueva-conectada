import React, { useState } from 'react';
import { ChevronDown, ChevronUp, MessageSquare, Send } from 'lucide-react';
import { CitizenUser, CommentTargetType, CommunityComment } from '../types';
import { RippleButton } from './InteractiveUI';

interface CommentThreadProps {
  targetType: CommentTargetType;
  targetId: string;
  comments: CommunityComment[];
  currentUser: CitizenUser | null;
  onAddComment: (targetType: CommentTargetType, targetId: string, text: string) => Promise<void>;
  onRequireAuth: (prompt: string) => void;
}

export const CommentThread: React.FC<CommentThreadProps> = ({
  targetType,
  targetId,
  comments,
  currentUser,
  onAddComment,
  onRequireAuth,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const threadComments = comments.filter(
    (c) => c.targetType === targetType && c.targetId === targetId
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Inicia sesión o regístrate en Acceso Vecinal para comentar y ganar +5 pts.');
      return;
    }
    if (!draft.trim()) return;
    setSending(true);
    try {
      await onAddComment(targetType, targetId, draft);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800/80">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0055FF] dark:hover:text-[#00E5FF] min-h-[36px] cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <MessageSquare className="h-3.5 w-3.5" />
          <span>
            Comentarios vecinales (
            <span className="tabular-nums">{threadComments.length}</span>)
          </span>
        </span>
        {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {expanded && (
        <div className="mt-3 space-y-3">
          {threadComments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aún no hay comentarios. Aporta información útil para tus vecinos (+5 pts).
            </p>
          ) : (
            <ul className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {threadComments.map((c) => (
                <li
                  key={c.id}
                  className="rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 px-3 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {c.authorName}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        {' '}
                        · {c.authorZone}
                      </span>
                    </span>
                    <span className="text-slate-400">{c.createdAt}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                    {c.text}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {currentUser ? (
            <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full min-w-0">
              <input
                type="text"
                maxLength={400}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Escribe una actualización o respuesta (+5 pts)..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0055FF] dark:focus:ring-[#00E5FF] min-h-[40px]"
              />
              <RippleButton
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Enviar comentario"
                className="inline-flex items-center justify-center rounded-xl bg-[#0055FF] hover:bg-[#0033CC] disabled:opacity-50 text-white px-3 py-2 min-h-[40px] min-w-[40px] shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
              </RippleButton>
            </form>
          ) : (
            <button
              type="button"
              onClick={() =>
                onRequireAuth(
                  'Inicia sesión o regístrate en Acceso Vecinal para comentar y sumar +5 pts.'
                )
              }
              className="w-full rounded-xl border border-dashed border-[#0055FF]/40 dark:border-cyan-400/40 py-2 text-xs font-semibold text-[#0055FF] dark:text-[#00E5FF] hover:bg-[#0055FF]/5 min-h-[40px] cursor-pointer"
            >
              Inicia sesión para comentar y ganar +5 pts
            </button>
          )}
        </div>
      )}
    </div>
  );
};
