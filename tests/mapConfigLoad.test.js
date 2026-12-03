import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadLeaflet } from '@/utils/mapConfig';

const staleFile = () =>
  Promise.reject(
    new TypeError('Failed to fetch dynamically imported module: /assets/leaflet-x.js'),
  );

afterEach(() => {
  vi.restoreAllMocks();
  window.sessionStorage.clear();
});

describe('carga del mapa', () => {
  it('carga Leaflet bajo demanda', async () => {
    const L = await loadLeaflet();
    expect(typeof L.map).toBe('function');
  });

  it('si el archivo del mapa ya no existe (versión vieja), recarga una vez', async () => {
    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ reload });

    const pending = loadLeaflet(staleFile);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    // Mientras recarga no muestra el error.
    const settled = await Promise.race([
      pending.then(() => 'resuelta'),
      new Promise((resolve) => setTimeout(() => resolve('pendiente'), 20)),
    ]);
    expect(settled).toBe('pendiente');
  });

  it('si ya recargó en esta sesión, deja que el mapa muestre su aviso', async () => {
    window.sessionStorage.setItem('terravalle:recargada-por-version', '1');
    await expect(loadLeaflet(staleFile)).rejects.toThrow(/dynamically imported module/);
  });

  it('otros errores no recargan la página', async () => {
    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ reload });
    await expect(loadLeaflet(() => Promise.reject(new Error('fallo')))).rejects.toThrow('fallo');
    expect(reload).not.toHaveBeenCalled();
  });
});
