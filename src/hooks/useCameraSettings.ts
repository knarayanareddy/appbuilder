import { useState, useCallback, useEffect, useRef } from 'react';
import type {
  AspectRatio,
  CameraSettings,
  ColorProfile,
  CustomPreset,
  DriveMode,
  FileFormat,
  FlashMode,
  FocusMode,
  GridOverlay,
  MeteringMode,
  ShootingMode,
  StabilizationMode,
  WhiteBalance,
} from '../types/camera';
import {
  ISO_VALUES,
  SHUTTER_SPEEDS,
  VIDEO_FPS_BY_RESOLUTION,
  VIDEO_RESOLUTIONS,
  isValidVideoFps,
} from '../lib/camera';

const STORAGE_KEYS = {
  mode: 'procam-mode',
  settings: 'procam-settings',
  presets: 'procam-presets',
} as const;

const MAX_PRESETS = 50;
const MAX_PRESET_NAME_LENGTH = 60;
const MAX_PRESET_ID_LENGTH = 64;

const defaultSettings: CameraSettings = {
  iso: 100,
  shutterSpeed: '1/125',
  ev: 0,
  whiteBalance: 'Auto',
  kelvin: 5500,
  tint: 0,
  focusMode: 'AF-S',
  focusPeaking: false,
  focusPeakingColor: 'red',
  manualFocus: 50,
  meteringMode: 'Matrix',
  driveMode: 'Single',
  flashMode: 'Auto',
  aspectRatio: '4:3',
  fileFormat: 'JPEG',
  colorProfile: 'Natural',
  zebraStripes: false,
  zebraThreshold: 95,
  histogram: true,
  gridOverlay: 'RuleOfThirds',
  horizonLevel: false,
  liveNoise: false,
  stabilization: 'Standard',
  anamorphic: false,
  videoResolution: '4K',
  videoFps: '30',
  audioLevel: 75,
  windFilter: true,
  stereoAudio: true,
  zoomLevel: 1,
  eyeAF: true,
  faceDetection: true,
  subjectTracking: false,
  nightModeFrames: 8,
  hdrMode: false,
  location: null,
};

const defaultPresets: CustomPreset[] = [
  { id: '1', name: 'Golden Hour', settings: { iso: 200, shutterSpeed: '1/250', ev: 0.3, colorProfile: 'Vivid', whiteBalance: 'Daylight' } },
  { id: '2', name: 'Night Street', settings: { iso: 3200, shutterSpeed: '1/30', ev: -0.3, colorProfile: 'Moody', whiteBalance: 'Tungsten' } },
  { id: '3', name: 'Cinema LOG', settings: { iso: 800, shutterSpeed: '1/50', colorProfile: 'LOG', stabilization: 'Active', anamorphic: true } },
];

const VALID_MODES: ShootingMode[] = [
  'photo', 'video', 'pro', 'night', 'portrait', 'panorama', 'slowmo',
  'timelapse', 'macro', 'astro', 'cinema', 'burst',
];

const VALID_WHITE_BALANCE: WhiteBalance[] = ['Auto', 'Daylight', 'Cloudy', 'Shade', 'Tungsten', 'Fluorescent', 'Kelvin'];
const VALID_METERING: MeteringMode[] = ['Matrix', 'Center', 'Spot'];
const VALID_FOCUS: FocusMode[] = ['AF-S', 'AF-C', 'MF', 'Touch'];
const VALID_DRIVE: DriveMode[] = ['Single', 'Burst', 'Timer-2s', 'Timer-10s'];
const VALID_FLASH: FlashMode[] = ['Auto', 'On', 'Off', 'Red-Eye', 'Fill', 'Slow-Sync'];
const VALID_ASPECT: AspectRatio[] = ['4:3', '16:9', '1:1', '3:2', 'Full'];
const VALID_FORMAT: FileFormat[] = ['JPEG', 'HEIF', 'RAW', 'RAW+JPEG'];
const VALID_COLOR: ColorProfile[] = ['Natural', 'Vivid', 'Portrait', 'Landscape', 'Moody', 'Cinematic', 'B&W', 'Sepia', 'LOG'];
const VALID_STABILIZATION: StabilizationMode[] = ['Off', 'Standard', 'Active'];
const VALID_GRID: GridOverlay[] = ['None', 'RuleOfThirds', 'GoldenRatio', 'Square', 'Diagonal'];
const VALID_PEAKING_COLOR = ['red', 'white', 'yellow'] as const;
const VALID_BOOLEAN_KEYS = [
  'focusPeaking',
  'zebraStripes',
  'histogram',
  'horizonLevel',
  'liveNoise',
  'anamorphic',
  'windFilter',
  'stereoAudio',
  'eyeAF',
  'faceDetection',
  'subjectTracking',
  'hdrMode',
] as const;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function sanitizeLocation(value: unknown): { lat: number; lng: number; alt: number } | null | undefined {
  if (value === null) return null;
  if (!isPlainObject(value)) return undefined;
  const loc = value as Record<string, unknown>;
  if (
    !isFiniteNumber(loc.lat) || loc.lat < -90 || loc.lat > 90 ||
    !isFiniteNumber(loc.lng) || loc.lng < -180 || loc.lng > 180 ||
    !isFiniteNumber(loc.alt)
  ) return undefined;
  return { lat: loc.lat, lng: loc.lng, alt: loc.alt };
}

