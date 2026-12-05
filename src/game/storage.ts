import type { Progress } from './types';

export const PROGRESS_KEY = 'lumen-loop:progress:v1';
const SOUND_KEY = 'lumen-loop:sound:v1';
const INTRO_KEY = 'lumen-loop:intro-seen:v1';

export const defaultProgress = (): Progress => ({
  unlocked: 1,
  lastLevel: 1,
  stars: {},
  best: {},
});

function clampInteger(value: unknown, fallback: number, min: number, max: number) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(numeric)));
}

function cleanRecord(value: unknown, levelCount: number, min: number, max: number) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    const levelId = Number(key);
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > levelCount) continue;
    const numeric = Number(raw);
    if (!Number.isFinite(numeric)) continue;
    result[key] = clampInteger(numeric, min, min, max);
  }
  return result;
}

function normalizeProgress(input: Partial<Progress>, levelCount: number): Progress {
  const safeLevelCount = Math.max(1, Math.floor(levelCount));
  const unlocked = clampInteger(input.unlocked, 1, 1, safeLevelCount);
  return {
    unlocked,
    lastLevel: Math.min(
      unlocked,
      clampInteger(input.lastLevel, 1, 1, safeLevelCount),
    ),
    stars: cleanRecord(input.stars, safeLevelCount, 0, 3),
    best: cleanRecord(input.best, safeLevelCount, 1, 9999),
  };
}

export function loadProgress(levelCount: number): Progress {
  if (typeof window === 'undefined') return defaultProgress();
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? '{}') as Partial<Progress>;
    return normalizeProgress(parsed, levelCount);
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: Progress, levelCount: number): Progress {
  const next = normalizeProgress(progress, levelCount);
  const latest = loadProgress(levelCount);
  const stars = { ...latest.stars };
  const best = { ...latest.best };

  for (const [id, value] of Object.entries(next.stars)) {
    stars[id] = Math.max(stars[id] ?? 0, value);
  }
  for (const [id, value] of Object.entries(next.best)) {
    best[id] = best[id] ? Math.min(best[id], value) : value;
  }

  const merged = normalizeProgress({
    unlocked: Math.max(latest.unlocked, next.unlocked),
    lastLevel: next.lastLevel,
    stars,
    best,
  }, levelCount);

  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(merged));
  } catch {
    // The game remains fully playable when storage is unavailable.
  }
  return merged;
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
