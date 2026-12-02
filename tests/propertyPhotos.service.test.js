import { afterEach, describe, expect, it } from 'vitest';
import client from '@/api/client';
import { uploadPropertyPhotos } from '@/api/property.service';

const originalAdapter = client.defaults.adapter;

afterEach(() => {
  client.defaults.adapter = originalAdapter;
});

describe('uploadPropertyPhotos', () => {
  it('envía las fotos como multipart/form-data y no como JSON', async () => {
    let sent;
    client.defaults.adapter = async (config) => {
      sent = config;
      return { data: { photos: [] }, status: 201, statusText: 'Created', headers: {}, config };
    };
    const file = new File(['imagen'], 'foto.jpg', { type: 'image/jpeg' });

    await uploadPropertyPhotos('7', [{ file, isPrimary: true }]);

    expect(sent.url).toBe('/properties/7/photos');
    expect(sent.data).toBeInstanceOf(FormData);
    expect(sent.data.getAll('photos')).toHaveLength(1);
    expect(sent.data.get('primaryIndex')).toBe('0');
    expect(String(sent.headers['Content-Type'] ?? '')).not.toContain('application/json');
  });
});
