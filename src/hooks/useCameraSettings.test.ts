import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCameraSettings, clearStoredSettings } from './useCameraSettings';

beforeEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

describe('useCameraSettings', () => {
  it('defaults to photo mode and default settings', () => {
    const { result } = renderHook(() => useCameraSettings());
    expect(result.current.mode).toBe('photo');
    expect(result.current.settings.iso).toBe(100);
    expect(result.current.settings.shutterSpeed).toBe('1/125');
    expect(result.current.isRecording).toBe(false);
    expect(result.current.isShooting).toBe(false);
  });

  it('updateSetting updates a single setting immutably', () => {
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.updateSetting('iso', 3200);
    });
    expect(result.current.settings.iso).toBe(3200);
    expect(result.current.settings.shutterSpeed).toBe('1/125');
  });

  it('keeps video frame rate compatible when resolution changes', () => {
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.updateSetting('videoResolution', '720p');
      result.current.updateSetting('videoFps', '960');
    });
    expect(result.current.settings.videoFps).toBe('960');
    act(() => {
      result.current.updateSetting('videoResolution', '4K');
    });
    expect(result.current.settings.videoFps).toBe('30');
  });

  it('applyPreset merges preset settings over current state', () => {
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.applyPreset({
        id: 't',
        name: 'Test',
        settings: { iso: 6400, colorProfile: 'LOG' as const },
      });
    });
    expect(result.current.settings.iso).toBe(6400);
    expect(result.current.settings.colorProfile).toBe('LOG');
    expect(result.current.settings.shutterSpeed).toBe('1/125');
  });

  it('savePreset adds a preset and deletePreset removes it by id', () => {
    const { result } = renderHook(() => useCameraSettings());
    let saved = false;
    act(() => {
      saved = result.current.savePreset('My Preset');
    });
    expect(saved).toBe(true);
    expect(result.current.presets.length).toBe(4);
    const id = result.current.presets[3].id;
    act(() => {
      result.current.deletePreset(id);
    });
    expect(result.current.presets.length).toBe(3);
    expect(result.current.presets.find((p) => p.id === id)).toBeUndefined();
  });

  it('savePreset rejects blank, overlong names and the preset cap', () => {
    const { result } = renderHook(() => useCameraSettings());
    let saved = true;
    act(() => {
      saved = result.current.savePreset('   ');
    });
    expect(saved).toBe(false);
    act(() => {
      saved = result.current.savePreset('x'.repeat(61));
    });
    expect(saved).toBe(false);

    for (let i = 0; i < 47; i++) {
      act(() => {
        result.current.savePreset(`Preset ${i}`);
      });
    }
    expect(result.current.presets.length).toBe(50);
    act(() => {
      saved = result.current.savePreset('One too many');
    });
    expect(saved).toBe(false);
    expect(result.current.presets.length).toBe(50);
  });

  it('triggerShutter sets isShooting true then false after 300ms', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.triggerShutter();
    });
    expect(result.current.isShooting).toBe(true);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current.isShooting).toBe(false);
    vi.useRealTimers();
  });

  it('overlapping shutter presses stay active until 300ms after the last press', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.triggerShutter();
    });
    act(() => {
      vi.advanceTimersByTime(200);
      result.current.triggerShutter();
    });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current.isShooting).toBe(true);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current.isShooting).toBe(false);
    vi.useRealTimers();
  });

  it('toggleRecording flips isRecording and stopRecording clears it', () => {
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.toggleRecording();
    });
    expect(result.current.isRecording).toBe(true);
    act(() => {
      result.current.stopRecording();
    });
    expect(result.current.isRecording).toBe(false);
    act(() => {
      result.current.toggleRecording();
    });
    expect(result.current.isRecording).toBe(true);
    act(() => {
      result.current.toggleRecording();
    });
    expect(result.current.isRecording).toBe(false);
  });

  it('falls back to defaults for corrupted or tampered localStorage', () => {
    localStorage.setItem('procam-mode', 'not-a-mode');
    localStorage.setItem('procam-settings', '{broken json');
    localStorage.setItem('procam-presets', 'not-json');
    const { result } = renderHook(() => useCameraSettings());
    expect(result.current.mode).toBe('photo');
    expect(result.current.settings.iso).toBe(100);
    expect(result.current.presets.length).toBe(3);
  });

  it('sanitizes invalid enum, boolean, structure and range values from storage', () => {
    localStorage.setItem('procam-settings', JSON.stringify({
      iso: 9999,
      shutterSpeed: '1/999',
      ev: 99,
      whiteBalance: 'Disco',
      focusMode: 'AF-X',
      gridOverlay: 'Triangles',
      fileFormat: 'PNG',
      colorProfile: 'Neon',
      histogram: 'yes',
      focusPeaking: 1,
      location: { lat: 200, lng: 0, alt: 0 },
      videoResolution: '16K',
      videoFps: '999',
      nightModeFrames: 1.5,
      unknownKey: 'should be ignored',
    }));
    const { result } = renderHook(() => useCameraSettings());
    const s = result.current.settings;
    expect(s.iso).toBe(100);
    expect(s.shutterSpeed).toBe('1/125');
    expect(s.ev).toBe(0);
    expect(s.whiteBalance).toBe('Auto');
    expect(s.focusMode).toBe('AF-S');
    expect(s.gridOverlay).toBe('RuleOfThirds');
    expect(s.fileFormat).toBe('JPEG');
    expect(s.colorProfile).toBe('Natural');
    expect(s.histogram).toBe(true);
    expect(s.focusPeaking).toBe(false);
    expect(s.location).toBeNull();
    expect(s.videoResolution).toBe('4K');
    expect(s.videoFps).toBe('30');
    expect(s.nightModeFrames).toBe(8);
    expect('unknownKey' in s).toBe(false);

    localStorage.setItem('procam-settings', JSON.stringify({
      location: { lat: 37.7749, lng: -122.4194, alt: 10, extra: 'drop' },
    }));
    const { result: located } = renderHook(() => useCameraSettings());
    expect(located.current.settings.location).toEqual({ lat: 37.7749, lng: -122.4194, alt: 10 });
    expect(Object.keys(located.current.settings.location ?? {})).toEqual(['lat', 'lng', 'alt']);
  });

  it('sanitizes stored presets: caps count, drops duplicate ids and overlong names', () => {
    const longName = 'x'.repeat(61);
    localStorage.setItem('procam-presets', JSON.stringify([
      { id: 'a', name: 'Valid', settings: { iso: 200 } },
      { id: 'a', name: 'Duplicate id', settings: { iso: 400 } },
      { id: 'b', name: longName, settings: { iso: 400 } },
      { id: 'c', name: '   ', settings: {} },
      { id: 'd', name: 'Bad settings', settings: 'nope' },
      ...Array.from({ length: 60 }, (_, i) => ({ id: `p${i}`, name: `Preset ${i}`, settings: {} })),
    ]));
    const { result } = renderHook(() => useCameraSettings());
    expect(result.current.presets.length).toBe(50);
    expect(result.current.presets[0].id).toBe('a');
    expect(result.current.presets.filter((p) => p.id === 'a').length).toBe(1);
    expect(result.current.presets.some((p) => p.name === longName)).toBe(false);
    expect(result.current.presets.some((p) => p.id === 'c')).toBe(false);
    expect(result.current.presets.some((p) => p.id === 'd')).toBe(false);
  });

  it('resetAll restores defaults and removes stored keys', () => {
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.setMode('night');
      result.current.updateSetting('iso', 3200);
      result.current.toggleRecording();
      result.current.savePreset('Custom');
    });
    expect(result.current.settings.iso).toBe(3200);
    act(() => {
      result.current.resetAll();
    });
    expect(result.current.mode).toBe('photo');
    expect(result.current.settings.iso).toBe(100);
    expect(result.current.presets.length).toBe(3);
    expect(result.current.isRecording).toBe(false);
    expect(localStorage.getItem('procam-mode')).toBeNull();
    expect(localStorage.getItem('procam-settings')).toBeNull();
    expect(localStorage.getItem('procam-presets')).toBeNull();

    act(() => {
      result.current.updateSetting('iso', 200);
    });
    expect(localStorage.getItem('procam-settings')).not.toBeNull();

    clearStoredSettings();
    expect(localStorage.getItem('procam-mode')).toBeNull();
  });

  it('nextISO/prevISO respect stop-list boundaries', () => {
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.updateSetting('iso', 12800);
    });
    act(() => {
      result.current.nextISO();
    });
    expect(result.current.settings.iso).toBe(12800);
    act(() => {
      result.current.prevISO();
    });
    expect(result.current.settings.iso).toBe(6400);
  });

  it('nextISO/prevISO are no-ops when current value is not a listed stop', () => {
    const { result } = renderHook(() => useCameraSettings());
    act(() => {
      result.current.updateSetting('iso', 9999 as unknown as number);
    });
    act(() => {
      result.current.nextISO();
      result.current.prevISO();
    });
    expect(result.current.settings.iso).toBe(9999);
  });

  it('getISO and getShutterSpeeds return the canonical stop lists', () => {
    const { result } = renderHook(() => useCameraSettings());
    expect(result.current.getISO()).toEqual([50, 100, 200, 400, 800, 1600, 3200, 6400, 12800]);
    expect(result.current.getShutterSpeeds()).toContain('1/125');
    expect(result.current.getShutterSpeeds()).toContain('BULB');
  });
});
