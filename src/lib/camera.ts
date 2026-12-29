import type { ShootingMode } from '../types/camera';

export const ISO_VALUES = [50, 100, 200, 400, 800, 1600, 3200, 6400, 12800];

export const SHUTTER_SPEEDS = [
  '1/8000', '1/4000', '1/2000', '1/1000', '1/500', '1/250', '1/125',
  '1/60', '1/30', '1/15', '1/8', '1/4', '1/2', '1"', '2"', '4"',
  '8"', '15"', '30"', 'BULB',
];

export const VIDEO_RESOLUTIONS = ['4K', '1080p', '720p'];

export const VIDEO_FPS_BY_RESOLUTION: Record<string, string[]> = {
  '4K': ['24', '30', '60'],
  '1080p': ['30', '60', '120', '240'],
  '720p': ['30', '60', '120', '240', '960'],
};

const ALL_VIDEO_FPS = Array.from(new Set(Object.values(VIDEO_FPS_BY_RESOLUTION).flat()));

export function isValidVideoFps(value: unknown): value is string {
  return typeof value === 'string' && ALL_VIDEO_FPS.includes(value);
}

/**
 * Format a shutter-speed label for display. Quoted speeds (e.g. `30"`) and
 * `BULB` already carry their own unit, so only add `s` to plain values.
 */
export function formatShutterSpeed(value: string): string {
  if (value === 'BULB' || value.endsWith('"')) return value;
  return `${value}s`;
}

export function isVideoMode(mode: ShootingMode): boolean {
  return mode === 'video' || mode === 'cinema' || mode === 'slowmo';
}
