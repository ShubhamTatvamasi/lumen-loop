import type { LightColor } from './types';

export const COLORS: Record<
  LightColor,
  { hex: string; soft: string; label: string }
> = {
  mint: { hex: '#7ee8c7', soft: '#204c43', label: 'Mint' },
  sky: { hex: '#82aaff', soft: '#263d67', label: 'Sky' },
  coral: { hex: '#ff8a76', soft: '#653a36', label: 'Coral' },
  gold: { hex: '#ffd166', soft: '#5c4d2a', label: 'Gold' },
  violet: { hex: '#c7a0ff', soft: '#493765', label: 'Violet' },
};

export const colorHex = (color: LightColor | null | undefined) =>
  color ? COLORS[color].hex : '#91a39f';
