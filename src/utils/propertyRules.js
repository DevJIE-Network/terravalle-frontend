/*
 * Reglas de los datos generales de una propiedad (alta y edición). Los mensajes son los
 * mismos que devuelve el backend, para que el usuario vea el mismo texto en ambos casos.
 */

export const TITLE_MIN = 3;
export const TITLE_MAX = 150;
export const DESCRIPTION_MIN = 20;
export const DESCRIPTION_MAX = 3000;
/** publication_price es NUMERIC(14,2). */
export const PRICE_MAX = 999_999_999_999;

const priceFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 2,
});

/**
 * Convierte lo que escribe el usuario en un número. Acepta «4500000», «4,500,000»,
 * «$4,500,000.50» o «4 500 000 MXN».
 * @returns {number|null} null si está vacío; NaN si no es un número.
 */
export function parsePriceInput(text) {
  const raw = String(text ?? '').trim();
  if (raw === '') return null;
  const cleaned = raw.replace(/mxn/i, '').replace(/[$\s]/g, '');
  // Comas solo como separador de miles (grupos de tres dígitos).
  if (!/^-?\d{1,3}(,\d{3})*(\.\d+)?$|^-?\d+(\.\d+)?$/.test(cleaned)) return Number.NaN;
  return Number(cleaned.replace(/,/g, ''));
}

/** «$4,500,000.00» para mostrar cómo quedará el precio, o null si no es válido. */
export function formatPricePreview(text) {
  const price = parsePriceInput(text);
  return price !== null && Number.isFinite(price) && price > 0
    ? priceFormatter.format(price)
    : null;
}

export function titleError(value) {
  const title = String(value ?? '').trim();
  if (!title) return 'El título es obligatorio.';
  if (title.length < TITLE_MIN) return `El título debe tener al menos ${TITLE_MIN} caracteres.`;
  if (title.length > TITLE_MAX) return `El título no puede superar los ${TITLE_MAX} caracteres.`;
  if (!/\p{L}/u.test(title)) {
    return 'El título debe describir la propiedad con palabras, no solo números o símbolos.';
  }
  return '';
}

export function descriptionError(value) {
  const description = String(value ?? '').trim();
  if (!description) return '';
  if (description.length < DESCRIPTION_MIN) {
    return `Escribe al menos ${DESCRIPTION_MIN} caracteres en la descripción o déjala vacía.`;
  }
  if (description.length > DESCRIPTION_MAX) {
    return `La descripción no puede superar los ${DESCRIPTION_MAX} caracteres.`;
  }
  return '';
}

export function priceError(value) {
  const price = parsePriceInput(value);
  if (price === null) return '';
  if (Number.isNaN(price)) {
    return 'Escribe el precio solo con números, por ejemplo 4500000 o 4,500,000.';
  }
  if (price < 0) return 'El precio no puede ser negativo.';
  if (price === 0) return 'El precio debe ser mayor a 0. Déjalo vacío si aún no lo defines.';
  if (price > PRICE_MAX) return `El precio no puede superar $${PRICE_MAX.toLocaleString('en-US')}.`;
  if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) {
    return 'El precio admite como máximo dos decimales.';
  }
  return '';
}

export function propertyTypeError(value, types) {
  if (value === '' || value === null || value === undefined)
    return 'Selecciona un tipo de propiedad.';
  return types.some((type) => String(type.id) === String(value))
    ? ''
    : 'El tipo de propiedad seleccionado no es válido.';
}
