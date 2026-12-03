import { describe, expect, it } from 'vitest';
import {
  coordinateChars,
  decimalOnly,
  digitsOnly,
  personNameChars,
  phoneChars,
  placeNameChars,
  priceChars,
} from '@/utils/inputFilters';
import { validateLocationForm, validateNearbyPlaceForm } from '@/utils/propertyLocation';
import {
  addressTextError,
  freeNameError,
  houseNumberError,
  passwordError,
  personNameError,
  placeNameError,
  postalCodeError,
} from '@/utils/textRules';

describe('filtros al escribir', () => {
  it('solo dejan pasar los caracteres de cada campo', () => {
    expect(digitsOnly('4a2-8 0x0')).toBe('42800');
    expect(digitsOnly('4280099', 5)).toBe('42800');
    expect(decimalOnly('-12,5.3a')).toBe('12.53');
    expect(coordinateChars('20.65, -105.22 abc')).toBe('20.65, -105.22 ');
    expect(phoneChars('+52 (773) 123-ABC')).toBe('+52 773 123-');
    expect(priceChars('$1,850,000.50 MXN')).toBe('$1,850,000.50 ');
    expect(personNameChars("José_O'Neil 3ro!")).toBe("JoséO'Neil ro");
    expect(placeNameChars('Tula 2 de Allende')).toBe('Tula  de Allende');
  });
});

describe('reglas de texto (las mismas que la API)', () => {
  it('nombre de persona', () => {
    for (const ok of ['María José', "Joel O'Neil", 'Ma. Ruiz-Peña', '  Isai   Axel ']) {
      expect(personNameError(ok)).toBe('');
    }
    expect(personNameError('')).toBe('El nombre es obligatorio.');
    expect(personNameError('Juan123')).toMatch(/solo puede tener letras/);
    expect(personNameError('-Ana')).toMatch(/solo puede tener letras/);
    expect(personNameError('A.')).toBe('El nombre debe tener al menos 2 letras.');
    expect(personNameError('A'.repeat(101))).toMatch(/100 caracteres/);
  });

  it('contraseña con letra y número', () => {
    expect(passwordError('Terra2026')).toBe('');
    expect(passwordError('abcdefgh')).toBe(
      'La contraseña debe incluir al menos una letra y un número.',
    );
    expect(passwordError('12345678')).toBe(
      'La contraseña debe incluir al menos una letra y un número.',
    );
    expect(passwordError('a1')).toMatch(/8 caracteres/);
  });

  it('código postal, municipio, calle y números de casa', () => {
    expect(postalCodeError('42800')).toBe('');
    expect(postalCodeError('4280')).toBe('El código postal debe tener exactamente 5 dígitos.');
    expect(placeNameError('El municipio', 'Tula 2')).toMatch(/sin números/);
    expect(placeNameError('El estado', 'San Luis Potosí')).toBe('');
    expect(addressTextError('La calle', 'Av. 5 de Mayo #12', 150)).toBe('');
    expect(addressTextError('La calle', '12345', 150)).toBe('La calle debe incluir letras.');
    expect(houseNumberError('El número exterior', 'S/N', { requireDigit: true })).toBe('');
    expect(houseNumberError('El número exterior', 'Casa', { requireDigit: true })).toMatch(
      /debe incluir un número/,
    );
    expect(houseNumberError('El número interior', 'Depto A', { requireDigit: false })).toBe('');
    expect(freeNameError('El nombre', '<b>Hola</b>', { max: 150 })).toMatch(/no permitidos/);
  });

  it('el formulario de ubicación marca cada campo con su regla', () => {
    const errors = validateLocationForm({
      street: '999',
      exteriorNumber: '12#',
      municipality: 'Tula 2',
      state: 'Hidalgo',
      postalCode: '428',
      country: '',
    });
    expect(errors.street).toBe('La calle debe incluir letras.');
    expect(errors.exteriorNumber).toMatch(/solo puede tener/);
    expect(errors.municipality).toMatch(/sin números/);
    expect(errors.postalCode).toBe('El código postal debe tener exactamente 5 dígitos.');
    expect(errors.state).toBeUndefined();
  });

  it('el lugar cercano necesita un nombre con letras', () => {
    expect(validateNearbyPlaceForm({ categoryId: 1, name: '123' }).name).toBe(
      'El nombre debe incluir letras.',
    );
    expect(validateNearbyPlaceForm({ categoryId: 1, name: 'OXXO 24/7' }).name).toBeUndefined();
  });
});
