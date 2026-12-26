import { GameSettings, Player } from '../types';

// Finished matches, stored only on this device.
const KEY = 'segnapunti_freccette_matches';
const MAX = 500;

export interface MatchPlayer {
  name: string;
  won: boolean;
  legs: number;
  points: number;
  darts: number;
  best: number;      // highest turn
  n100: number;      // turns of 100+
  n180: number;
  checkout: number;  // highest checkout, 0 = none
}
export interface Match {
  id: string;
  date: number;
  score: number;
  legsToWin: number;
  players: MatchPlayer[];
}
export interface PlayerTotals {
  name: string;
  played: number;
  won: number;
  average: number;
  best: number;
  n100: number;
  n180: number;
  checkout: number;
}

export function loadMatches(): Match[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter(m => m && Array.isArray(m.players)) : [];
  } catch {
    return [];
  }
}

function save(list: Match[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch (e) { console.warn(e); }
}

export function addMatch(settings: GameSettings, players: Player[]): string {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  save([...loadMatches(), {
    id,
    date: Date.now(),
    score: settings.initialScore,
    legsToWin: settings.legsToWin,
    players: players.map(p => ({
      name: p.name,
      won: p.legsWon >= settings.legsToWin,
      legs: p.legsWon,
      points: p.scoreHistory.reduce((a, b) => a + b, 0),
      darts: p.dartsThrown,
      best: p.highestTurnScore,
      n100: p.scoreHistory.filter(s => s >= 100).length,
      n180: p.scoreHistory.filter(s => s === 180).length,
      checkout: p.bestCheckout || 0,
    })),
  }]);
  return id;
}

export function removeMatch(id: string) {
  save(loadMatches().filter(m => m.id !== id));
}

export function clearMatches() {
  try { localStorage.removeItem(KEY); } catch {}
}

/** Totals per player; the same name (ignoring case) is the same player. */
export function playerTotals(matches: Match[]): PlayerTotals[] {
  const map = new Map<string, PlayerTotals & { points: number; darts: number }>();
  for (const m of matches) {
    for (const p of m.players) {
      const key = p.name.trim().toLowerCase();
      const x = map.get(key) || { name: p.name, played: 0, won: 0, average: 0, best: 0, n100: 0, n180: 0, checkout: 0, points: 0, darts: 0 };
      x.name = p.name;
      x.played++;
      if (p.won) x.won++;
      x.points += p.points;
      x.darts += p.darts;
      x.best = Math.max(x.best, p.best);
      x.n100 += p.n100;
      x.n180 += p.n180;
      x.checkout = Math.max(x.checkout, p.checkout);
      map.set(key, x);
    }
  }
  return [...map.values()]
    .map(x => ({ ...x, average: x.darts ? Math.round((x.points / x.darts) * 30) / 10 : 0 }))
    .sort((a, b) => b.won - a.won || b.average - a.average);
}
