import { CATALOG_FILTER_KEYS } from '@/utils/catalogFilters';
import client from './client';

/**
 * Catálogo público con búsqueda y filtros opcionales.
 * No necesita token ni debe expirar una sesión.
 *
 * Solo se envían los criterios conocidos y con valor: sin filtros la petición es la misma de
 * siempre ({ page, limit }). `serviceIds` viaja como "1,2,3", que es lo que entiende el backend.
 *
 * @param {object} [options]
 * @param {number} [options.page=1]
 * @param {number} [options.limit=12]
 * @param {string} [options.q] Texto en título, municipio o estado.
 * @param {number} [options.propertyTypeId]
 * @param {number} [options.minPrice]
 * @param {number} [options.maxPrice]
 * @param {string} [options.state]
 * @param {string} [options.municipality]
 * @param {number} [options.minLandArea]
 * @param {number} [options.maxLandArea]
 * @param {boolean} [options.hasConstruction]
 * @param {number[]} [options.serviceIds] La propiedad debe tener todos.
 */
export async function getPublicProperties({ page = 1, limit = 12, ...filters } = {}) {
  const params = { page, limit };

  for (const key of CATALOG_FILTER_KEYS) {
    const value = filters[key];
    if (value === undefined || value === null || value === '') continue;
    if (key === 'serviceIds') {
      if (value.length > 0) params.serviceIds = value.join(',');
    } else {
      params[key] = value;
    }
  }

  const { data } = await client.get('/properties', { params, skipAuth: true });

  return { properties: data.properties ?? [], pagination: data.pagination ?? null };
}

/**
 * Catálogo de servicios de TerraValle para el panel de filtros (público, sin token).
 * @returns {Promise<Array<{ id: number, name: string, description: string|null }>>}
 */
export async function getPublicServiceCatalog() {
  const { data } = await client.get('/services', { skipAuth: true });
  return data.services ?? [];
}

/**
 * Ficha pública de una propiedad activa. Responde 404 si no existe y 410 si ya no está disponible.
 * @param {string|number} propertyId
 * @returns {Promise<{ property: object, notes: object }>}
 */
export async function getPublicProperty(propertyId) {
  const { data } = await client.get(`/properties/${propertyId}`, { skipAuth: true });
  return { property: data.property, notes: data.notes ?? {} };
}

/**
 * Vista previa de una propiedad propia: la misma ficha que ven los compradores, más su
 * `status`, aunque sea borrador o esté inactiva.
 * @param {string|number} propertyId
 * @returns {Promise<{ property: object, notes: object }>}
 */
export async function getOwnPropertyPreview(propertyId) {
  const { data } = await client.get(`/properties/mine/${propertyId}/preview`);
  return { property: data.property, notes: data.notes ?? {} };
}

/**
 * Medio de contacto que el vendedor habilitó para una propiedad activa.
 * @param {string|number} propertyId
 * @returns {Promise<{ type: 'phone'|'whatsapp'|'email', value: string }>}
 */
export async function getPropertyContact(propertyId) {
  const { data } = await client.get(`/properties/${propertyId}/contact`, { skipAuth: true });
  return data.contact;
}

/** El alta puede tardar si el servidor estaba inactivo: se le da más tiempo. */
const CREATE_TIMEOUT_MS = 30000;

/**
 * Registra una propiedad. Si la respuesta no llega (tiempo agotado o se cortó la conexión),
 * se reintenta una vez: la API reconoce el mismo alta reciente y devuelve el borrador ya
 * creado en lugar de duplicarlo.
 */
export async function createProperty(payload) {
  try {
    const { data } = await client.post('/properties', payload, { timeout: CREATE_TIMEOUT_MS });
    return data;
  } catch (error) {
    const noResponse = !error.status && ['ECONNABORTED', 'ERR_NETWORK'].includes(error.code);
    if (!noResponse || (typeof navigator !== 'undefined' && navigator.onLine === false))
      throw error;
    const { data } = await client.post('/properties', payload, { timeout: CREATE_TIMEOUT_MS });
    return data;
  }
}

export async function uploadPropertyPhotos(propertyId, photos, onProgress) {
  const formData = new FormData();

  const primaryIndex = photos.findIndex((photo) => photo.isPrimary);

  photos.forEach((photo) => {
    formData.append('photos', photo.file);
  });

  formData.append('primaryIndex', String(primaryIndex >= 0 ? primaryIndex : 0));

  const { data } = await client.post(`/properties/${propertyId}/photos`, formData, {
    // El cliente usa JSON por defecto; con ese encabezado Axios convertiría el FormData en JSON
    // y los archivos no llegarían. Con multipart, el navegador agrega el boundary correcto.
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress(event) {
      if (!event.total) {
        return;
      }

      const percentage = Math.round((event.loaded * 100) / event.total);

      onProgress?.(percentage);
    },
  });

  return data;
}

/*
 * HU-021 · Dimensiones y características de construcción.
 *
 * El backend expone este recurso como «characteristics» y usa sus propios nombres:
 *
 *   GET /properties/:id/characteristics → { characteristics: {...} | null }
 *   PUT /properties/:id/characteristics → { message, characteristics: {...} }
 *
 * El formulario trabaja con `age` y `condition` (excellent/good/fair/needs_repair); la API
 * con `constructionAge` y `generalCondition` (excelente/bueno/regular/malo). La traducción
 * vive solo aquí para que la página y sus utilidades no dependan del contrato.
 */

