import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'motion/react';
import { Trash2, Undo2 } from 'lucide-react';
import { useI18n } from '../i18n';
import { clearMatches, loadMatches, playerTotals } from '../utils/archive';
import Modal from './Modal';

// Full-screen page over the setup screen: totals per player and list of finished matches.
export default function HistoryScreen({ onClose }: { onClose: () => void }) {
  const { t, lang } = useI18n();
  const [matches, setMatches] = useState(loadMatches);
  const [tab, setTab] = useState<'players' | 'matches'>('players');
  const [confirm, setConfirm] = useState(false);

  // The phone's back button closes this page instead of the app. CloseWatcher is used rather than
  // history.pushState: an extra history entry would stop the Exit button from closing the app.
  useEffect(() => {
    const CW = (window as any).CloseWatcher;
    let watcher: any = null;
    try {
      if (CW) { watcher = new CW(); watcher.onclose = () => onClose(); }
    } catch {}
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      if (watcher) { watcher.onclose = null; watcher.destroy(); }
      document.body.style.overflow = prev;
    };
  }, []);

  const totals = playerTotals(matches);
  const cell = (label: string, value: string | number) => (
    <div className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-center min-w-0">
      <span className="block text-xl font-mono font-black text-emerald-700">{value}</span>
      <span className="block text-[11px] font-semibold text-slate-600 leading-tight">{label}</span>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-40 bg-slate-50 text-slate-900 font-sans overflow-y-auto" id="history-screen">
      <div className="sticky top-0 bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-3">
        <button type="button" onClick={onClose}
          className="h-11 px-3.5 shrink-0 flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white text-slate-800 text-sm font-black cursor-pointer">
          <Undo2 className="w-4 h-4" /> {t.back}
        </button>
        <h2 className="text-base font-black leading-tight">{t.historyTitle}</h2>
      </div>

      <div className="max-w-lg mx-auto p-3 space-y-3">
        {matches.length === 0 ? (
          <p className="text-center text-slate-600 py-16 px-6">{t.historyEmpty}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-300">
              {(['players', 'matches'] as const).map(k => (
                <button key={k} type="button" onClick={() => setTab(k)}
                  className={`h-11 text-sm font-bold rounded-lg cursor-pointer ${tab === k ? 'bg-white text-emerald-700 shadow' : 'text-slate-600'}`}>
                  {k === 'players' ? t.players : t.matches}
                </button>
              ))}
            </div>

            {tab === 'players' && totals.map(p => (
              <div key={p.name} className="bg-white border border-slate-300 rounded-2xl p-3.5 space-y-2.5">
                <h3 className="text-base font-black truncate">{p.name}</h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {cell(t.matchesPlayed, p.played)}
                  {cell(t.matchesWon, p.won)}
                  {cell(t.avg, p.average)}
                  {cell(t.maxTurn, p.best)}
                  {cell('100+ / 180', `${p.n100} / ${p.n180}`)}
                  {cell(t.bestCheckout, p.checkout || '–')}
                </div>
              </div>
            ))}

            {tab === 'matches' && [...matches].reverse().map(m => (
              <div key={m.id} className="bg-white border border-slate-300 rounded-2xl p-3.5">
                <div className="flex justify-between text-xs text-slate-600 mb-1.5">
                  <span>{new Date(m.date).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  <span>{m.score}{m.legsToWin > 1 ? ` · ${t.bestOf(m.legsToWin * 2 - 1)}` : ''}</span>
                </div>
                {m.players.map((p, i) => (
                  <div key={i} className={`flex justify-between gap-3 py-1 text-sm ${p.won ? 'font-black text-emerald-700' : 'text-slate-700'}`}>
                    <span className="truncate">{p.name}{p.won ? ' 🏆' : ''}</span>
                    <span className="font-mono shrink-0">
                      {m.legsToWin > 1 ? `${p.legs} · ` : ''}{t.avg} {p.darts ? Math.round((p.points / p.darts) * 30) / 10 : 0}
                    </span>
                  </div>
                ))}
              </div>
            ))}

            <p className="text-center text-xs text-slate-500 pt-2">{t.historyLocal}</p>
            <button type="button" onClick={() => setConfirm(true)}
              className="mx-auto h-11 px-4 flex items-center gap-2 text-sm font-semibold text-rose-700 cursor-pointer">
              <Trash2 className="w-4 h-4" /> {t.historyDelete}
            </button>
          </>
        )}
      </div>

      <AnimatePresence>
        {confirm && (
          <Modal onClose={() => setConfirm(false)}>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-black text-slate-900">{t.historyDelete}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{t.historyDeleteText}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setConfirm(false)} className="h-12 bg-slate-100 text-slate-800 font-bold text-sm rounded-xl border border-slate-300 cursor-pointer">{t.cancel}</button>
              <button type="button" onClick={() => { clearMatches(); setMatches([]); setConfirm(false); }} className="h-12 bg-rose-600 text-white font-bold text-sm rounded-xl cursor-pointer">{t.historyDeleteYes}</button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