/**
 * Validate and pick only known CameraSettings fields. Unknown keys and fields
 * with invalid types or values are dropped; the caller merges the result over
 * defaultSettings so every invalid field falls back to its default.
 */
function sanitizeSettings(value: unknown): Partial<CameraSettings> | null {
  if (!isPlainObject(value)) return null;
  const s = value;
  const out: Partial<CameraSettings> = {};

  if (isFiniteNumber(s.iso) && ISO_VALUES.includes(s.iso)) out.iso = s.iso;
  if (isOneOf(s.shutterSpeed, SHUTTER_SPEEDS)) out.shutterSpeed = s.shutterSpeed;
  if (isFiniteNumber(s.ev) && s.ev >= -3 && s.ev <= 3) out.ev = s.ev;
  if (isOneOf(s.whiteBalance, VALID_WHITE_BALANCE)) out.whiteBalance = s.whiteBalance;
  if (isFiniteNumber(s.kelvin) && s.kelvin >= 2300 && s.kelvin <= 10000) out.kelvin = s.kelvin;
  if (isFiniteNumber(s.tint) && s.tint >= -50 && s.tint <= 50) out.tint = s.tint;
  if (isOneOf(s.focusMode, VALID_FOCUS)) out.focusMode = s.focusMode;
  if (isOneOf(s.focusPeakingColor, VALID_PEAKING_COLOR)) out.focusPeakingColor = s.focusPeakingColor;
  if (isFiniteNumber(s.manualFocus) && s.manualFocus >= 0 && s.manualFocus <= 100) out.manualFocus = s.manualFocus;
  if (isOneOf(s.meteringMode, VALID_METERING)) out.meteringMode = s.meteringMode;
  if (isOneOf(s.driveMode, VALID_DRIVE)) out.driveMode = s.driveMode;
  if (isOneOf(s.flashMode, VALID_FLASH)) out.flashMode = s.flashMode;
  if (isOneOf(s.aspectRatio, VALID_ASPECT)) out.aspectRatio = s.aspectRatio;
  if (isOneOf(s.fileFormat, VALID_FORMAT)) out.fileFormat = s.fileFormat;
  if (isOneOf(s.colorProfile, VALID_COLOR)) out.colorProfile = s.colorProfile;
  if (isFiniteNumber(s.zebraThreshold) && s.zebraThreshold >= 70 && s.zebraThreshold <= 100) out.zebraThreshold = s.zebraThreshold;
  if (isOneOf(s.gridOverlay, VALID_GRID)) out.gridOverlay = s.gridOverlay;
  if (isOneOf(s.stabilization, VALID_STABILIZATION)) out.stabilization = s.stabilization;
  if (isOneOf(s.videoResolution, VIDEO_RESOLUTIONS)) out.videoResolution = s.videoResolution;
  if (isValidVideoFps(s.videoFps)) out.videoFps = s.videoFps;
  if (isFiniteNumber(s.audioLevel) && s.audioLevel >= 0 && s.audioLevel <= 100) out.audioLevel = s.audioLevel;
  if (isFiniteNumber(s.zoomLevel) && s.zoomLevel >= 0.6 && s.zoomLevel <= 100) out.zoomLevel = s.zoomLevel;
  if (isFiniteNumber(s.nightModeFrames) && Number.isInteger(s.nightModeFrames) && s.nightModeFrames >= 1 && s.nightModeFrames <= 64) {
    out.nightModeFrames = s.nightModeFrames;
  }
  if (s.location !== undefined) {
    const location = sanitizeLocation(s.location);
    if (location !== undefined) out.location = location;
  }

  for (const key of VALID_BOOLEAN_KEYS) {
    if (typeof s[key] === 'boolean') out[key] = s[key] as never;
  }

  return out;
}

