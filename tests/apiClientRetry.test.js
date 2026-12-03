import { afterEach, describe, expect, it } from 'vitest';
import client from '@/api/client';
import { createProperty } from '@/api/property.service';

const original = client.defaults.adapter;

/** Las primeras `failures` peticiones se quedan sin respuesta (tiempo agotado). */
function timeoutThenOk(failures) {
  const calls = [];
  client.defaults.adapter = async (request) => {
    calls.push(request);
    if (calls.length <= failures) {
      const error = new Error('timeout of 15000ms exceeded');
      error.code = 'ECONNABORTED';
      error.config = request;
      throw error;
    }
    return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config: request };
  };
  return calls;
}

afterEach(() => {
  client.defaults.adapter = original;
});

describe('client · servidor lento al iniciar', () => {
  it('una consulta sin respuesta se reintenta una vez con más tiempo', async () => {
    const calls = timeoutThenOk(1);
    const { data } = await client.get('/properties/7');
    expect(data).toEqual({ ok: true });
    expect(calls).toHaveLength(2);
    expect(calls[1].timeout).toBe(30000);
  });

  it('si el reintento también falla, explica que el servidor puede estar iniciando', async () => {
    const calls = timeoutThenOk(5);
    const error = await client.get('/properties/7').catch((caught) => caught);
    expect(calls).toHaveLength(2);
    expect(error.message).toMatch(/puede estar iniciando/);
  });

  it('lo que guarda datos no se repite solo (evita duplicados)', async () => {
    const calls = timeoutThenOk(1);
    const error = await client.post('/properties', {}).catch((caught) => caught);
    expect(calls).toHaveLength(1);
    expect(error.code).toBe('ECONNABORTED');
  });
});

describe('alta de propiedad sin respuesta', () => {
  it('se reintenta una vez (la API no la duplica) y devuelve la propiedad', async () => {
    const calls = timeoutThenOk(1);
    const data = await createProperty({ title: 'Casa', propertyTypeId: 2 });
    expect(data).toEqual({ ok: true });
    expect(calls).toHaveLength(2);
    expect(calls.every((call) => call.method === 'post' && call.timeout === 30000)).toBe(true);
  });

  it('si la API respondió con un error, no se reintenta', async () => {
    const calls = [];
    client.defaults.adapter = async (request) => {
      calls.push(request);
      const error = new Error('Request failed with status code 400');
      error.config = request;
      error.response = {
        status: 400,
        data: { message: 'Datos inválidos' },
        headers: {},
        config: request,
      };
      throw error;
    };
    await expect(createProperty({})).rejects.toThrow('Datos inválidos');
    expect(calls).toHaveLength(1);
  });
});
