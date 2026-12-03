import { afterEach, describe, expect, it, vi } from 'vitest';
import { GEOLOCATION_MESSAGES, getCurrentPosition } from '@/utils/geolocation';

function mockGeolocation(impl) {
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: impl } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ubicación actual del dispositivo', () => {
  it('devuelve latitud, longitud y precisión redondeada', async () => {
    mockGeolocation((ok) =>
      ok({ coords: { latitude: 20.6534, longitude: -105.2253, accuracy: 12.7 } }),
    );
    await expect(getCurrentPosition()).resolves.toEqual({
      latitude: 20.6534,
      longitude: -105.2253,
      accuracy: 13,
    });
  });

  it.each([
    [1, GEOLOCATION_MESSAGES.denied],
    [2, GEOLOCATION_MESSAGES.unavailable],
    [3, GEOLOCATION_MESSAGES.timeout],
  ])('el error %i se explica en español', async (code, message) => {
    mockGeolocation((_ok, fail) => fail({ code }));
    await expect(getCurrentPosition()).rejects.toThrow(message);
  });

  it('sin soporte del navegador lo dice claramente', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: undefined });
    await expect(getCurrentPosition()).rejects.toThrow(GEOLOCATION_MESSAGES.unsupported);
  });
});
