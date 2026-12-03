/*
 * Mantiene la app instalada (PWA) en la versión publicada más reciente.
 *
 * - Busca una versión nueva al abrir la app, cada hora y cada vez que vuelve a primer plano;
 *   con `registerType: 'autoUpdate'` la nueva versión se activa y la página se recarga sola.
 * - Si una parte de la app (p. ej. el mapa) no se puede descargar porque la versión guardada
 *   ya no existe en el servidor tras un despliegue, recarga una sola vez para tomar la nueva.
 */

const RELOAD_FLAG = 'terravalle:recargada-por-version';
const UPDATE_EVERY_MS = 60 * 60 * 1000;

/** Recarga una vez por sesión; devuelve false si ya se intentó (evita ciclos). */
export function reloadOnceForNewVersion(storage = window.sessionStorage) {
  try {
    if (storage.getItem(RELOAD_FLAG)) return false;
    storage.setItem(RELOAD_FLAG, String(Date.now()));
  } catch {
    // Sin sessionStorage (modo privado estricto): se recarga igual una vez.
  }
  window.location.reload();
  return true;
}

/** ¿El error viene de un archivo de la app que ya no existe (versión anterior)? */
export function isStaleChunkError(error) {
  const message = String(error?.message ?? error ?? '');
  return /dynamically imported module|Importing a module script failed|error loading dynamically|Unable to preload CSS|Failed to fetch/i.test(
    message,
  );
}

export function watchForAppUpdates(registration) {
  if (!registration) return;
  const check = () => registration.update().catch(() => {});
  setInterval(check, UPDATE_EVERY_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
}

export function setupAppUpdates() {
  // Vite avisa con este evento cuando no puede descargar una parte de la app.
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    reloadOnceForNewVersion();
  });
}

/**
 * Arranca todo: la recarga por archivos viejos y el registro del service worker.
 * @param {(options: object) => unknown} register `registerSW` de `virtual:pwa-register`.
 */
export function startAppUpdates(register) {
  setupAppUpdates();
  register({
    immediate: true,
    onRegisteredSW(_url, registration) {
      watchForAppUpdates(registration);
    },
  });
}
