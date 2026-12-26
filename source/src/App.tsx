import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import { LogOut, RotateCcw } from 'lucide-react';
import DartsSetup from './components/DartsSetup';
import DartsGame from './components/DartsGame';
import DartsStats from './components/DartsStats';
import LanguagePicker from './components/LanguagePicker';
import Modal from './components/Modal';
import logo from './assets/logo.png';
import { GameSettings, GameSnapshot, Player, SavedGame } from './types';
import { useI18n } from './i18n';
import { addMatch, removeMatch } from './utils/archive';
import { keepScreenOn } from './utils/device';

const LOCAL_STORAGE_KEY = 'segnapunti_freccette_game_v2';

function loadSaved(): SavedGame | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.phase === 'playing' && parsed.settings && parsed.game?.players) return parsed;
  } catch (e) {
    console.warn('Could not load saved game:', e);
  }
  return null;
}

function clearSaved() {
  try { localStorage.removeItem(LOCAL_STORAGE_KEY); } catch {}
}

export default function App() {
  const { t, lang } = useI18n();
  const [saved] = useState<SavedGame | null>(loadSaved);
  // The app may have been closed right after the winning dart
  const [savedFinished] = useState(() => !!saved && saved.game.players.some(p => p.legsWon >= saved.settings.legsToWin));
  const [phase, setPhase] = useState<'setup' | 'playing' | 'finished'>(savedFinished ? 'finished' : saved ? 'playing' : 'setup');
  const [settings, setSettings] = useState<GameSettings | null>(saved ? saved.settings : null);
  const [players, setPlayers] = useState<Player[]>(saved ? saved.game.players : []);
  const [resumeData, setResumeData] = useState<{ game: GameSnapshot; history: GameSnapshot[] } | null>(
    saved ? { game: saved.game, history: saved.history || [] } : null
  );
  const [gameKey, setGameKey] = useState(0);
  const [showResumed, setShowResumed] = useState<boolean>(!!saved && !savedFinished);
  const lastHistory = useRef<GameSnapshot[]>(saved?.history || []);
  const matchId = useRef<string | null>(null);

  useEffect(() => {
    if (savedFinished && saved) handleGameFinished(saved.game.players);
  }, []);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);

  useEffect(() => {
    if (!showResumed) return;
    const id = setTimeout(() => setShowResumed(false), 3500);
    return () => clearTimeout(id);
  }, [showResumed]);

  // Each new screen starts from the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  // Keep the phone screen awake during a game
  useEffect(() => {
    keepScreenOn(phase === 'playing');
    return () => keepScreenOn(false);
  }, [phase]);

  const handleStartGame = (gameSettings: GameSettings) => {
    clearSaved();
    setResumeData(null);
    setSettings(gameSettings);
    setPlayers([]);
    setGameKey(k => k + 1);
    setPhase('playing');
  };

  // Called by DartsGame after every turn: saves the whole game so it survives reloads
  const handleGameChange = (game: GameSnapshot, history: GameSnapshot[]) => {
    if (!settings) return;
    lastHistory.current = history;
    setPlayers(game.players);
    try {
      const data: SavedGame = { phase: 'playing', settings, game, history: history.slice(-60) };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error(e);
    }
  };

  const handleGameFinished = (finalPlayers: Player[]) => {
    setPlayers(finalPlayers);
    setPhase('finished');
    clearSaved();
    if (settings) matchId.current = addMatch(settings, finalPlayers);
  };

  // From the final ranking back to the turn before the winning one
  const undoFinish = () => {
    const h = lastHistory.current;
    if (h.length === 0) return;
    if (matchId.current) removeMatch(matchId.current);
    matchId.current = null;
    setResumeData({ game: h[h.length - 1], history: h.slice(0, -1) });
    setGameKey(k => k + 1);
    setPhase('playing');
  };

  // Same players and rules; the next player throws first
  const rematch = () => {
    if (!settings) return;
    handleStartGame({ ...settings, starterIndex: ((settings.starterIndex ?? 0) + 1) % settings.playerNames.length });
  };

  const backToSetup = () => {
    setPhase('setup');
    setSettings(null);
    setPlayers([]);
    setResumeData(null);
    setShowConfirmReset(false);
    clearSaved();
  };

  const statusLabel = phase === 'setup' ? t.statusSetup : phase === 'playing' ? t.statusPlaying : t.statusFinished;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between selection:bg-emerald-600 selection:text-white font-sans">

      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <img src={logo} alt="" width={40} height={40} className="w-10 h-10 shrink-0 rounded-xl" />
          <div className="min-w-0 leading-tight">
            <h1 className="text-lg font-black tracking-wide uppercase text-slate-900 leading-none">
              {t.appTitleA} <span className="text-emerald-600">{t.appTitleB}</span>
            </h1>
            <p className="text-[11px] font-semibold text-slate-500 truncate">{t.tagline}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <LanguagePicker />
          {phase === 'playing' && (
            <button
              type="button"
              onClick={() => setShowConfirmReset(true)}
              className="h-11 px-3.5 flex items-center gap-1.5 bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-800 text-sm font-black uppercase tracking-wide rounded-xl border-2 border-slate-300 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {t.reset}
            </button>
          )}
          {phase !== 'playing' && (
            <button
              type="button"
              onClick={() => setShowExitModal(true)}
              className="h-11 px-3.5 flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-sm font-black uppercase tracking-wide rounded-xl cursor-pointer transition-colors shadow-sm"
            >
              <LogOut className="w-4 h-4" />
              {t.exit}
            </button>
          )}
        </div>
      </header>

      {/* Resumed game toast */}
      {showResumed && phase === 'playing' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none bg-slate-900 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xl max-w-[90vw] text-center">
          {t.resumeNotice}
        </div>
      )}

      <main className="flex-1 flex flex-col justify-center items-center w-full max-w-6xl mx-auto p-2 md:p-4">
        <AnimatePresence mode="wait">
          {phase === 'setup' && (
            <DartsSetup key="setup" onStartGame={handleStartGame} />
          )}

          {phase === 'playing' && settings && (
            <DartsGame
              key={`game-${gameKey}`}
              settings={settings}
              initial={resumeData}
              onChange={handleGameChange}
              onGameFinished={handleGameFinished}
              onReset={() => setShowConfirmReset(true)}
            />
          )}

          {phase === 'finished' && settings && (
            <DartsStats
              key="stats"
              players={players}
              settings={settings}
              onRestart={backToSetup}
              onRematch={rematch}
              onUndo={lastHistory.current.length > 0 ? undoFinish : undefined}
            />
          )}
        </AnimatePresence>
      </main>

      <footer className="py-3 px-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row justify-between items-center gap-1 text-[10px] uppercase tracking-wider font-mono text-slate-600">
        <div className="flex gap-3">
          <span>{statusLabel}</span>
          <span>•</span>
          <span>{t.teams}: {settings?.playerNames.length || 0}</span>
        </div>
        <div className="flex items-center gap-3 text-slate-500"><a href={`privacy.html#${lang}`} target="_blank" rel="noreferrer" className="underline underline-offset-2 py-2">{t.privacy}</a><span>3 Darts v1.5.1</span></div>
      </footer>

      {/* Reset confirmation */}
      <AnimatePresence>
        {showConfirmReset && (
          <Modal onClose={() => setShowConfirmReset(false)}>
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto text-2xl">⚠️</div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">{t.restartTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{t.restartText}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setShowConfirmReset(false)} className="h-12 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm rounded-xl border border-slate-300 cursor-pointer">
                {t.cancel}
              </button>
              <button type="button" onClick={backToSetup} className="h-12 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm rounded-xl cursor-pointer">
                {t.yesRestart}
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Exit */}
      <AnimatePresence>
        {showExitModal && (
          <Modal onClose={() => setShowExitModal(false)}>
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
                <LogOut className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">{t.exitTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{t.exitText}</p>
              <p className="text-xs text-amber-700 leading-relaxed bg-amber-50 border border-amber-200 rounded-lg p-2">{t.exitNote}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setShowExitModal(false)} className="h-12 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm rounded-xl border border-slate-300 cursor-pointer">
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => { window.close(); setShowExitModal(false); }}
                className="h-12 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm rounded-xl cursor-pointer flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                {t.closeExit}
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
