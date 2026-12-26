export interface Player {
  id: string;
  name: string;
  scoreHistory: number[]; // Scores obtained in each turn (all legs)
  isBustHistory: boolean[]; // Whether each turn was a bust
  currentScore: number;
  dartsThrown: number;
  highestTurnScore: number;
  legsWon: number;
  legStartIndex: number; // index in scoreHistory where the current leg started
  bestCheckout?: number; // highest score closed in one turn
  hasOpened: boolean; // for Double In: true once the player has hit the opening double
}

export interface GameSettings {
  initialScore: number;
  doubleOut: boolean;
  doubleIn: boolean;
  legsToWin: number; // 1 = single leg, 2 = best of 3, 3 = best of 5
  playerNames: string[];
  starterIndex?: number; // who throws first (rotates on a rematch)
}

export interface GameSnapshot {
  players: Player[];
  currentPlayerIndex: number;
  legStarterIndex: number;
  legNumber: number;
}

export interface SavedGame {
  phase: 'playing';
  settings: GameSettings;
  game: GameSnapshot;
  history: GameSnapshot[];
}
