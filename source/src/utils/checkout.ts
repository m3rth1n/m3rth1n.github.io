// Standard checkout suggestions for Darts Double-Out games (scores <= 170)
const CHECKOUT_MAP: Record<number, string> = {
  170: "T20 • T20 • Bull",
  167: "T20 • T19 • Bull",
  164: "T20 • T18 • Bull",
  161: "T20 • T17 • Bull",
  160: "T20 • T20 • D20",
  158: "T20 • T20 • D19",
  157: "T20 • T19 • D20",
  156: "T20 • T20 • D18",
  155: "T20 • T19 • D19",
  154: "T20 • T18 • D20",
  153: "T20 • T19 • D18",
  152: "T20 • T20 • D16",
  151: "T20 • T17 • D20",
  150: "T20 • T18 • D18",
  149: "T20 • T19 • D16",
  148: "T20 • T16 • D20",
  147: "T20 • T17 • D18",
  146: "T20 • T18 • D16",
  145: "T20 • T15 • D20",
  144: "T20 • T20 • D12",
  143: "T20 • T17 • D16",
  142: "T20 • T14 • D20",
  141: "T20 • T15 • D18",
  140: "T20 • T16 • D16",
  139: "T19 • T14 • D20",
  138: "T20 • T18 • D12",
  137: "T17 • T18 • D16",
  136: "T20 • T20 • D8",
  135: "T20 • T15 • D15",
  134: "T20 • T14 • D16",
  133: "T20 • T17 • D11",
  132: "T20 • T16 • D12",
  131: "T20 • T13 • D16",
  130: "T20 • T18 • D8",
  129: "T19 • T16 • D12",
  128: "T18 • T14 • D16",
  127: "T20 • T17 • D8",
  126: "T19 • T19 • D6",
  125: "T18 • T13 • D16",
  124: "T20 • D16 • D16",
  123: "T19 • T16 • D9",
  122: "T18 • T20 • D4",
  121: "T20 • T11 • D14",
  120: "T20 • S20 • D20",
  119: "T19 • S12 • Bull",
  118: "T20 • S18 • D20",
  117: "T20 • S17 • D20",
  116: "T20 • S16 • D20",
  115: "T20 • S15 • D20",
  114: "T20 • S14 • D20",
  113: "T19 • S16 • D20",
  112: "T20 • S12 • D20",
  111: "T20 • S19 • D16",
  110: "T20 • S10 • D20",
  109: "T19 • S20 • D16",
  108: "T19 • S19 • D16",
  107: "T19 • S10 • D20",
  106: "T20 • S10 • D18",
  105: "T20 • S13 • D16",
  104: "T18 • S18 • D16",
  103: "T19 • S10 • D18",
  102: "T20 • S10 • D16",
  101: "T17 • S10 • D20",
  100: "T20 • D20",
  99: "T19 • S10 • D16",
  98: "T20 • D19",
  97: "T19 • D20",
  96: "T20 • D18",
  95: "T19 • D19",
  94: "T18 • D20",
  93: "T19 • D18",
  92: "T20 • D16",
  91: "T17 • D20",
  90: "T18 • D18",
  89: "T19 • D16",
  88: "T16 • D20",
  87: "T17 • D18",
  86: "T18 • D16",
  85: "T15 • D20",
  84: "T20 • D12",
  83: "T17 • D16",
  82: "T14 • D20",
  81: "T15 • D18",
  80: "T20 • D10",
  79: "T13 • D20",
  78: "T18 • D12",
  77: "T15 • D16",
  76: "T20 • D8",
  75: "T17 • D12",
  74: "T14 • D16",
  73: "T19 • D8",
  72: "T16 • D12",
  71: "T13 • D16",
  70: "T18 • D8",
  69: "T15 • D12",
  68: "T16 • D10",
  67: "T17 • D8",
  66: "T14 • D12",
  65: "T15 • D10",
  64: "T16 • D8",
  63: "T13 • D12",
  62: "T10 • D16",
  61: "T15 • D8",
  60: "S20 • D20",
  59: "S19 • D20",
  58: "S18 • D20",
  57: "S17 • D20",
  56: "S16 • D20",
  55: "S15 • D20",
  54: "S14 • D20",
  53: "S13 • D20",
  52: "S12 • D20",
  51: "S19 • D16",
  50: "S18 • D16",
  49: "S17 • D16",
  48: "S16 • D16",
  47: "S15 • D16",
  46: "S14 • D16",
  45: "S13 • D16",
  44: "S12 • D16",
  43: "S11 • D16",
  42: "S10 • D16",
  41: "S9 • D16",
  40: "D20",
  39: "S7 • D16",
  38: "D19",
  37: "S5 • D16",
  36: "D18",
  35: "S3 • D16",
  34: "D17",
  33: "S1 • D16",
  32: "D16",
  31: "S15 • D8",
  30: "D15",
  29: "S13 • D8",
  28: "D14",
  27: "S11 • D8",
  26: "D13",
  25: "S9 • D8",
  24: "D12",
  23: "S7 • D8",
  22: "D11",
  21: "S5 • D8",
  20: "D10",
  19: "S3 • D8",
  18: "D9",
  17: "S1 • D8",
  16: "D8",
  15: "S7 • D4",
  14: "D7",
  13: "S5 • D4",
  12: "D6",
  11: "S3 • D4",
  10: "D5",
  9: "S1 • D4",
  8: "D4",
  7: "S3 • D2",
  6: "D3",
  5: "S1 • D2",
  4: "D2",
  3: "S1 • D1",
  2: "D1"
};

