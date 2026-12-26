import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import { Undo2, Redo2, Keyboard, Target, Volume2, VolumeX, Delete } from 'lucide-react';
import { Player, GameSettings, GameSnapshot } from '../types';
import { getCheckoutSuggestion, minDartsToFinish } from '../utils/checkout';
import { useI18n } from '../i18n';
import { vibrate } from '../utils/device';
import Modal from './Modal';

interface DartsGameProps {
  settings: GameSettings;
  initial: { game: GameSnapshot; history: GameSnapshot[] } | null;
  onChange: (game: GameSnapshot, history: GameSnapshot[]) => void;
  onGameFinished: (finalPlayers: Player[]) => void;
  onReset: () => void;
  key?: string;
}

type Mult = 'S' | 'D' | 'T';
type Pending = { kind: 'in' | 'out'; score: number } | null;

const SOUND_KEY = 'segnapunti_freccette_sound';
const UNOBTAINABLE = [163, 166, 169, 172, 173, 175, 176, 178, 179];

function freshPlayers(settings: GameSettings): Player[] {
  return settings.playerNames.map((name, index) => ({
    id: `p-${index}`,
    name,
    scoreHistory: [],
    isBustHistory: [],
    currentScore: settings.initialScore,
    dartsThrown: 0,
    highestTurnScore: 0,
    legsWon: 0,
    legStartIndex: 0,
    hasOpened: !settings.doubleIn,
  }));
}

function clone(g: GameSnapshot): GameSnapshot {
  return {
    ...g,
    players: g.players.map(p => ({ ...p, scoreHistory: [...p.scoreHistory], isBustHistory: [...p.isBustHistory] })),
  };
}

const multValue = (m: Mult) => (m === 'D' ? 2 : m === 'T' ? 3 : 1);

export function playerAverage(player: Player): number {
  // Standard 3-dart average: points scored / darts thrown x 3 (busts score 0 but their darts count)
  if (!player.dartsThrown) return 0;
  return Math.round((player.scoreHistory.reduce((s, x) => s + x, 0) / player.dartsThrown) * 30) / 10;
}

