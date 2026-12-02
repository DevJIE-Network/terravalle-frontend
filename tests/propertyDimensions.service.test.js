import { describe, expect, it, vi } from 'vitest';
import client from '@/api/client';
import { getPropertyDimensions, savePropertyDimensions } from '@/api/property.service';

describe('property.service · dimensiones', () => {
  it('getPropertyDimensions consulta /properties/:id/characteristics y traduce los campos', async () => {
    const get = vi.spyOn(client, 'get').mockResolvedValue({
      data: {
        characteristics: {
          landArea: 250,
          hasConstruction: true,
          constructionAge: 5,
          generalCondition: 'malo',
        },
      },
    });

    await expect(getPropertyDimensions('7')).resolves.toEqual({
      landArea: 250,
      hasConstruction: true,
      age: 5,
      condition: 'needs_repair',
    });
    expect(get).toHaveBeenCalledWith('/properties/7/characteristics');
  });

  it('getPropertyDimensions devuelve null si aún no hay datos', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: { characteristics: null } });
    await expect(getPropertyDimensions('7')).resolves.toBeNull();
  });

  it('getPropertyDimensions devuelve null ante un 404', async () => {
    vi.spyOn(client, 'get').mockRejectedValue(Object.assign(new Error('x'), { status: 404 }));
    await expect(getPropertyDimensions('7')).resolves.toBeNull();
  });

  it('getPropertyDimensions propaga otros errores', async () => {
    vi.spyOn(client, 'get').mockRejectedValue(
      Object.assign(new Error('Sin permiso'), { status: 403 }),
    );
    await expect(getPropertyDimensions('7')).rejects.toThrow('Sin permiso');
  });

  it('savePropertyDimensions envía PUT con los nombres de la API', async () => {
    const put = vi.spyOn(client, 'put').mockResolvedValue({
      data: {
        message: 'ok',
        characteristics: { landArea: 250, constructionAge: 5, generalCondition: 'excelente' },
      },
    });

    await expect(
      savePropertyDimensions('7', {
        landArea: 250,
        hasConstruction: true,
        age: 5,
        condition: 'excellent',
      }),
    ).resolves.toEqual({
      message: 'ok',
      dimensions: { landArea: 250, age: 5, condition: 'excellent' },
    });
    expect(put).toHaveBeenCalledWith('/properties/7/characteristics', {
      landArea: 250,
      hasConstruction: true,
      constructionAge: 5,
      generalCondition: 'excelente',
    });
  });

  it('savePropertyDimensions sin construcción manda los campos de edificación en null', async () => {
    const put = vi.spyOn(client, 'put').mockResolvedValue({ data: { characteristics: null } });
    await savePropertyDimensions('7', {
      landArea: 250,
      hasConstruction: false,
      age: null,
      condition: null,
    });
    expect(put).toHaveBeenCalledWith('/properties/7/characteristics', {
      landArea: 250,
      hasConstruction: false,
      constructionAge: null,
      generalCondition: null,
    });
  });

  it('savePropertyDimensions renombra los campos de los errores de validación', async () => {
    const error = Object.assign(new Error('inválido'), {
      status: 400,
      details: {
        errors: [
          { field: 'constructionAge', message: 'La antigüedad es obligatoria.' },
          { field: 'landArea', message: 'La superficie es obligatoria.' },
        ],
      },
    });
    vi.spyOn(client, 'put').mockRejectedValue(error);

    await expect(savePropertyDimensions('7', {})).rejects.toBe(error);
    expect(error.details.errors.map((item) => item.field)).toEqual(['age', 'landArea']);
  });
});
