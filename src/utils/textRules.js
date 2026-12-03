/*
 * Reglas de texto (las mismas que aplica la API en src/schemas/text-rules.js del backend):
 * cada función devuelve el primer problema del campo, o '' si está bien.
 */

const LETTER = /\p{L}/u;
const DIGIT = /\d/;
const countLetters = (value) => (value.match(/\p{L}/gu) ?? []).length;
export const collapseSpaces = (value) =>
  String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();

const PERSON_NAME = /^\p{L}[\p{L}\p{M} '’.-]*$/u;
const PLACE_NAME = /^\p{L}[\p{L}\p{M} '’.,()-]*$/u;
const ADDRESS_TEXT = /^[\p{L}\p{M}\d '’.,#°º/()-]+$/u;
const HOUSE_NUMBER = /^(?:s\/?n|[\p{L}\d]+(?:[ -][\p{L}\d]+)*)$/iu;
const NO_NUMBER = /^s\/?n$/i;
const POSTAL_CODE = /^\d{5}$/;
const FORBIDDEN_MARKUP = /[<>{}[\]\\^`|~]/;

function firstFailure(checks) {
  const failed = checks.find(([ok]) => !ok);
  return failed ? failed[1] : '';
}

export const NAME_MAX_LENGTH = 100;

/** Nombre de persona: letras (con acentos y ñ), espacios, apóstrofo, punto y guion. */
export function personNameError(raw) {
  const value = collapseSpaces(raw);
  if (!value) return 'El nombre es obligatorio.';
  return firstFailure([
    [value.length >= 2, 'El nombre debe tener al menos 2 caracteres.'],
    [
      value.length <= NAME_MAX_LENGTH,
      `El nombre no puede superar los ${NAME_MAX_LENGTH} caracteres.`,
    ],
    [
      PERSON_NAME.test(value),
      'El nombre solo puede tener letras, espacios, apóstrofo, punto y guion (sin números ni símbolos).',
    ],
    [countLetters(value) >= 2, 'El nombre debe tener al menos 2 letras.'],
  ]);
}

export const PASSWORD_HINT = 'Mínimo 8 caracteres, con al menos una letra y un número.';

export function passwordError(value) {
  if (!value) return 'La contraseña es obligatoria.';
  return firstFailure([
    [value.length >= 8, 'La contraseña debe tener al menos 8 caracteres.'],
    [
      new TextEncoder().encode(value).length <= 72,
      'La contraseña no puede superar los 72 caracteres.',
    ],
    [
      LETTER.test(value) && DIGIT.test(value),
      'La contraseña debe incluir al menos una letra y un número.',
    ],
  ]);
}

/** Municipio, estado o país: letras y puntuación, sin números. Vacío = sin error. */
export function placeNameError(label, raw, max = 120) {
  const value = collapseSpaces(raw);
  if (!value) return '';
  return firstFailure([
    [value.length <= max, `${label} no puede superar los ${max} caracteres.`],
    [
      PLACE_NAME.test(value),
      `${label} solo puede tener letras, espacios y puntuación (sin números).`,
    ],
    [countLetters(value) >= 2, `${label} debe tener al menos 2 letras.`],
  ]);
}

/** Calle o colonia: admite números de dirección, pero debe tener letras. Vacío = sin error. */
export function addressTextError(label, raw, max) {
  const value = collapseSpaces(raw);
  if (!value) return '';
  return firstFailure([
    [value.length <= max, `${label} no puede superar los ${max} caracteres.`],
    [ADDRESS_TEXT.test(value), `${label} tiene caracteres no permitidos.`],
    [LETTER.test(value), `${label} debe incluir letras.`],
  ]);
}

/** Número exterior o interior: «245», «12-B», «Depto 3» o «S/N». Vacío = sin error. */
export function houseNumberError(label, raw, { requireDigit }) {
  const value = collapseSpaces(raw);
  if (!value) return '';
  return firstFailure([
    [value.length <= 20, `${label} no puede superar los 20 caracteres.`],
    [HOUSE_NUMBER.test(value), `${label} solo puede tener números, letras y guion, o «S/N».`],
    [
      !requireDigit || DIGIT.test(value) || NO_NUMBER.test(value),
      `${label} debe incluir un número, o escribe «S/N».`,
    ],
  ]);
}

export function postalCodeError(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return '';
  return POSTAL_CODE.test(value) ? '' : 'El código postal debe tener exactamente 5 dígitos.';
}

/** Nombre libre (lugar cercano, dirección completa): con letras y sin caracteres de código. */
export function freeNameError(label, raw, { min = 2, max, required = true }) {
  const value = collapseSpaces(raw);
  if (!value) return required ? `${label} es obligatorio.` : '';
  return firstFailure([
    [value.length >= min, `${label} es obligatorio.`],
    [value.length <= max, `${label} no puede superar los ${max} caracteres.`],
    [LETTER.test(value), `${label} debe incluir letras.`],
    [!FORBIDDEN_MARKUP.test(value), `${label} tiene caracteres no permitidos.`],
  ]);
}