const CONDITION_TO_API = {
  excellent: 'excelente',
  good: 'bueno',
  fair: 'regular',
  needs_repair: 'malo',
};
const CONDITION_FROM_API = Object.fromEntries(
  Object.entries(CONDITION_TO_API).map(([form, api]) => [api, form]),
);
const FIELD_FROM_API = { constructionAge: 'age', generalCondition: 'condition' };

function toCharacteristicsBody(payload) {
  const { age, condition, ...rest } = payload;
  return {
    ...rest,
    constructionAge: age ?? null,
    generalCondition: condition == null ? null : (CONDITION_TO_API[condition] ?? condition),
  };
}

function fromCharacteristics(characteristics) {
  if (!characteristics) return null;
  const { constructionAge, generalCondition, ...rest } = characteristics;
  return {
    ...rest,
    age: constructionAge ?? null,
    condition:
      generalCondition == null ? null : (CONDITION_FROM_API[generalCondition] ?? generalCondition),
  };
}

/** Renombra los campos de los errores de validación para que se marquen en el formulario. */
function remapValidationErrors(error) {
  const items = Array.isArray(error?.details) ? error.details : error?.details?.errors;
  if (Array.isArray(items)) {
    items.forEach((item) => {
      if (item && FIELD_FROM_API[item.field]) item.field = FIELD_FROM_API[item.field];
    });
  }
  return error;
}

/**
 * Obtiene las dimensiones registradas de una propiedad propia.
 * Si aún no se capturan, devuelve `null` (un 404 de este recurso se toma como "sin datos").
 * @param {string} propertyId
 * @returns {Promise<object|null>}
 */
export async function getPropertyDimensions(propertyId) {
  try {
    const { data } = await client.get(`/properties/${propertyId}/characteristics`);
    return fromCharacteristics(data.characteristics);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

/**
 * Guarda (crea o reemplaza) las dimensiones de una propiedad propia.
 * @param {string} propertyId
 * @param {object} payload Ver `toDimensionsPayload` en `@/utils/propertyDimensions`.
 * @returns {Promise<{ message?: string, dimensions: object|null }>}
 */
export async function savePropertyDimensions(propertyId, payload) {
  try {
    const { data } = await client.put(
      `/properties/${propertyId}/characteristics`,
      toCharacteristicsBody(payload),
    );
    return { message: data.message, dimensions: fromCharacteristics(data.characteristics) };
  } catch (error) {
    throw remapValidationErrors(error);
  }
}

/*
 * HU-022 · Servicios disponibles en la propiedad.
 * Consume las operaciones de HU-006:
 *
 *   GET /services                → { services: [{ id, name, description }] } (catálogo, público)
 *   GET /properties/:id/services → { services: [...] } (selección vigente, solo el dueño)
 *   PUT /properties/:id/services → { message, services: [...] } con { serviceIds: number[] }
 */

/**
 * Detalle de una propiedad propia (HU-008). El backend responde 404/403 si no es del usuario.
 * @param {string} propertyId
 * @returns {Promise<object>}
 */
export async function getMyProperty(propertyId) {
  const { data } = await client.get(`/properties/mine/${propertyId}`);
  return data.property;
}

/**
 * Catálogo de servicios de TerraValle (solo los activos).
 * @returns {Promise<Array<{ id: number, name: string, description: string|null }>>}
 */
export async function getServiceCatalog() {
  const { data } = await client.get('/services');
  return data.services ?? [];
}

/**
 * Servicios registrados actualmente en una propiedad propia.
 * @param {string} propertyId
 * @returns {Promise<Array<{ id: number, name: string, description: string|null }>>}
 */
export async function getPropertyServices(propertyId) {
  const { data } = await client.get(`/properties/${propertyId}/services`);
  return data.services ?? [];
}

/**
 * Reemplaza la selección COMPLETA de servicios de una propiedad propia
 * (lo que no se envía se desmarca; un arreglo vacío quita todos).
 * @param {string} propertyId
 * @param {number[]} serviceIds
 * @returns {Promise<{ message?: string, services: object[] }>}
 */
export async function savePropertyServices(propertyId, serviceIds) {
  const { data } = await client.put(`/properties/${propertyId}/services`, { serviceIds });
  return data;
}

// HU-023 · Ubicación y puntos cercanos: /properties/:id/location, /nearby-place-*

/** Ubicación principal de la propiedad (null si aún no se registra). */
export async function getPropertyLocation(propertyId) {
  try {
    const { data } = await client.get(`/properties/${propertyId}/location`);
    return data.location ?? null;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export async function savePropertyLocation(propertyId, payload) {
  const { data } = await client.put(`/properties/${propertyId}/location`, payload);
  return data;
}

/** Catálogo de categorías de puntos cercanos (ej. Hospital, Escuela). */
export async function getNearbyPlaceCategories() {
  const { data } = await client.get('/properties/nearby-place-categories');
  return data.categories ?? [];
}

export async function getNearbyPlaces(propertyId) {
  const { data } = await client.get(`/properties/${propertyId}/nearby-places`);
  return data.nearbyPlaces ?? [];
}

export async function createNearbyPlace(propertyId, payload) {
  const { data } = await client.post(`/properties/${propertyId}/nearby-places`, payload);
  return data;
}

export async function deleteNearbyPlace(propertyId, placeId) {
  const { data } = await client.delete(`/properties/${propertyId}/nearby-places/${placeId}`);
  return data;
}
