import axios from 'axios';
import { API_URL, STORAGE_KEYS } from '@/utils/constants';

/**
 * Cliente HTTP compartido para hablar con terravalle-backend.
 *
 * Úsalo SIEMPRE desde un archivo de servicio (src/api/*.service.js), nunca
 * directamente con axios en una página. Ejemplo:
 *
 *   const { data } = await client.get('/properties');
 *
 * Si la petición falla, el error que recibes en el catch ya trae:
 *   - error.message → texto en español listo para mostrar al usuario
 *   - error.status  → código HTTP (o null si no hubo respuesta)
 *   - error.code    → código de axios ('ECONNABORTED' si se agotó el tiempo de espera)
 *   - error.details → cuerpo de la respuesta del backend (para depurar / validaciones)
 *
 * Opción por petición `skipAuth: true`: no adjunta el token y un 401 NO cierra la sesión
 * (se usa en el login, donde un 401 significa "credenciales incorrectas").
 */
const client = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

/* ------------------------------------------------------------------ */
/* Petición: adjunta el token JWT si hay sesión guardada               */
/* (las peticiones con `skipAuth: true`, como el login, no lo llevan)  */
/* ------------------------------------------------------------------ */
client.interceptors.request.use((config) => {
  const token = config.skipAuth ? null : getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* ------------------------------------------------------------------ */
/* Respuesta: traduce errores técnicos a mensajes entendibles          */
/* ------------------------------------------------------------------ */
const ERROR_MESSAGES = {
  network: 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.',
  timeout:
    'El servidor está tardando en responder (puede estar iniciando). Espera unos segundos e intenta de nuevo; lo que escribiste no se pierde.',
  400: 'Los datos enviados no son válidos. Revisa la información e intenta de nuevo.',
  401: 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'No encontramos lo que buscabas.',
  500: 'Ocurrió un problema en el servidor. Intenta de nuevo más tarde.',
  default: 'Ocurrió un error inesperado. Intenta de nuevo.',
};

// Función que se ejecuta al recibir un 401. El AuthProvider la registra para cerrar sesión.
let onUnauthorized = null;

/**
 * Registra qué hacer cuando el backend responde 401 (sesión inválida).
 * Lo usa AuthProvider; normalmente no necesitas llamarlo tú.
 * @param {(() => void) | null} handler
 */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

/**
 * Errores por campo que manda el backend (`errors: [{ field, message }]`), normalizados.
 * @returns {Array<{ field: string, message: string }>}
 */
export function fieldErrorsFrom(body) {
  const items = Array.isArray(body) ? body : (body?.errors ?? body?.details);
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && typeof item.message === 'string')
    .map((item) => ({ field: String(item.field ?? ''), message: item.message }));
}

/** Mensaje propio del backend (ya viene en español y dice qué pasó), si lo hay. */
function backendMessageOf(body) {
  return typeof body?.message === 'string' && body.message.trim() ? body.message.trim() : null;
}

/** Tiempo extra para el reintento: el servidor puede tardar en «despertar» tras estar inactivo. */
const RETRY_TIMEOUT_MS = 30000;

/**
 * Las consultas (GET) que se quedan sin respuesta se reintentan una vez, con más tiempo:
 * cuando el servidor de Azure lleva un rato sin uso, la primera petición tarda en arrancarlo.
 * Las que guardan datos (POST, PUT, PATCH, DELETE) no se repiten solas para no duplicar nada.
 */
function shouldRetry(error) {
  const config = error.config;
  if (!config || config.retried || error.response) return false;
  if ((config.method ?? 'get').toLowerCase() !== 'get') return false;
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (shouldRetry(error)) {
      return client.request({ ...error.config, retried: true, timeout: RETRY_TIMEOUT_MS });
    }
    const status = error.response?.status ?? null;
    const body = error.response?.data ?? null;
    const backendMessage = backendMessageOf(body);
    const fieldErrors = fieldErrorsFrom(body);
    // Un 401 con sesión es «sesión vencida»; en peticiones públicas (login) el backend explica.
    const sessionExpired = status === 401 && !error.config?.skipAuth;
    let message;

    if (error.code === 'ECONNABORTED') {
      message = ERROR_MESSAGES.timeout;
    } else if (!error.response) {
      message = ERROR_MESSAGES.network;
    } else if (status >= 500) {
      message = ERROR_MESSAGES[500];
    } else if (backendMessage && !sessionExpired) {
      // El backend dice qué falló (p. ej. «La foto x.heic está en formato HEIC...»).
      message =
        fieldErrors.length > 0 && !/revisa/i.test(backendMessage)
          ? `${backendMessage} Revisa los campos marcados.`
          : backendMessage;
    } else {
      message = ERROR_MESSAGES[status] ?? ERROR_MESSAGES.default;
    }

    // Un 401 en una petición pública (ej. login con credenciales incorrectas) no es una sesión vencida.
    if (status === 401 && onUnauthorized && !error.config?.skipAuth) {
      onUnauthorized();
    }

    const friendlyError = new Error(message);
    friendlyError.status = status;
    friendlyError.code = error.code ?? null;
    friendlyError.details = body;
    friendlyError.fieldErrors = fieldErrors;
    return Promise.reject(friendlyError);
  },
);

function getStoredToken() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION));
    return session?.token ?? null;
  } catch {
    return null;
  }
}

export default client;
