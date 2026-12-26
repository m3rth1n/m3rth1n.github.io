import React from 'react';
import { motion } from 'motion/react';
import { Trophy, RefreshCw, RotateCcw, Undo2, Star, TrendingDown, Target } from 'lucide-react';
import { Player, GameSettings } from '../types';
import { useI18n } from '../i18n';
import { playerAverage } from './DartsGame';

interface DartsStatsProps {
  players: Player[];
  settings: GameSettings;
  onRestart: () => void;
  onRematch: () => void;
  onUndo?: () => void;
  key?: string;
}

export default function DartsStats({ players, settings, onRestart, onRematch, onUndo }: DartsStatsProps) {
  const { t } = useI18n();
  const legsToWin = settings.legsToWin || 1;
  const multiLeg = legsToWin > 1;
  const legsOf = (p: Player) => p.legsWon ?? (p.currentScore === 0 ? 1 : 0);
  const isWinnerP = (p: Player) => legsOf(p) >= legsToWin;
  const winner = players.find(isWinnerP) || players[0];
  // The chart shows the last leg only
  const legTurns = (p: Player) => ({
    scores: p.scoreHistory.slice(p.legStartIndex || 0),
    busts: p.isBustHistory.slice(p.legStartIndex || 0),
  });

  // Sort players by final standing (winner first, then lowest score)
  const rankedPlayers = [...players].sort((a, b) => {
    if (isWinnerP(a) !== isWinnerP(b)) return isWinnerP(a) ? -1 : 1;
    if (legsOf(b) !== legsOf(a)) return legsOf(b) - legsOf(a);
    return a.currentScore - b.currentScore;
  });

  // Calculate Average Per Turn (3 darts)
  const getPlayerAverage = playerAverage;

  // Generate responsive SVG progression chart
  // This plots each player's score starting from initialScore down to currentScore over turns.
  const renderProgressionChart = () => {
    // Find maximum turns played by any player
    const maxTurns = Math.max(...players.map(p => legTurns(p).scores.length), 1);
    
    // Chart dimensions
    const width = 500;
    const height = 240;
    const padding = 35;
    
    // Colors for lines
    const colors = [
      '#059669', // Emerald (Emerald 600)
      '#2563eb', // Blue
      '#db2777', // Pink
      '#d97706', // Amber
      '#7c3aed', // Purple
      '#dc2626', // Red
      '#0891b2', // Cyan
      '#0d9488', // Teal
    ];

    // Helper to generate points string
    const generatePoints = (player: Player) => {
      let score = settings.initialScore;
      const points: { x: number; y: number }[] = [];
      
      // Start point (turn 0)
      points.push({
        x: padding,
        y: padding + ((settings.initialScore - score) / settings.initialScore) * (height - 2 * padding)
      });

      const lt = legTurns(player);
      lt.scores.forEach((turnScore, index) => {
        const isBust = lt.busts[index];
        if (!isBust) {
          score -= turnScore;
        }
        
        const x = padding + ((index + 1) / maxTurns) * (width - 2 * padding);
        const y = padding + ((settings.initialScore - Math.max(0, score)) / settings.initialScore) * (height - 2 * padding);
        points.push({ x, y });
      });

      return points;
    };

    return (
      <div className="bg-white rounded-2xl p-4 border border-slate-300 space-y-3 shadow-sm">
        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-bold uppercase tracking-wider">
          <TrendingDown className="w-4 h-4 text-emerald-600" />
          {multiLeg ? t.progressionLastLeg : t.progression}
        </div>

        <div className="relative w-full overflow-x-auto pb-1">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[400px] h-60 text-slate-700 font-mono text-[9px]"
          >
            {/* Grid lines (horizontal) */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const scoreLabel = Math.round(settings.initialScore * (1 - ratio));
              const y = padding + ratio * (height - 2 * padding);
              return (
                <g key={ratio} className="opacity-70">
                  <line
                    x1={padding}
                    y1={y}
                    x2={width - padding}
                    y2={y}
                    stroke="#cbd5e1"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text x={padding - 8} y={y + 3} textAnchor="end" fill="#475569" className="font-semibold">
                    {scoreLabel}
                  </text>
                </g>
              );
            })}

            {/* Grid lines (vertical, per turn) */}
            {Array.from({ length: maxTurns + 1 }).map((_, index) => {
              const x = padding + (index / maxTurns) * (width - 2 * padding);
              return (
                <g key={index} className="opacity-60">
                  <line
                    x1={x}
                    y1={padding}
                    x2={x}
                    y2={height - padding}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text x={x} y={height - padding + 12} textAnchor="middle" fill="#475569" className="font-semibold">
                    T{index}
                  </text>
                </g>
              );
            })}

            {/* Plot player lines */}
            {players.map((p, idx) => {
              const points = generatePoints(p);
              const color = colors[idx % colors.length];
              
              // Generate path definition string
              const dStr = points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');

              return (
                <g key={p.id}>
                  {/* Glowing background line */}
                  <path
                    d={dStr}
                    fill="none"
                    stroke={color}
                    strokeWidth="4"
                    className="opacity-10 blur-[1px]"
                  />
                  {/* Main solid line */}
                  <motion.path
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1.2, ease: "easeInOut" }}
                    d={dStr}
                    fill="none"
                    stroke={color}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Points circles */}
                  {points.map((pt, pIdx) => (
                    <circle
                      key={pIdx}
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      fill="#ffffff"
                      stroke={color}
                      strokeWidth="2.5"
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center pt-2 border-t border-slate-250">
          {players.map((p, idx) => {
            const color = colors[idx % colors.length];
            return (
              <div key={p.id} className="flex items-center gap-1.5 text-xs font-semibold">
                <span className="w-3 h-1.5 rounded-full block" style={{ backgroundColor: color }} />
                <span className="text-slate-800">{p.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-4xl mx-auto space-y-6"
      id="darts-stats-root"
    >
      {/* Winner Celebration Banner */}
      <div className="bg-gradient-to-br from-emerald-50 via-white to-slate-50 border border-emerald-500/20 rounded-3xl p-6 md:p-8 text-center space-y-4 shadow-md relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-500/5 via-transparent to-transparent pointer-events-none" />
        
        <div className="inline-flex items-center justify-center p-4 bg-emerald-100 text-emerald-700 rounded-full border border-emerald-500/20 shadow-sm shadow-emerald-500/5">
          <Trophy className="w-10 h-10 animate-bounce text-emerald-600" />
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-[0.25em] block">
            {t.winner}
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-slate-950 uppercase tracking-tight">
            {winner.name} 🎉
          </h1>
          <p className="text-xs md:text-sm text-slate-600 max-w-md mx-auto">
            {t.winnerText}
          </p>
        </div>

        <div className="relative max-w-sm mx-auto space-y-2">
          <button type="button" id="rematch-btn" onClick={onRematch}
            className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer uppercase">
            <RefreshCw className="w-5 h-5" /> {t.rematch}
          </button>
          <button type="button" id="new-game-btn" onClick={onRestart}
            className="w-full h-12 bg-white hover:bg-slate-100 text-slate-800 font-bold text-sm rounded-xl border-2 border-slate-300 flex items-center justify-center gap-2 cursor-pointer">
            <RotateCcw className="w-4 h-4" /> {t.newGame}
          </button>
          {onUndo && (
            <button type="button" id="undo-finish-btn" onClick={onUndo}
              className="w-full h-11 text-sm font-semibold text-sky-700 flex items-center justify-center gap-2 cursor-pointer">
              <Undo2 className="w-4 h-4" /> {t.undo}
            </button>
          )}
        </div>
      </div>

      {/* Main Leaderboard & Performance Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Ranked Players List */}
        <div className="bg-white border border-slate-300 rounded-3xl p-6 shadow-md space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-600 border-b border-slate-200 pb-3 flex items-center gap-1.5">
            <Star className="w-4 h-4 text-emerald-600" />
            {t.finalRanking}
          </h2>

          <div className="space-y-3">
            {rankedPlayers.map((p, index) => {
              const isWinner = isWinnerP(p);
              const avg = getPlayerAverage(p);
              
              return (
                <div
                  key={p.id}
                  className={`p-4 rounded-xl border flex items-center justify-between ${
                    isWinner
                      ? 'bg-emerald-50 border-emerald-500/30 shadow-sm'
                      : 'bg-slate-50 border-slate-200 shadow-sm'
                  }`}
                  id={`final-standing-${index}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded flex items-center justify-center font-mono text-xs font-black ${
                      index === 0 ? 'bg-amber-100 text-amber-700 border border-amber-300' :
                      index === 1 ? 'bg-slate-200 text-slate-700 border border-slate-300' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-950">{p.name}</h3>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {t.dartsThrownN(p.dartsThrown)}{multiLeg ? ` • ${t.legsWon(legsOf(p))}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-slate-700 block">
                      {t.avg}: {avg}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-700 font-bold uppercase tracking-wider">
                      {isWinner ? t.closed : t.left(p.currentScore)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Highlight Stats Cards */}
        <div className="bg-white border border-slate-300 rounded-3xl p-6 shadow-md flex flex-col justify-between space-y-6">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-600 border-b border-slate-200 pb-3 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-emerald-600" />
              {t.records}
            </h2>

            <div className="grid grid-cols-2 gap-4 pt-4">
              {/* Highest Turn */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center shadow-sm">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                  {t.maxTurn}
                </span>
                {(() => {
                  const maxTurnPlayer = [...players].sort((a, b) => b.highestTurnScore - a.highestTurnScore)[0];
                  return (
                    <div className="mt-1">
                      <span className="text-2xl font-mono font-black text-emerald-700 block">
                        {maxTurnPlayer?.highestTurnScore || 0}
                      </span>
                      <span className="text-[10px] text-slate-600 truncate block font-semibold">
                        {maxTurnPlayer?.name}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* Best Turn Average */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center shadow-sm">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                  {t.maxAvg}
                </span>
                {(() => {
                  const bestAvgPlayer = [...players].sort((a, b) => getPlayerAverage(b) - getPlayerAverage(a))[0];
                  return (
                    <div className="mt-1">
                      <span className="text-2xl font-mono font-black text-emerald-700 block">
                        {getPlayerAverage(bestAvgPlayer)}
                      </span>
                      <span className="text-[10px] text-slate-600 truncate block font-semibold">
                        {bestAvgPlayer?.name}
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Score Progression Chart Panel */}
      {renderProgressionChart()}

    </motion.div>
  );
}