export default function DartsGame({ settings, initial, onChange, onGameFinished, onReset }: DartsGameProps) {
  const { t, speechLang } = useI18n();

  const [game, setGame] = useState<GameSnapshot>(() =>
    initial ? clone(initial.game) : { players: freshPlayers(settings), currentPlayerIndex: settings.starterIndex ?? 0, legStarterIndex: settings.starterIndex ?? 0, legNumber: 1 }
  );
  const [history, setHistory] = useState<GameSnapshot[]>(() => (initial ? initial.history : []));
  const [redoStack, setRedoStack] = useState<GameSnapshot[]>([]);
  const [finished, setFinished] = useState(false);

  const [inputType, setInputType] = useState<'total' | 'darts'>('total');
  const [turnTotalInput, setTurnTotalInput] = useState<string>('');
  const [multiplier, setMultiplier] = useState<Mult>('S');
  const [dartsSelected, setDartsSelected] = useState<{ val: number; mult: Mult }[]>([]);

  const [banner, setBanner] = useState<{ text: string; kind: 'bust' | 'leg' } | null>(null);
  const bannerTimer = useRef<number | undefined>(undefined);
  const finishTimers = useRef<number[]>([]);
  const lastCommit = useRef(0);
  const quickTimer = useRef<number | undefined>(undefined);
  const [pending, setPending] = useState<Pending>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; }
  });

  const { players, currentPlayerIndex } = game;
  const currentPlayer = players[currentPlayerIndex];
  const multiLeg = settings.legsToWin > 1;

  // Save every change so the game survives reloads / screen lock
  useEffect(() => {
    onChange(game, history);
  }, [game, history]);

  // `interrupt` cuts what is being said; otherwise the sentence waits for its turn
  const speak = (text: string, interrupt = false) => {
    if (!soundEnabled) return;
    try {
      if (!('speechSynthesis' in window)) return;
      if (interrupt) window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = speechLang;
      const voice = window.speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(speechLang.slice(0, 2)));
      if (voice) u.voice = voice;
      u.rate = 1.05;
      window.speechSynthesis.speak(u);
    } catch (e) {
      console.warn('Speech synthesis not available', e);
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try { localStorage.setItem(SOUND_KEY, next ? 'on' : 'off'); } catch {}
    if (!next) try { window.speechSynthesis?.cancel(); } catch {}
  };

  const showBanner = (text: string, kind: 'bust' | 'leg', ms = 3000) => {
    window.clearTimeout(bannerTimer.current);
    setBanner({ text, kind });
    bannerTimer.current = window.setTimeout(() => setBanner(null), ms);
  };

  // Announce whose turn it is
  useEffect(() => {
    if (finished) return;
    const id = setTimeout(() => speak(t.sayTurn(currentPlayer.name)), 900);
    return () => clearTimeout(id);
  }, [currentPlayerIndex, game.legNumber, finished]);

  const resetInputs = () => {
    setTurnTotalInput('');
    setDartsSelected([]);
    setMultiplier('S');
  };

  const cancelTimers = () => {
    finishTimers.current.forEach(id => window.clearTimeout(id));
    finishTimers.current = [];
    window.clearTimeout(quickTimer.current);
    quickTimer.current = undefined;
  };
  useEffect(() => cancelTimers, []);

  const finishGame = (finalPlayers: Player[], winnerName: string) => {
    setFinished(true);
    speak(t.sayWinsGame(winnerName));
    finishTimers.current.push(window.setTimeout(() => onGameFinished(finalPlayers), 1800));
  };

  const isValidScore = (score: number) => score >= 0 && score <= 180 && !UNOBTAINABLE.includes(score);

  // Records a finished turn. `score` is what counts (0 if not opened), `isBust` cancels it.
  const commitTurn = (score: number, isBust: boolean, openedNow: boolean, dartsUsed = 3) => {
    if (finished || Date.now() - lastCommit.current < 350) return; // ignore accidental double taps
    lastCommit.current = Date.now();
    setHistory(h => [...h, clone(game)]);
    setRedoStack([]);
    resetInputs();

    const p = currentPlayer;
    const oldScore = p.currentScore;
    const newScore = oldScore - score;
    const updatedPlayer: Player = {
      ...p,
      scoreHistory: [...p.scoreHistory, isBust ? 0 : score],
      isBustHistory: [...p.isBustHistory, isBust],
      currentScore: isBust ? oldScore : newScore,
      dartsThrown: p.dartsThrown + dartsUsed,
      highestTurnScore: isBust ? p.highestTurnScore : Math.max(p.highestTurnScore, score),
      bestCheckout: !isBust && newScore === 0 ? Math.max(p.bestCheckout || 0, oldScore) : p.bestCheckout || 0,
      hasOpened: p.hasOpened || openedNow,
    };
    let nextPlayers = players.map((x, i) => (i === currentPlayerIndex ? updatedPlayer : x));

    if (isBust) {
      showBanner(t.bustMessage(p.name, oldScore), 'bust');
      speak(t.sayBust, true);
      vibrate([90, 60, 90]);
    } else {
      speak(score === 180 ? t.say180 : score === 0 ? t.sayZero : t.sayPoints(score), true);
    }

    // Leg won
    if (!isBust && newScore === 0) {
      nextPlayers = nextPlayers.map((x, i) => (i === currentPlayerIndex ? { ...x, legsWon: x.legsWon + 1 } : x));
      const winner = nextPlayers[currentPlayerIndex];
      vibrate([60, 40, 60, 40, 220]);

      if (winner.legsWon >= settings.legsToWin) {
        setGame({ ...game, players: nextPlayers });
        finishGame(nextPlayers, winner.name);
        return;
      }

      // Start next leg: scores back to the start, next player begins
      const starter = (game.legStarterIndex + 1) % nextPlayers.length;
      nextPlayers = nextPlayers.map(x => ({
        ...x,
        currentScore: settings.initialScore,
        legStartIndex: x.scoreHistory.length,
        hasOpened: !settings.doubleIn,
      }));
      setGame({ players: nextPlayers, currentPlayerIndex: starter, legStarterIndex: starter, legNumber: game.legNumber + 1 });
      showBanner(t.legWonBanner(winner.name), 'leg', 3500);
      speak(t.sayWinsLeg(winner.name));
      return;
    }

    setGame({ ...game, players: nextPlayers, currentPlayerIndex: (currentPlayerIndex + 1) % players.length });
  };

  // ----- Total mode -----
  const evaluateTotal = (score: number, openedNow: boolean) => {
    const newScore = currentPlayer.currentScore - score;
    if (newScore < 0 || (settings.doubleOut && newScore === 1)) {
      commitTurn(score, true, openedNow);
    } else if (newScore === 0) {
      const min = minDartsToFinish(score, settings.doubleOut);
      if (min === null) commitTurn(score, true, openedNow); // e.g. 159: cannot end on a double
      else if (!settings.doubleOut && min === 3) commitTurn(score, false, openedNow);
      else setPending({ kind: 'out', score });
    } else {
      commitTurn(score, false, openedNow);
    }
  };

  const submitTotal = (score: number) => {
    if (finished || !isValidScore(score)) return;
    if (!currentPlayer.hasOpened) {
      if (score === 0) commitTurn(0, false, false);
      else setPending({ kind: 'in', score });
      return;
    }
    evaluateTotal(score, false);
  };

  const answerPending = (yes: boolean, dartsUsed = 3) => {
    const p = pending;
    setPending(null);
    if (!p) return;
    if (p.kind === 'in') {
      if (yes) evaluateTotal(p.score, true);
      else commitTurn(0, false, false); // no double hit: the turn scores nothing
    } else {
      commitTurn(p.score, !yes, false, dartsUsed);
    }
  };

  const handleKeyPress = (key: string) => {
    vibrate(8);
    if (key === 'back') {
      setTurnTotalInput(prev => prev.slice(0, -1));
      return;
    }
    if (turnTotalInput.length >= 3) return;
    const next = (turnTotalInput === '0' ? '' : turnTotalInput) + key;
    setTurnTotalInput(parseInt(next) > 180 ? '180' : next);
  };

  const handleQuickScore = (score: number) => {
    if (quickTimer.current !== undefined || Date.now() - lastCommit.current < 350) return;
    vibrate(8);
    setTurnTotalInput(String(score));
    quickTimer.current = window.setTimeout(() => { quickTimer.current = undefined; submitTotal(score); }, 120);
  };

  // ----- Dart by dart mode -----
  const handleAddDart = (val: number) => {
    if (dartsDone) return;
    vibrate(8);
    setDartsSelected(prev => [...prev, { val, mult: multiplier }]);
    setMultiplier('S');
  };

  const evalDarts = () => {
    let remaining = currentPlayer.currentScore;
    let opened = currentPlayer.hasOpened;
    let openedNow = false;
    let counted = 0;
    let isBust = false;
    let closed = false;

    for (const d of dartsSelected) {
      const value = d.val * multValue(d.mult);
      if (!opened) {
        if (d.mult === 'D' && d.val > 0) {
          opened = true;
          openedNow = true;
        } else {
          continue; // darts before the opening double do not count
        }
      }
      counted += value;
      remaining -= value;
      if (remaining < 0 || (settings.doubleOut && remaining === 1)) { isBust = true; break; }
      if (remaining === 0) {
        if (settings.doubleOut && d.mult !== 'D') isBust = true;
        else closed = true;
        break;
      }
    }
    return { counted, remaining, opened, openedNow, isBust, closed };
  };

  // Live result of the darts entered so far
  const live = evalDarts();
  const dartsDone = dartsSelected.length >= 3 || live.isBust || live.closed;

  const confirmDarts = () => {
    if (dartsSelected.length === 0 || finished) return;
    commitTurn(live.counted, live.isBust, live.openedNow, live.closed ? dartsSelected.length : 3);
  };

  const currentDartsSum = dartsSelected.reduce((s, d) => s + d.val * multValue(d.mult), 0);

  // ----- Undo / redo -----
  const handleUndo = () => {
    if (history.length === 0) return;
    vibrate(15);
    cancelTimers();
    setPending(null);
    setRedoStack(r => [...r, clone(game)]);
    setGame(history[history.length - 1]);
    setHistory(h => h.slice(0, -1));
    setFinished(false);
    setBanner(null);
    resetInputs();
    speak(t.sayUndo, true);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    vibrate(15);
    setHistory(h => [...h, clone(game)]);
    const next = redoStack[redoStack.length - 1];
    setGame(next);
    setRedoStack(r => r.slice(0, -1));
    setBanner(null);
    resetInputs();
    speak(t.sayRedo, true);
    const winner = next.players.find(p => p.legsWon >= settings.legsToWin);
    if (winner) finishGame(next.players, winner.name);
  };

  const dartMode = inputType === 'darts';
  const shownOpened = live.opened;
  const shownScore = live.isBust ? currentPlayer.currentScore : live.remaining;
  const checkout = shownOpened && !dartsDone
    ? getCheckoutSuggestion(shownScore, settings.doubleOut, 3 - dartsSelected.length) : '';
  const typed = turnTotalInput === '' ? null : parseInt(turnTotalInput);
  const typedInvalid = typed !== null && !isValidScore(typed);
  const progressPct = Math.min(100, Math.max(0, Math.round(((settings.initialScore - currentPlayer.currentScore) / settings.initialScore) * 100)));
  const legHistory = currentPlayer.scoreHistory.slice(currentPlayer.legStartIndex);
  const legBusts = currentPlayer.isBustHistory.slice(currentPlayer.legStartIndex);

  const iconBtn = 'w-11 h-11 flex items-center justify-center rounded-xl border-2 transition-colors cursor-pointer disabled:opacity-25 disabled:pointer-events-none';
  const keyBtn = 'h-12 sm:h-14 bg-slate-100 hover:bg-slate-200 active:bg-emerald-600 active:text-white text-slate-950 font-black text-2xl rounded-xl border border-slate-300 cursor-pointer select-none';

  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4" id="darts-game-root">

      {/* HERO: whose turn + remaining score */}
      <section className="order-1 lg:col-span-7 lg:col-start-6 lg:row-start-1 bg-white border border-slate-300 rounded-3xl shadow-md p-3 lg:p-4 relative overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {multiLeg && (
              <span className="text-[11px] font-mono font-bold uppercase bg-slate-900 text-white px-2.5 py-1 rounded-full whitespace-nowrap">
                {t.legLabel(game.legNumber)}
              </span>
            )}
            <span className="text-[11px] font-mono font-bold uppercase bg-white text-slate-700 px-2.5 py-1 rounded-full border border-slate-300">
              {settings.initialScore} · {settings.doubleOut ? t.doubleOut : t.singleOut}{settings.doubleIn ? ` · ${t.doubleIn}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={handleUndo} disabled={history.length === 0} aria-label={t.undo} title={t.undo}
              className={`${iconBtn} text-sky-700 bg-sky-50 border-sky-300 hover:bg-sky-100`}>
              <Undo2 className="w-5 h-5" />
            </button>
            <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} aria-label={t.redo} title={t.redo}
              className={`${iconBtn} text-sky-700 bg-sky-50 border-sky-300 hover:bg-sky-100`}>
              <Redo2 className="w-5 h-5" />
            </button>
            <button type="button" onClick={toggleSound} aria-label={soundEnabled ? t.soundOff : t.soundOn} title={soundEnabled ? t.soundOff : t.soundOn}
              className={`${iconBtn} text-slate-700 bg-white border-slate-300 hover:bg-slate-100`}>
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Phone: name and score on one line, compact. Large screens: big centred score */}
        <div className="flex items-center justify-between gap-3 pt-2 lg:flex-col lg:justify-center lg:gap-0 lg:pt-3">
          <div className="min-w-0 lg:text-center">
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500 lg:hidden">{t.turnOf}</p>
            <p className="text-emerald-700 font-black uppercase text-lg leading-tight truncate lg:text-sm lg:tracking-[0.15em]">
              <span className="hidden lg:inline">{t.turnOf}: </span>{currentPlayer.name}
            </p>
          </div>
          <h3 className="shrink-0 text-6xl lg:text-[130px] font-black leading-none tracking-tighter text-slate-950 font-mono" id="hero-score">
            {shownScore}
          </h3>
        </div>

        {/* In dart-by-dart mode the row keeps its height, so the keys never move while typing */}
        {(!shownOpened || checkout || dartMode) && (
          <div className="flex items-center justify-center mt-2 lg:mt-3 min-h-[38px]">
            {live.isBust ? (
              <span className="inline-block bg-rose-50 border border-rose-400 text-rose-700 rounded-xl px-3 py-1.5 text-sm font-black">{t.bustUpper}</span>
            ) : live.closed ? (
              <span className="inline-block bg-emerald-600 text-white rounded-xl px-3 py-1.5 text-sm font-black">{t.closed}</span>
            ) : !shownOpened ? (
              <span className="inline-block bg-amber-50 border border-amber-300 text-amber-800 rounded-xl px-3 py-1.5 text-sm font-bold">
                {t.notOpened}
              </span>
            ) : checkout && (
              <div className="w-full lg:w-auto flex items-center justify-center gap-2 bg-emerald-50 border border-emerald-500/30 rounded-xl px-3 py-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">{t.checkout}</span>
                <span className="text-base lg:text-lg font-mono font-black text-slate-950">{checkout}</span>
              </div>
            )}
          </div>
        )}

        {banner && (
          <div className={`mt-2 rounded-xl p-2 text-center text-sm font-black ${
            banner.kind === 'bust' ? 'bg-rose-50 border border-rose-400 text-rose-700' : 'bg-emerald-600 text-white'
          }`}>
            {banner.text}
          </div>
        )}

        <div className="mt-3 hidden lg:block">
          <div className="flex justify-between text-[10px] uppercase font-bold text-slate-500 mb-1">
            <span>{t.progress}</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-600 transition-all duration-500" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </section>

      {/* INPUT */}
      <section className="order-2 lg:col-span-7 lg:col-start-6 lg:row-start-2 bg-white border border-slate-300 rounded-3xl shadow-md p-3 space-y-2.5" id="keypad-input-container">
        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-300">
          {(['total', 'darts'] as const).map(mode => (
            <button
              key={mode}
              type="button"
              onClick={() => { setInputType(mode); resetInputs(); }}
              className={`h-10 sm:h-11 text-sm font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer ${
                inputType === mode ? 'bg-white text-emerald-700 shadow' : 'text-slate-600'
              }`}
            >
              {mode === 'total' ? <Keyboard className="w-4 h-4" /> : <Target className="w-4 h-4" />}
              {mode === 'total' ? t.total : t.dartByDart}
            </button>
          ))}
        </div>

        <div className={`border-2 rounded-xl px-3 py-1 flex justify-between items-center ${typedInvalid && inputType === 'total' ? 'border-rose-400 bg-rose-50' : 'border-slate-300 bg-white'}`}>
          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-widest">
            {inputType === 'total' ? t.turnTotal : dartsSelected.length === 0 ? t.dartsSum : (
              <span id="live-hint" className={`text-base normal-case tracking-normal font-mono font-black ${live.isBust ? 'text-rose-700' : 'text-slate-950'}`}>
                {live.isBust ? t.bustUpper : live.closed ? t.closed : `→ ${shownScore}${checkout ? `  ${checkout}` : ''}`}
              </span>
            )}
          </span>
          <span className={`text-2xl sm:text-3xl font-mono font-black ${typedInvalid && inputType === 'total' ? 'text-rose-600' : 'text-emerald-700'}`}>
            {inputType === 'total' ? (turnTotalInput || '0') : currentDartsSum}
          </span>
        </div>
        {inputType === 'total' && typedInvalid && typed !== null && (
          <p className="text-sm font-bold text-rose-600 text-center -mt-1">{t.invalidScore(typed)}</p>
        )}

        {inputType === 'total' ? (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                <button key={num} type="button" onClick={() => handleKeyPress(num)} className={keyBtn}>{num}</button>
              ))}
              <button type="button" onClick={() => handleKeyPress('back')} aria-label={t.del}
                className="h-12 sm:h-14 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 font-black text-sm rounded-xl border border-rose-200 cursor-pointer flex items-center justify-center gap-1 uppercase">
                <Delete className="w-5 h-5" />
              </button>
              <button type="button" onClick={() => handleKeyPress('0')} className={keyBtn}>0</button>
              <button
                type="button"
                onClick={() => typed !== null && submitTotal(typed)}
                disabled={typed === null || typedInvalid || finished}
                className="h-12 sm:h-14 bg-emerald-600 disabled:opacity-30 disabled:pointer-events-none hover:bg-emerald-700 active:bg-emerald-800 text-white font-black text-base rounded-xl cursor-pointer uppercase"
              >
                {t.send}
              </button>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-[11px] font-bold text-slate-600 uppercase tracking-widest">{t.quickScores}</h4>
              <div className="grid grid-cols-6 gap-1.5">
                {[26, 41, 45, 60, 100, 180].map(score => (
                  <button key={score} type="button" onClick={() => handleQuickScore(score)} disabled={finished}
                    className="h-12 bg-slate-100 hover:bg-slate-200 active:bg-emerald-600 active:text-white border border-slate-300 text-slate-800 font-black text-sm rounded-xl cursor-pointer">
                    {score}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* The three darts of this turn */}
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map(idx => {
                const d = dartsSelected[idx];
                const label = d
                  ? d.val === 0 ? t.missShort : d.val === 25 ? (d.mult === 'D' ? t.dBull : t.bull) : `${d.mult !== 'S' ? d.mult : ''}${d.val}`
                  : '–';
                return (
                  <div key={idx} className={`h-12 rounded-xl border-2 flex items-center justify-center font-black text-base ${d ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-dashed border-slate-300 text-slate-400'}`}>
                    {label}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['S', 'D', 'T'] as const).map(m => (
                <button key={m} type="button" onClick={() => setMultiplier(m)}
                  className={`h-12 text-sm font-black rounded-xl border-2 cursor-pointer ${
                    multiplier === m ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-300'
                  }`}>
                  {m === 'S' ? t.x1 : m === 'D' ? t.double : t.triple}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 20 }, (_, i) => i + 1).map(num => (
                <button key={num} type="button" disabled={dartsDone} onClick={() => handleAddDart(num)}
                  className="h-12 bg-slate-50 hover:bg-slate-100 active:bg-emerald-600 active:text-white disabled:opacity-30 text-slate-950 font-black text-lg rounded-xl border border-slate-300 cursor-pointer">
                  {num}
                </button>
              ))}
              <button type="button" disabled={dartsDone || multiplier === 'T'} onClick={() => handleAddDart(25)}
                className="h-12 col-span-2 bg-rose-50 border border-rose-300 hover:bg-rose-100 text-rose-700 disabled:opacity-30 font-black text-sm rounded-xl cursor-pointer">
                {multiplier === 'D' ? t.dBull : t.bull}
              </button>
              <button type="button" disabled={dartsDone} onClick={() => handleAddDart(0)}
                className="h-12 col-span-3 bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 disabled:opacity-30 font-black text-sm rounded-xl cursor-pointer">
                {t.miss}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" disabled={dartsSelected.length === 0} onClick={() => setDartsSelected(p => p.slice(0, -1))}
                className="h-12 bg-slate-100 hover:bg-slate-200 disabled:opacity-35 border border-slate-300 text-sm font-bold uppercase text-slate-700 rounded-xl cursor-pointer">
                {t.removeDart}
              </button>
              <button type="button" disabled={dartsSelected.length === 0 || finished} onClick={confirmDarts}
                className="h-12 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-35 text-white font-black text-sm uppercase rounded-xl cursor-pointer">
                {t.sendTurn}
              </button>
            </div>
          </>
        )}
      </section>

      {/* PLAYERS + HISTORY */}
      <aside className="order-3 lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:row-span-2 bg-slate-50 border border-slate-300 rounded-3xl shadow-md p-3.5 flex flex-col gap-3.5">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t.players}</h2>
        <div className="space-y-2 max-h-[22rem] lg:max-h-none overflow-y-auto pr-1">
          {players.map((p, idx) => {
            const isCurrent = idx === currentPlayerIndex;
            const avg = playerAverage(p);
            const n = p.scoreHistory.length;
            const lastScore = n > p.legStartIndex ? p.scoreHistory[n - 1] : null;
            const lastBust = n > p.legStartIndex ? p.isBustHistory[n - 1] : false;
            return (
              <div
                key={p.id}
                className={`rounded-xl transition-all duration-300 ${
                  isCurrent ? 'animate-active-turn border-[3px] p-3 shadow-lg' : 'bg-white border border-slate-200 p-2.5 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`shrink-0 rounded-full flex items-center justify-center font-black ${
                      isCurrent ? 'w-8 h-8 bg-emerald-600 text-white text-sm' : 'w-6 h-6 bg-slate-200 text-slate-700 text-[11px]'
                    }`}>
                      {idx + 1}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className={`truncate ${isCurrent ? 'text-base font-black uppercase text-slate-950' : 'text-sm font-bold text-slate-700'}`}>
                        {p.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-600">
                        {t.avg}: {avg} • {t.darts}: {p.dartsThrown}
                      </span>
                      {multiLeg && (
                        <span className="flex items-center gap-1 mt-0.5" aria-label={t.legsWon(p.legsWon)}>
                          {Array.from({ length: settings.legsToWin }).map((_, i) => (
                            <span key={i} className={`w-2.5 h-2.5 rounded-full ${i < p.legsWon ? 'bg-emerald-600' : 'bg-slate-300'}`} />
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`font-mono font-black ${isCurrent ? 'text-3xl text-emerald-800' : 'text-xl text-slate-900'}`}>
                      {p.currentScore}
                    </span>
                    {lastScore !== null && (
                      <span className={`font-mono block text-[11px] ${lastBust ? 'text-rose-600 line-through' : 'text-slate-600'}`}>
                        {t.last}: {lastBust ? t.bustShort : lastScore}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-200">
          <h2 className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1.5">
            {t.history} — {currentPlayer.name}
          </h2>
          <div className="space-y-0.5 max-h-32 overflow-y-auto">
            {legHistory.length === 0 ? (
              <p className="text-sm text-slate-500 italic">{t.noThrows}</p>
            ) : (
              legHistory.map((score, i) => (
                <div key={i} className="flex justify-between text-sm py-1 border-b border-slate-200">
                  <span className="text-slate-500">{t.round} {i + 1}</span>
                  <span className={`font-mono ${legBusts[i] ? 'text-rose-600 font-bold' : 'text-slate-800'}`}>
                    {legBusts[i] ? t.bustUpper : t.points(score)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <button type="button" onClick={onReset}
          className="mt-auto h-11 text-sm text-slate-600 hover:text-slate-900 font-semibold underline underline-offset-4 cursor-pointer">
          {t.restartLink}
        </button>
      </aside>

      {/* Double in / double out confirmation */}
      <AnimatePresence>
        {pending && (
          <Modal>
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                <Target className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-black text-slate-900">
                {pending.kind === 'in' ? t.confirmDoubleInTitle : settings.doubleOut ? t.confirmDoubleOutTitle : t.howManyDarts}
              </h3>
              {(pending.kind === 'in' || settings.doubleOut) && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  {pending.kind === 'out' ? t.confirmDoubleOutText(currentPlayer.name) : t.confirmDoubleInText(currentPlayer.name)}
                </p>
              )}
              {pending.kind === 'in' && <p className="text-xs text-slate-500 italic">{t.confirmDoubleInHint}</p>}
            </div>
            {pending.kind === 'out' ? (
              <div className="space-y-2.5" id="finish-darts">
                {settings.doubleOut && <p className="text-sm font-black text-slate-900 text-center">{t.yesHowMany}</p>}
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map(n => (
                    <button key={n} type="button" disabled={n < (minDartsToFinish(pending.score, settings.doubleOut) || 3)} onClick={() => answerPending(true, n)}
                      className="h-14 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-25 text-white font-black text-2xl rounded-xl cursor-pointer">
                      {n}
                    </button>
                  ))}
                </div>
                {settings.doubleOut && (
                  <button type="button" onClick={() => answerPending(false)} className="w-full h-12 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-base rounded-xl border border-slate-300 cursor-pointer">
                    {t.no}
                  </button>
                )}
              </div>
            ) : (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => answerPending(false)} className="h-14 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-base rounded-xl border border-slate-300 cursor-pointer">
                {t.no}
              </button>
              <button type="button" onClick={() => answerPending(true)} className="h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base rounded-xl cursor-pointer">
                {t.yes}
              </button>
            </div>
            )}
            <button type="button" onClick={() => setPending(null)} className="w-full h-10 text-sm text-slate-500 underline cursor-pointer">
              {t.cancel}
            </button>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