function mergeSettings(loaded: Partial<CameraSettings>): CameraSettings {
  const merged: CameraSettings = { ...defaultSettings, ...loaded };
  const allowed = VIDEO_FPS_BY_RESOLUTION[merged.videoResolution] ?? [];
  if (!allowed.includes(merged.videoFps)) {
    merged.videoFps = allowed.includes('30') ? '30' : (allowed[0] ?? '30');
  }
  return merged;
}

function sanitizePreset(value: unknown): CustomPreset | null {
  if (!isPlainObject(value)) return null;
  if (typeof value.id !== 'string' || value.id.length === 0 || value.id.length > MAX_PRESET_ID_LENGTH) return null;
  if (typeof value.name !== 'string') return null;
  const name = value.name.trim();
  if (name.length === 0 || name.length > MAX_PRESET_NAME_LENGTH) return null;
  const settings = sanitizeSettings(value.settings);
  if (settings === null) return null;
  return { id: value.id, name, settings };
}

function sanitizePresets(value: unknown): CustomPreset[] | null {
  if (!Array.isArray(value)) return null;
  const out: CustomPreset[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (out.length >= MAX_PRESETS) break;
    const preset = sanitizePreset(entry);
    if (!preset || seen.has(preset.id)) continue;
    seen.add(preset.id);
    out.push(preset);
  }
  return out;
}

function loadFromStorage<T>(key: string, fallback: T, sanitize?: (value: unknown) => T | null): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    if (sanitize) {
      const cleaned = sanitize(parsed);
      if (cleaned !== null) return cleaned;
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded or private mode — ignore so the app keeps working.
  }
}

export function clearStoredSettings(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore removal failures.
    }
  });
}

function cloneDefaultPresets(): CustomPreset[] {
  return defaultPresets.map((preset) => ({ ...preset, settings: { ...preset.settings } }));
}

