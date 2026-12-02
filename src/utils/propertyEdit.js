import { PROPERTY_TYPES } from './constants';
import {
  descriptionError,
  parsePriceInput,
  priceError,
  propertyTypeError,
  titleError,
} from './propertyRules';

/**
 * Lógica pura de la edición de datos generales de una propiedad (HU-024, reglas de HU-008).
 * Las reglas de cada campo están en `propertyRules.js` (las mismas que en el alta).
 * Descripción y precio pueden quitarse dejándolos vacíos.
 */

export { DESCRIPTION_MAX, TITLE_MAX, TITLE_MIN } from './propertyRules';

export const EMPTY_EDIT_FORM = {
  title: '',
  propertyTypeId: '',
  description: '',
  publicationPrice: '',
};

/** Convierte la propiedad del backend en valores de formulario (texto). */
export function formFromProperty(property) {
  if (!property) return { ...EMPTY_EDIT_FORM };
  const text = (value) => (value === null || value === undefined ? '' : String(value));
  return {
    title: text(property.title),
    propertyTypeId: text(property.propertyTypeId),
    description: text(property.description),
    publicationPrice: text(property.publicationPrice),
  };
}

/** @returns {Record<string, string>} errores por campo ({} si todo es válido) */
export function validateEditForm(form) {
  const found = {
    title: titleError(form.title),
    propertyTypeId: propertyTypeError(form.propertyTypeId, PROPERTY_TYPES),
    description: descriptionError(form.description),
    publicationPrice: priceError(form.publicationPrice),
  };
  return Object.fromEntries(Object.entries(found).filter(([, message]) => message));
}

/** Valores normalizados tal como se envían al backend (para comparar y para armar el cuerpo). */
function normalize(form) {
  return {
    title: form.title.trim(),
    propertyTypeId: Number(form.propertyTypeId),
    description: form.description.trim() || null,
    publicationPrice: parsePriceInput(form.publicationPrice),
  };
}

/**
 * Cuerpo del PATCH: SOLO lo que cambió respecto al formulario guardado.
 * ({} significa "sin cambios": el backend rechaza un PATCH vacío, así que no se envía.)
 */
export function toChanges(form, baseline) {
  const next = normalize(form);
  const previous = normalize(baseline);
  const changes = {};
  for (const key of Object.keys(next)) {
    if (next[key] !== previous[key]) changes[key] = next[key];
  }
  return changes;
}

export const hasChanges = (form, baseline) => Object.keys(toChanges(form, baseline)).length > 0;
