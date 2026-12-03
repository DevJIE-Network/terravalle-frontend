import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadConfig(key) {
  vi.resetModules();
  vi.stubEnv('VITE_MAP_TILES_KEY', key);
  return import('@/utils/mapConfig');
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('capa del mapa', () => {
  it('sin llave usa OpenStreetMap y envía el Referer', async () => {
    const config = await loadConfig('');
    expect(config.TILE_PROVIDER).toBe('osm');
    expect(config.TILE_URL).toBe('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(config.TILE_OPTIONS.referrerPolicy).toBe('strict-origin-when-cross-origin');
    expect(config.TILE_CREDIT).toBe('© colaboradores de OpenStreetMap');
  });

  it('con llave usa CARTO Voyager y da crédito a CARTO', async () => {
    const config = await loadConfig(' abc123 ');
    expect(config.TILE_PROVIDER).toBe('carto');
    expect(config.TILE_URL).toBe(
      'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=abc123',
    );
    expect(config.TILE_ATTRIBUTION).toContain('CARTO');
    expect(config.TILE_CREDIT).toContain('© CARTO');
  });
});