export function useCameraSettings() {
  const [mode, setMode] = useState<ShootingMode>(() =>
    loadFromStorage(STORAGE_KEYS.mode, 'photo', (value): ShootingMode | null =>
      typeof value === 'string' && VALID_MODES.includes(value as ShootingMode) ? (value as ShootingMode) : null
    )
  );
  const [settings, setSettings] = useState<CameraSettings>(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.settings, defaultSettings, (value): CameraSettings | null => {
      const cleaned = sanitizeSettings(value);
      if (cleaned === null) return null;
      return mergeSettings(cleaned);
    });
    return loaded;
  });
  const [isRecording, setIsRecording] = useState(false);
  const [isShooting, setIsShooting] = useState(false);
  const [presets, setPresets] = useState<CustomPreset[]>(() =>
    loadFromStorage(STORAGE_KEYS.presets, cloneDefaultPresets(), (value): CustomPreset[] | null =>
      sanitizePresets(value)
    )
  );

  const presetsRef = useRef(presets);
  const shootingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextPersistRef = useRef(false);

  useEffect(() => {
    presetsRef.current = presets;
  }, [presets]);

  useEffect(() => {
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }
    saveToStorage(STORAGE_KEYS.mode, mode);
    saveToStorage(STORAGE_KEYS.settings, settings);
    saveToStorage(STORAGE_KEYS.presets, presets);
  }, [mode, settings, presets]);

  useEffect(() => () => {
    if (shootingTimerRef.current !== null) {
      clearTimeout(shootingTimerRef.current);
      shootingTimerRef.current = null;
    }
  }, []);

  const updateSetting = useCallback(<K extends keyof CameraSettings>(key: K, value: CameraSettings[K]) => {
    setSettings((prev) => {
      if (key === 'videoResolution') {
        const resolution = value as string;
        const next: CameraSettings = { ...prev, videoResolution: resolution };
        const allowed = VIDEO_FPS_BY_RESOLUTION[resolution] ?? [];
        if (!allowed.includes(next.videoFps)) {
          next.videoFps = allowed.includes('30') ? '30' : (allowed[0] ?? '30');
        }
        return next;
      }
      return { ...prev, [key]: value };
    });
  }, []);

  const applyPreset = useCallback((preset: CustomPreset) => {
    setSettings((prev) => {
      const next = { ...prev, ...preset.settings };
      const allowed = VIDEO_FPS_BY_RESOLUTION[next.videoResolution] ?? [];
      if (!allowed.includes(next.videoFps)) {
        next.videoFps = allowed.includes('30') ? '30' : (allowed[0] ?? '30');
      }
      return next;
    });
  }, []);

  const savePreset = useCallback((name: string): boolean => {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > MAX_PRESET_NAME_LENGTH) return false;
    if (presetsRef.current.length >= MAX_PRESETS) return false;

    const newPreset: CustomPreset = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: trimmed,
      settings: { ...settings },
    };
    presetsRef.current = [...presetsRef.current, newPreset];
    setPresets(presetsRef.current);
    return true;
  }, [settings]);

  const deletePreset = useCallback((id: string) => {
    const next = presetsRef.current.filter((p) => p.id !== id);
    presetsRef.current = next;
    setPresets(next);
  }, []);

  const triggerShutter = useCallback(() => {
    if (shootingTimerRef.current !== null) clearTimeout(shootingTimerRef.current);
    setIsShooting(true);
    shootingTimerRef.current = setTimeout(() => {
      setIsShooting(false);
      shootingTimerRef.current = null;
    }, 300);
  }, []);

  const toggleRecording = useCallback(() => {
    setIsRecording((prev) => !prev);
  }, []);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
  }, []);

  const resetAll = useCallback(() => {
    clearStoredSettings();
    if (shootingTimerRef.current !== null) {
      clearTimeout(shootingTimerRef.current);
      shootingTimerRef.current = null;
    }
    skipNextPersistRef.current = true;
    presetsRef.current = cloneDefaultPresets();
    setMode('photo');
    setSettings({ ...defaultSettings });
    setPresets(presetsRef.current);
    setIsRecording(false);
    setIsShooting(false);
  }, []);

  const getISO = () => ISO_VALUES;
  const getShutterSpeeds = () => SHUTTER_SPEEDS;

  const nextISO = useCallback(() => {
    const idx = ISO_VALUES.indexOf(settings.iso);
    if (idx < 0) return;
    if (idx < ISO_VALUES.length - 1) updateSetting('iso', ISO_VALUES[idx + 1]);
  }, [settings.iso, updateSetting]);

  const prevISO = useCallback(() => {
    const idx = ISO_VALUES.indexOf(settings.iso);
    if (idx < 0) return;
    if (idx > 0) updateSetting('iso', ISO_VALUES[idx - 1]);
  }, [settings.iso, updateSetting]);

  const nextShutter = useCallback(() => {
    const idx = SHUTTER_SPEEDS.indexOf(settings.shutterSpeed);
    if (idx < 0) return;
    if (idx < SHUTTER_SPEEDS.length - 1) updateSetting('shutterSpeed', SHUTTER_SPEEDS[idx + 1]);
  }, [settings.shutterSpeed, updateSetting]);

  const prevShutter = useCallback(() => {
    const idx = SHUTTER_SPEEDS.indexOf(settings.shutterSpeed);
    if (idx < 0) return;
    if (idx > 0) updateSetting('shutterSpeed', SHUTTER_SPEEDS[idx - 1]);
  }, [settings.shutterSpeed, updateSetting]);

  return {
    mode, setMode,
    settings, updateSetting,
    isRecording, toggleRecording, stopRecording,
    isShooting, triggerShutter,
    presets, applyPreset, savePreset, deletePreset,
    resetAll,
    clearStoredSettings,
    getISO, getShutterSpeeds,
    nextISO, prevISO, nextShutter, prevShutter,
  };
}
