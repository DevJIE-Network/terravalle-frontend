import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isStaleChunkError,
  reloadOnceForNewVersion,
  startAppUpdates,
  watchForAppUpdates,
} from '@/utils/appUpdates';

function memoryStorage() {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('versión nueva de la app', () => {
  it('reconoce cuando un archivo de la versión anterior ya no existe', () => {
    expect(
      isStaleChunkError(
        new TypeError('Failed to fetch dynamically imported module: /assets/leaflet-x.js'),
      ),
    ).toBe(true);
    expect(isStaleChunkError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isStaleChunkError(new Error('Cannot read properties of undefined'))).toBe(false);
  });

  it('recarga solo una vez por sesión para no entrar en un ciclo', () => {
    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ reload });
    const storage = memoryStorage();
    expect(reloadOnceForNewVersion(storage)).toBe(true);
    expect(reloadOnceForNewVersion(storage)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('busca versiones nuevas cada hora y al volver a la app', () => {
    vi.useFakeTimers();
    const registration = { update: vi.fn(() => Promise.resolve()) };
    watchForAppUpdates(registration);
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(registration.update).toHaveBeenCalledTimes(1);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(registration.update).toHaveBeenCalledTimes(2);
  });
});

describe('arranque de las actualizaciones', () => {
  it('registra el service worker y vigila versiones nuevas', () => {
    vi.useFakeTimers();
    const registration = { update: vi.fn(() => Promise.resolve()) };
    const register = vi.fn((options) => options.onRegisteredSW('/sw.js', registration));
    startAppUpdates(register);
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ immediate: true }));
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(registration.update).toHaveBeenCalled();
  });

  it('si no puede descargar una parte de la app, recarga para tomar la versión nueva', () => {
    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ reload });
    window.sessionStorage.clear();
    startAppUpdates(() => {});
    const event = new Event('vite:preloadError', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('sin service worker (navegador sin soporte) no falla', () => {
    expect(() => watchForAppUpdates(undefined)).not.toThrow();
  });
});
