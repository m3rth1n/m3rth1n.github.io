// Small helpers for phone features. Every call is best-effort: unsupported browsers simply do nothing.

export function vibrate(pattern: number | number[]) {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch {}
}

let wakeLock: any = null;
let wantLock = false;

async function requestLock() {
  try {
    const wl = (navigator as any).wakeLock;
    if (!wl || document.visibilityState !== 'visible') return;
    wakeLock = await wl.request('screen');
    wakeLock.addEventListener?.('release', () => { wakeLock = null; });
  } catch {
    wakeLock = null;
  }
}

function onVisibility() {
  if (wantLock && document.visibilityState === 'visible' && !wakeLock) requestLock();
}

/** Keeps the screen on while a game is in progress. */
export function keepScreenOn(on: boolean) {
  wantLock = on;
  if (on) {
    document.addEventListener('visibilitychange', onVisibility);
    requestLock();
  } else {
    document.removeEventListener('visibilitychange', onVisibility);
    try { wakeLock?.release?.(); } catch {}
    wakeLock = null;
  }
}