// Single-dart ways to score exactly `v`, best first (single, treble, double, bull)
function oneDart(v: number): string | null {
  if (v >= 1 && v <= 20) return `S${v}`;
  if (v <= 60 && v % 3 === 0 && v > 0) return `T${v / 3}`;
  if (v <= 40 && v % 2 === 0 && v > 0) return `D${v / 2}`;
  if (v === 25) return '25';
  if (v === 50) return 'Bull';
  return null;
}

// Setup darts tried first when more than one dart is needed (highest scoring first)
const SETUP_DARTS: { label: string; value: number }[] = [
  ...Array.from({ length: 20 }, (_, i) => ({ label: `T${20 - i}`, value: 3 * (20 - i) })),
  { label: 'Bull', value: 50 },
  ...Array.from({ length: 20 }, (_, i) => ({ label: `S${20 - i}`, value: 20 - i })),
];

/** Fewest-darts finish for Single Out (any segment can finish). */
function singleOutSuggestion(score: number): string {
  const one = oneDart(score);
  if (one) return one;
  for (const a of SETUP_DARTS) {
    const r = oneDart(score - a.value);
    if (r) return `${a.label} • ${r}`;
  }
  for (const a of SETUP_DARTS) {
    for (const b of SETUP_DARTS) {
      const r = oneDart(score - a.value - b.value);
      if (r) return `${a.label} • ${b.label} • ${r}`;
    }
  }
  return '';
}

// Finishing darts, preferred doubles first
const FINISH_DOUBLES: { label: string; value: number }[] = [
  ...[20, 16, 18, 12, 10, 8, 14, 6, 4, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1].map(n => ({ label: `D${n}`, value: 2 * n })),
  { label: 'Bull', value: 50 },
];

function doubleOutWithin(score: number, darts: number): string {
  const last = FINISH_DOUBLES.find(d => d.value === score);
  if (last) return last.label;
  if (darts < 2) return '';
  for (const d of FINISH_DOUBLES) {
    const r = score - d.value;
    const first = SETUP_DARTS.filter(a => a.value === r).pop(); // a single is easier than a treble
    if (first) return `${first.label} • ${d.label}`;
  }
  return '';
}

const routeLength = (route: string) => route.split(' • ').length;

/**
 * Returns how to check out the given score with the darts left in hand,
 * or "" when it cannot be done.
 */
export function getCheckoutSuggestion(score: number, doubleOut: boolean, dartsLeft = 3): string {
  if (score <= 0 || dartsLeft <= 0) return '';
  const best = doubleOut ? CHECKOUT_MAP[score] || '' : singleOutSuggestion(score);
  if (!best || routeLength(best) <= dartsLeft) return best;
  return doubleOut ? doubleOutWithin(score, dartsLeft) : ''; // single out routes are already the shortest
}

/** Fewest darts that can finish `score`, or null when it is impossible in one turn. */
export function minDartsToFinish(score: number, doubleOut: boolean): number | null {
  for (const n of [1, 2, 3]) if (getCheckoutSuggestion(score, doubleOut, n)) return n;
  return null;
}
