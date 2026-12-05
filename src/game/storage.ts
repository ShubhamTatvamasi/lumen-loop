import type { Progress } from './types';

const PROGRESS_KEY = 'lumen-loop:progress:v1';
const SOUND_KEY = 'lumen-loop:sound:v1';
const INTRO_KEY = 'lumen-loop:intro-seen:v1';

export const defaultProgress = (): Progress => ({
  unlocked: 1,
  lastLevel: 1,
  stars: {},
  best: {},
});

export function loadProgress(levelCount: number): Progress {
  if (typeof window === 'undefined') return defaultProgress();
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? '{}') as Partial<Progress>;
    return {
      unlocked: Math.min(levelCount, Math.max(1, Number(parsed.unlocked) || 1)),
      lastLevel: Math.min(levelCount, Math.max(1, Number(parsed.lastLevel) || 1)),
      stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
      best: parsed.best && typeof parsed.best === 'object' ? parsed.best : {},
    };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: Progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // The game remains fully playable when storage is unavailable.
  }
}

export function loadSound() {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveSound(enabled: boolean) {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore private-browsing storage failures.
  }
}

export function hasSeenIntro() {
  try {
    return window.localStorage.getItem(INTRO_KEY) === 'yes';
  } catch {
    return false;
  }
}

export function markIntroSeen() {
  try {
    window.localStorage.setItem(INTRO_KEY, 'yes');
  } catch {
    // Ignore private-browsing storage failures.
  }
}
