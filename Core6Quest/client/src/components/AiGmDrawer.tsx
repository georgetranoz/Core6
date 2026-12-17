import React, { useEffect, useId, useRef, useState } from 'react';
import type { GMMessage } from '@core6/shared-types';
import { MessageSquare, Send, X, Sparkles } from 'lucide-react';

interface AiGmDrawerProps {
  open: boolean;
  messages: GMMessage[];
  prefillText?: string;
  onClose: () => void;
  onSendMessage: (content: string) => Promise<void>;
  busy: boolean;
}

const QUICK_PROMPTS = [
  'Describe what we see around the van.',
  'How do Cover, Flanking & Range affect our roll?',
  'We want to climb the drainpipe during the Building Fire.',
];

export function AiGmDrawer({
  open,
  messages,
  prefillText,
  onClose,
  onSendMessage,
  busy,
}: AiGmDrawerProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState('');

  useEffect(() => {
    if (prefillText) {
      setInput(prefillText);
    }
  }, [prefillText]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={onClose}
      data-testid="ai-gm-drawer"
      className="h-[min(86vh,680px)] w-[min(94vw,640px)] rounded-2xl shadow-2xl open:flex open:flex-col"
    >
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#080d1a] px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-cyan-400" />
          <div>
            <h1 id={titleId} className="text-sm font-extrabold text-white">
              Tap-to-Discuss AI GM
            </h1>
            <p className="text-[11px] text-slate-400">
              Unified Server LLM Context • Text Mode Free ($0)
            </p>
          </div>
        </div>
        <button
          type="button"
          data-testid="close-gm-drawer-btn"
          aria-label="Close AI GM Drawer"
          onClick={() => dialogRef.current?.close()}
          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        data-testid="gm-transcript-list"
        className="flex-1 space-y-2.5 overflow-y-auto p-4 text-xs"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-xl border p-3 ${
              m.senderRole === 'GM'
                ? 'border-cyan-500/35 bg-cyan-950/30 text-slate-100'
                : m.senderRole === 'SYSTEM'
                  ? 'border-slate-800 bg-slate-900/70 text-slate-400'
                  : 'ml-6 border-amber-500/35 bg-amber-950/25 text-amber-100'
            }`}
          >
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span
                className={
                  m.senderRole === 'GM'
                    ? 'text-cyan-300'
                    : m.senderRole === 'PLAYER'
                      ? 'text-amber-300'
                      : 'text-slate-400'
                }
              >
                {m.participantName ?? m.senderRole}
                {m.heroName ? ` • ${m.heroName}` : ''}
              </span>
            </div>
            <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="border-t border-slate-800 bg-[#080d1a] p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setInput(q)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-400/50 hover:text-white"
            >
              <Sparkles className="h-3 w-3 text-cyan-400" />
              <span className="truncate max-w-[220px]">{q}</span>
            </button>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            data-testid="gm-chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe what your Hero does or ask Core6 AI GM..."
            autoFocus
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            data-testid="gm-chat-send-btn"
            disabled={busy || !input.trim()}
            className="flex items-center gap-1 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </dialog>
  );
}
