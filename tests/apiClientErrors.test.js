import { afterEach, describe, expect, it } from 'vitest';
import client, { fieldErrorsFrom } from '@/api/client';

const original = client.defaults.adapter;

/** Simula una respuesta de error del backend. */
function respondWith(status, data, config = {}) {
  client.defaults.adapter = async (request) => {
    const error = new Error(`Request failed with status code ${status}`);
    error.response = { status, data, headers: {}, config: request };
    error.config = { ...request, ...config };
    throw error;
  };
}

afterEach(() => {
  client.defaults.adapter = original;
});

describe('client · errores claros para el usuario', () => {
  it('un 400 muestra el mensaje del backend y sus errores por campo', async () => {
    respondWith(400, {
      message: 'Los datos de la propiedad no son válidos.',
      errors: [{ field: 'title', message: 'El título es obligatorio.' }],
    });

    const error = await client.post('/properties', {}).catch((caught) => caught);

    expect(error.status).toBe(400);
    expect(error.message).toBe(
      'Los datos de la propiedad no son válidos. Revisa los campos marcados.',
    );
    expect(error.fieldErrors).toEqual([{ field: 'title', message: 'El título es obligatorio.' }]);
  });

  it('un 400 sin campos usa el mensaje específico (p. ej. una foto HEIC)', async () => {
    respondWith(400, { message: 'La foto «IMG_1.HEIC» está en formato HEIC (iPhone).' });
    const error = await client.post('/properties/7/photos', {}).catch((caught) => caught);
    expect(error.message).toBe('La foto «IMG_1.HEIC» está en formato HEIC (iPhone).');
    expect(error.fieldErrors).toEqual([]);
  });

  it('sin mensaje del backend usa el texto genérico; un 500 nunca muestra detalles internos', async () => {
    respondWith(400, null);
    expect((await client.get('/x').catch((caught) => caught)).message).toMatch(
      /Los datos enviados no son válidos/,
    );
    respondWith(500, { message: 'relation "properties" does not exist' });
    expect((await client.get('/x').catch((caught) => caught)).message).toMatch(
      /problema en el servidor/,
    );
  });

  it('fieldErrorsFrom acepta «errors», «details» o una lista', () => {
    expect(fieldErrorsFrom({ details: [{ field: 'a', message: 'x' }] })).toEqual([
      { field: 'a', message: 'x' },
    ]);
    expect(fieldErrorsFrom([{ message: 'y' }])).toEqual([{ field: '', message: 'y' }]);
    expect(fieldErrorsFrom({ message: 'z' })).toEqual([]);
  });
});
