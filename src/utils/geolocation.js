/**
 * Ubicación actual del dispositivo (API de geolocalización del navegador) con mensajes claros.
 * El navegador pide permiso la primera vez; solo se llama cuando el usuario toca el botón,
 * nunca al abrir la pantalla.
 */

export const GEOLOCATION_MESSAGES = {
  unsupported:
    'Tu navegador no permite obtener la ubicación. Marca el punto en el mapa o escribe las coordenadas.',
  denied:
    'No diste permiso para usar tu ubicación. Actívalo en la configuración del navegador (en iPhone: Ajustes › Privacidad › Localización › Safari) y vuelve a intentarlo, o marca el punto en el mapa.',
  unavailable:
    'No pudimos obtener tu ubicación. Revisa que el GPS o la ubicación del dispositivo estén activados.',
  timeout: 'Tu dispositivo tardó demasiado en dar la ubicación. Intenta de nuevo al aire libre.',
};

/**
 * @returns {Promise<{ latitude: number, longitude: number, accuracy: number }>}
 * Rechaza con un Error cuyo `message` ya se puede mostrar al usuario.
 */
export function getCurrentPosition({ timeout = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    const geo = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo || (typeof window !== 'undefined' && window.isSecureContext === false)) {
      reject(new Error(GEOLOCATION_MESSAGES.unsupported));
      return;
    }
    geo.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: Math.round(position.coords.accuracy ?? 0),
        }),
      (error) => {
        const key = error?.code === 1 ? 'denied' : error?.code === 3 ? 'timeout' : 'unavailable';
        reject(new Error(GEOLOCATION_MESSAGES[key]));
      },
      { enableHighAccuracy: true, timeout, maximumAge: 0 },
    );
  });
}
