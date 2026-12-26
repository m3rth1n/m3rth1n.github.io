import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Play, Users, Trash2, Check, Download, CheckCircle2, Coffee, Target, TrendingDown } from 'lucide-react';
import { GameSettings } from '../types';
import { useI18n, isDefaultName } from '../i18n';
import { DONATION_URL } from '../config';
import Modal from './Modal';
import HistoryScreen from './HistoryScreen';

interface DartsSetupProps {
  onStartGame: (settings: GameSettings) => void;
  key?: string;
}

const SCORE_PRESETS = [101, 301, 501, 701];
const LEG_OPTIONS = [1, 2, 3]; // legs to win: single, best of 3, best of 5
const LAST_SETUP_KEY = 'segnapunti_freccette_last_setup';

interface LastSetup {
  initialScore: number;
  customScore: string;
  players: string[];
  doubleOut: boolean;
  doubleIn: boolean;
  legsToWin: number;
}

function loadLastSetup(): Partial<LastSetup> {
  try {
    const raw = localStorage.getItem(LAST_SETUP_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function DartsSetup({ onStartGame }: DartsSetupProps) {
  const { t } = useI18n();
  const [last] = useState(loadLastSetup);
  const [initialScore, setInitialScore] = useState<number>(last.initialScore ?? 301);
  const [customScore, setCustomScore] = useState<string>(last.customScore ?? '');
  const [players, setPlayers] = useState<string[]>(
    last.players && last.players.length >= 2 ? last.players : [t.teamDefault(1), t.teamDefault(2)]
  );
  const [doubleOut, setDoubleOut] = useState<boolean>(last.doubleOut ?? false);
  const [doubleIn, setDoubleIn] = useState<boolean>(last.doubleIn ?? false);
  const [legsToWin, setLegsToWin] = useState<number>(last.legsToWin ?? 1);
  const [newPlayerName, setNewPlayerName] = useState<string>('');
  const [showInstallGuide, setShowInstallGuide] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showCoffee, setShowCoffee] = useState<boolean>(false);

  // PWA installation state
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);

  // When the language changes, translate automatic names ("Squadra 1" -> "Team 1")
  useEffect(() => {
    setPlayers(prev => prev.map((name, i) => (isDefaultName(name, i + 1) ? t.teamDefault(i + 1) : name)));
  }, [t]);

  useEffect(() => {
    const isStandaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true;
    setIsStandalone(isStandaloneMode);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    const { outcome } = await installPromptEvent.userChoice;
    if (outcome === 'accepted') setIsInstalled(true);
    setInstallPromptEvent(null);
  };

  const handleAddPlayer = () => {
    const trimmed = newPlayerName.trim();
    setPlayers([...players, trimmed || t.teamDefault(players.length + 1)]);
    setNewPlayerName('');
  };

  const handleRemovePlayer = (index: number) => {
    if (players.length <= 2) return;
    setPlayers(players.filter((_, i) => i !== index));
  };

  const handleUpdatePlayerName = (index: number, name: string) => {
    const updated = [...players];
    updated[index] = name;
    setPlayers(updated);
  };

  const customValue = parseInt(customScore);
  const customValid = !isNaN(customValue) && customValue >= 2 && customValue <= 9999;
  const canStart = initialScore !== 0 || customValid;

  const handleStart = () => {
    if (!canStart) return;
    const finalScore = initialScore === 0 ? customValue : initialScore;
    const names = players.map((p, i) => p.trim() || t.teamDefault(i + 1));
    try {
      const toSave: LastSetup = { initialScore, customScore, players: names, doubleOut, doubleIn, legsToWin };
      localStorage.setItem(LAST_SETUP_KEY, JSON.stringify(toSave));
    } catch {}
    onStartGame({ initialScore: finalScore, doubleOut, doubleIn, legsToWin, playerNames: names });
  };

  const sectionLabel = 'text-xs font-bold uppercase tracking-widest text-slate-600 block';
  const choiceBtn = (active: boolean) =>
    `h-12 font-extrabold rounded-xl transition-colors cursor-pointer border-2 ${
      active ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
    }`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="w-full max-w-lg mx-auto bg-white border border-slate-300 text-slate-900 rounded-3xl p-5 md:p-8 shadow-xl relative isolate overflow-hidden space-y-6"
      id="darts-setup-card"
    >
      <div className="absolute -z-10 right-0 top-0 -translate-y-12 translate-x-12 w-48 h-48 border-[6px] border-slate-100 rounded-full pointer-events-none" />

      {/* Starting score */}
      <div className="space-y-3">
        <label className={sectionLabel}>{t.startingScore}</label>
        <div className="grid grid-cols-5 gap-1.5">
          {SCORE_PRESETS.map((score) => (
            <button
              key={score}
              type="button"
              onClick={() => setInitialScore(score)}
              className={`${choiceBtn(initialScore === score)} text-base font-mono`}
            >
              {score}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setInitialScore(0);
              if (!customScore) setCustomScore('501');
            }}
            className={`${choiceBtn(initialScore === 0)} text-xs uppercase px-1`}
          >
            {t.custom}
          </button>
        </div>

        {initialScore === 0 && (
          <div className="relative">
            <input
              type="number"
              inputMode="numeric"
              placeholder={t.customPlaceholder}
              value={customScore}
              onChange={(e) => setCustomScore(e.target.value)}
              className="w-full h-12 bg-slate-50 border-2 border-slate-300 focus:border-emerald-600 focus:bg-white rounded-xl px-4 text-base text-slate-900 placeholder-slate-400 outline-none"
              autoFocus
            />
            {customValid && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-xs text-emerald-600 font-bold">
                <Check className="w-4 h-4" /> {t.active}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Players */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className={`${sectionLabel} flex items-center gap-1.5`}>
            <Users className="w-4 h-4 text-emerald-600" />
            {t.playersTeams}
          </label>
          <span className="text-[11px] font-bold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-300 font-mono uppercase">
            {t.teamsCount(players.length)}
          </span>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1 scrollbar-thin">
          {players.map((name, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-500 w-6 text-right">#{index + 1}</span>
              <input
                type="text"
                value={name}
                onChange={(e) => handleUpdatePlayerName(index, e.target.value)}
                onFocus={(e) => e.target.select()}
                placeholder={t.teamDefault(index + 1)}
                className="flex-1 min-w-0 h-12 bg-slate-50 border-2 border-slate-300 focus:border-emerald-600 focus:bg-white rounded-xl px-4 text-base text-slate-900 outline-none"
              />
              {players.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemovePlayer(index)}
                  className="w-12 h-12 shrink-0 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                  aria-label={t.removePlayer}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddPlayer();
              }
            }}
            placeholder={t.addTeamPlaceholder}
            className="flex-1 min-w-0 h-12 bg-slate-50 border-2 border-slate-300 focus:border-emerald-600 focus:bg-white rounded-xl px-4 text-sm text-slate-900 outline-none"
          />
          <button
            type="button"
            onClick={handleAddPlayer}
            className="h-12 px-4 shrink-0 bg-slate-100 hover:bg-slate-200 text-emerald-700 font-extrabold rounded-xl text-sm flex items-center gap-1 border-2 border-slate-300 cursor-pointer active:scale-95 uppercase"
          >
            <Plus className="w-4 h-4" />
            {t.addTeam}
          </button>
        </div>
      </div>

      {/* Rules */}
      <div className="space-y-3">
        <label className={`${sectionLabel} flex items-center gap-1.5`}>
          <Target className="w-4 h-4 text-emerald-600" />
          {t.rules}
        </label>
        <div className="space-y-2">
          <Toggle label={t.doubleOut} desc={t.doubleOutDesc} checked={doubleOut} onChange={setDoubleOut} />
          <Toggle label={t.doubleIn} desc={t.doubleInDesc} checked={doubleIn} onChange={setDoubleIn} />
        </div>
      </div>

      {/* Match format */}
      <div className="space-y-3">
        <label className={sectionLabel}>{t.matchFormat}</label>
        <div className="grid grid-cols-3 gap-1.5">
          {LEG_OPTIONS.map(n => (
            <button key={n} type="button" onClick={() => setLegsToWin(n)} className={`${choiceBtn(legsToWin === n)} text-sm px-1 leading-tight`}>
              {n === 1 ? t.legsOne : t.bestOf(n * 2 - 1)}
            </button>
          ))}
        </div>
      </div>

      {/* Start */}
      <button
        type="button"
        onClick={handleStart}
        disabled={!canStart}
        className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black tracking-wider text-base rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] uppercase"
      >
        <Play className="w-5 h-5 fill-current" />
        {t.startGame}
      </button>

      <button
        type="button"
        id="history-btn"
        onClick={() => setShowHistory(true)}
        className="w-full h-12 bg-white hover:bg-slate-100 text-slate-800 font-bold text-sm rounded-xl border-2 border-slate-300 flex items-center justify-center gap-2 cursor-pointer"
      >
        <TrendingDown className="w-4 h-4 text-emerald-600" />
        {t.historyTitle}
      </button>
      {showHistory && <HistoryScreen onClose={() => setShowHistory(false)} />}

      {/* Install + coffee */}
      <div className="pt-3 border-t border-slate-100 space-y-3">
        {installPromptEvent && !isStandalone && !isInstalled && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md uppercase tracking-wide"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            {t.installApp}
          </button>
        )}

        {(isStandalone || isInstalled) && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs leading-tight space-y-1">
              <p className="font-bold text-emerald-900">{t.installedTitle}</p>
              <p className="text-emerald-700 leading-relaxed">{t.installedText}</p>
            </div>
          </div>
        )}

        {!isStandalone && (
          <div className="text-center">
            <p className="text-xs text-slate-500">
              {t.pwaQuestion}{' '}
              <button
                type="button"
                onClick={() => setShowInstallGuide(!showInstallGuide)}
                className="text-emerald-700 font-bold underline underline-offset-2 cursor-pointer py-2"
              >
                {showInstallGuide ? t.pwaHide : t.pwaShow}
              </button>
            </p>
            {showInstallGuide && (
              <ul className="mt-2 text-left bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-xs text-slate-700 leading-relaxed">
                <li><strong className="text-slate-900">{t.pwaGuide1Title}</strong> {t.pwaGuide1}</li>
                <li><strong className="text-slate-900">{t.pwaGuide2Title}</strong> {t.pwaGuide2}</li>
                <li><strong className="text-slate-900">{t.pwaGuide3Title}</strong> {t.pwaGuide3}</li>
              </ul>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowCoffee(true)}
          className="mx-auto h-11 px-4 flex items-center justify-center gap-2 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-sm font-bold cursor-pointer"
        >
          <Coffee className="w-4 h-4" />
          {t.coffee}
        </button>
      </div>

      <AnimatePresence>
        {showCoffee && (
          <Modal onClose={() => setShowCoffee(false)}>
            <div className="text-center space-y-3">
              <div className="w-14 h-14 bg-amber-50 text-amber-700 rounded-full flex items-center justify-center mx-auto border border-amber-200">
                <Coffee className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-black text-slate-900">{t.coffee}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{t.coffeeText}</p>
              {!DONATION_URL && <p className="text-xs text-slate-500 italic">{t.coffeeSoon}</p>}
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {DONATION_URL && (
                <a href={DONATION_URL} target="_blank" rel="noreferrer" className="h-14 bg-amber-500 hover:bg-amber-600 text-white font-black text-base rounded-xl flex items-center justify-center gap-2">
                  <Coffee className="w-5 h-5" /> {t.coffeeGo} · PayPal
                </a>
              )}
              <button type="button" onClick={() => setShowCoffee(false)} className="h-12 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm rounded-xl border border-slate-300 cursor-pointer">
                {t.close}
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-full min-h-14 px-4 py-2.5 flex items-center justify-between gap-3 rounded-xl border-2 text-left cursor-pointer transition-colors ${
        checked ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
      }`}
    >
      <span className="min-w-0">
        <span className="block text-sm font-black text-slate-900">{label}</span>
        <span className="block text-xs text-slate-600">{desc}</span>
      </span>
      <span className={`relative shrink-0 w-12 h-7 rounded-full transition-colors ${checked ? 'bg-emerald-600' : 'bg-slate-300'}`}>
        <span className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}
