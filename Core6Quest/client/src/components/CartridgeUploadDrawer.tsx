import React, { useEffect, useId, useRef, useState } from 'react';
import type { CartridgeSummary } from '@core6/shared-types';
import { FileUp, FileDown, ShieldCheck, Sparkles, X, BookOpen } from 'lucide-react';

interface CartridgeUploadDrawerProps {
  open: boolean;
  cartridges: CartridgeSummary[];
  selectedCartridgeId: string;
  onClose: () => void;
  onSelectCartridge: (id: string) => void;
  onIngestModule: (params: {
    rawText?: string;
    pdfBase64?: string;
    fileName: string;
  }) => Promise<CartridgeSummary>;
  onDownloadSessionPack: (cartridgeId: string) => Promise<void>;
  busy: boolean;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function CartridgeUploadDrawer({
  open,
  cartridges,
  selectedCartridgeId,
  onClose,
  onSelectCartridge,
  onIngestModule,
  onDownloadSessionPack,
  busy,
}: CartridgeUploadDrawerProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pasteText, setPasteText] = useState('');
  const [fileName, setFileName] = useState('custom-adventure.txt');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg(null);
    setStatusMsg(null);
    setFileName(file.name);
    try {
      if (file.name.toLowerCase().endsWith('.pdf')) {
        const buf = await file.arrayBuffer();
        const summary = await onIngestModule({
          pdfBase64: arrayBufferToBase64(buf),
          fileName: file.name,
        });
        onSelectCartridge(summary.id);
        setStatusMsg(
          `Adventure Ready: "${summary.title}" (${summary.sourceSystem}, ${summary.explorationNodeCount} nodes, ${summary.combatEncounterCount} combat-only 3D arenas).`
        );
      } else {
        const text = await file.text();
        const summary = await onIngestModule({ rawText: text, fileName: file.name });
        onSelectCartridge(summary.id);
        setStatusMsg(`Adventure Ready: "${summary.title}" ingested with GM Secret Firewall active.`);
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to parse uploaded file');
    }
  };

  const handlePasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteText.trim()) return;
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const summary = await onIngestModule({ rawText: pasteText, fileName });
      onSelectCartridge(summary.id);
      setPasteText('');
      setStatusMsg(
        `Adventure Ready: "${summary.title}" (${summary.sourceSystem}, ${summary.combatEncounterCount} 3D Combat Zones).`
      );
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Ingestion failed');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={onClose}
      data-testid="cartridge-drawer"
      className="max-h-[88vh] w-[min(94vw,660px)] rounded-2xl shadow-2xl open:flex open:flex-col"
    >
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#080d1a] px-4 py-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-cyan-400" />
          <div>
            <h1 id={titleId} className="text-sm font-extrabold text-white">
              Zero-Prep Adventure Cartridges & Session Pack PDF
            </h1>
            <p className="text-[11px] text-slate-400">
              Upload Core6 or raw 5E PDFs — converted semantically to Core6 with zero leaked GM secrets
            </p>
          </div>
        </div>
        <button
          type="button"
          data-testid="close-cartridge-drawer-btn"
          aria-label="Close Cartridge Drawer"
          onClick={() => dialogRef.current?.close()}
          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 overflow-y-auto p-4 text-xs">
        {/* Installed / Ingested Cartridges */}
        <div>
          <p className="font-bold uppercase tracking-wider text-cyan-300">
            Available Cartridges ({cartridges.length})
          </p>
          <div className="mt-2 space-y-2">
            {cartridges.map((c) => {
              const active = c.id === selectedCartridgeId;
              return (
                <div
                  key={c.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                    active
                      ? 'border-cyan-400 bg-cyan-950/40'
                      : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{c.title}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          c.sourceSystem === '5E_CONVERTED'
                            ? 'bg-amber-950 text-amber-300'
                            : 'bg-cyan-950 text-cyan-300'
                        }`}
                      >
                        {c.sourceSystem === '5E_CONVERTED' ? '5E → Core6' : 'Native Core6'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {c.recommendedHeroCount} • {c.recommendedXpBand} • {c.explorationNodeCount} scenes ({c.combatEncounterCount} combat-only 3D)
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid={`select-cartridge-${c.id}`}
                      onClick={() => onSelectCartridge(c.id)}
                      className={`rounded-md px-2.5 py-1.5 font-bold ${
                        active
                          ? 'bg-cyan-500 text-slate-950'
                          : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/50'
                      }`}
                    >
                      {active ? 'Selected' : 'Use'}
                    </button>
                    <button
                      type="button"
                      data-testid={`download-pack-${c.id}`}
                      disabled={busy}
                      onClick={() => onDownloadSessionPack(c.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/50 px-2.5 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-900/60"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      <span>Session Pack PDF</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upload PDF or Paste Raw Module Text */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-bold text-white">
              <FileUp className="h-4 w-4 text-cyan-400" />
              Zero-Prep PDF / Text Ingestion
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              GM Secret Firewall Active
            </span>
          </div>

          <label className="mt-2.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-cyan-500/40 bg-slate-950/70 px-3 py-3 text-cyan-200 hover:border-cyan-400">
            <FileUp className="h-4 w-4" />
            <span>Choose Core6 or 5E `.pdf` / `.txt` file</span>
            <input
              type="file"
              accept=".pdf,.txt,.md"
              data-testid="cartridge-file-input"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <form onSubmit={handlePasteSubmit} className="mt-3 space-y-2">
            <textarea
              rows={4}
              data-testid="cartridge-paste-input"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Or paste raw adventure scenes / 5E encounter text here for instant conversion..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !pasteText.trim()}
              data-testid="cartridge-ingest-btn"
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Convert & Load Adventure Cartridge
            </button>
          </form>

          {statusMsg && (
            <p data-testid="cartridge-status-msg" className="mt-2.5 rounded-lg border border-emerald-500/40 bg-emerald-950/50 p-2 text-emerald-200">
              {statusMsg}
            </p>
          )}
          {errMsg && (
            <p role="alert" className="mt-2.5 rounded-lg border border-rose-500/40 bg-rose-950/50 p-2 text-rose-200">
              {errMsg}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
