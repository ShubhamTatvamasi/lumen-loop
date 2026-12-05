import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  defaultProgress,
  loadProgress,
  PROGRESS_KEY,
  saveProgress,
} from '../src/game/storage';

const values = new Map<string, string>();

beforeEach(() => {
  values.clear();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
});

describe('saved progress parsing', () => {
  it('normalizes fractional levels and bounds lastLevel by unlocked', () => {
    values.set(PROGRESS_KEY, JSON.stringify({
      unlocked: 8,
      lastLevel: 1.5,
      stars: { 1: 3.8, 2: -4, 99: 3, nope: 2 },
      best: { 1: 2.9, 3: 'invalid' },
    }));

    expect(loadProgress(8)).toEqual({
      unlocked: 8,
      lastLevel: 1,
      stars: { 1: 3, 2: 0 },
      best: { 1: 2 },
    });

    values.set(PROGRESS_KEY, JSON.stringify({ unlocked: 2, lastLevel: 8 }));
    expect(loadProgress(8).lastLevel).toBe(2);
  });

  it('falls back safely for malformed JSON', () => {
    values.set(PROGRESS_KEY, '{broken');
    expect(loadProgress(8)).toEqual(defaultProgress());
  });
});

describe('multi-tab progress merging', () => {
  it('does not let a stale tab relock levels or erase scores', () => {
    values.set(PROGRESS_KEY, JSON.stringify({
      unlocked: 2,
      lastLevel: 2,
      stars: { 1: 3 },
      best: { 1: 2 },
    }));

    const merged = saveProgress({ ...defaultProgress(), lastLevel: 1 }, 8);
    expect(merged.unlocked).toBe(2);
    expect(merged.stars).toEqual({ 1: 3 });
    expect(merged.best).toEqual({ 1: 2 });
    expect(JSON.parse(values.get(PROGRESS_KEY)!)).toMatchObject({
      unlocked: 2,
      stars: { 1: 3 },
      best: { 1: 2 },
    });
  });

  it('takes maximum stars and minimum best across writes', () => {
    saveProgress({ unlocked: 3, lastLevel: 2, stars: { 1: 2, 2: 3 }, best: { 1: 6, 2: 4 } }, 8);
    const merged = saveProgress({ unlocked: 2, lastLevel: 1, stars: { 1: 3, 2: 1 }, best: { 1: 4, 2: 7 } }, 8);
    expect(merged).toMatchObject({
      unlocked: 3,
      lastLevel: 1,
      stars: { 1: 3, 2: 3 },
      best: { 1: 4, 2: 4 },
    });
  });
});
