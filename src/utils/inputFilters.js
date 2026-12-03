/*
 * Filtros que se aplican mientras el usuario escribe, para que cada campo solo acepte los
 * caracteres que le corresponden (p. ej. no se pueden teclear letras en una superficie).
 * La validación al guardar sigue revisando formato, rangos y coherencia.
 */

/** Solo dígitos (cantidades enteras, código postal, distancia). */
export const digitsOnly = (value, maxLength) => {
  const digits = String(value ?? '').replace(/\D/g, '');
  return maxLength ? digits.slice(0, maxLength) : digits;
};

/** Número con decimales: dígitos y un solo punto (la coma se toma como punto decimal). */
export const decimalOnly = (value) => {
  const cleaned = String(value ?? '')
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '');
  const dot = cleaned.indexOf('.');
  return dot === -1
    ? cleaned
    : cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, '');
};

/** Coordenadas: signo, dígitos, punto; coma y espacio para pegar «lat, lng». */
export const coordinateChars = (value) => String(value ?? '').replace(/[^\d.,\s-]/g, '');

/** Teléfono: dígitos, espacios, guiones y +. */
export const phoneChars = (value) => String(value ?? '').replace(/[^\d\s+-]/g, '');

/** Precio: dígitos, comas, punto y $ (se interpretan al guardar). */
export const priceChars = (value) => String(value ?? '').replace(/[^\d.,$\s]/g, '');

/** Nombre de persona: letras, espacios, apóstrofo, punto y guion (sin números). */
export const personNameChars = (value) => String(value ?? '').replace(/[^\p{L}\p{M} '’.-]/gu, '');

/** Municipio, estado o país: letras y puntuación básica (sin números). */
export const placeNameChars = (value) => String(value ?? '').replace(/[^\p{L}\p{M} '’.,()-]/gu, '');
