import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '@/api';
import PropertyPreviewPage from '@/pages/PropertyPreview/PropertyPreviewPage';
import { renderWithAuth } from './renderWithAuth';

vi.mock('@/api', async (importOriginal) => ({
  ...(await importOriginal()),
  getOwnPropertyPreview: vi.fn(),
}));

const PROPERTY = {
  id: '7',
  title: 'Casa con terraza en Versalles',
  status: 'draft',
  description: 'Casa de dos plantas con terraza.',
  propertyType: { id: 2, name: 'Casa' },
  publicationPrice: 5450000,
  photos: [],
  dimensions: { landArea: 240 },
  hasConstruction: true,
  construction: { builtArea: 185, bedrooms: 3, bathrooms: 2 },
  services: [],
  location: null,
  nearbyPlaces: [],
};

function renderPage() {
  return renderWithAuth(
    [
      { path: '/mis-propiedades/:id/vista-previa', element: <PropertyPreviewPage /> },
      { path: '/mis-propiedades', element: <p>Mis propiedades</p> },
    ],
    {
      initialEntries: ['/mis-propiedades/7/vista-previa'],
      session: { token: 't', user: { name: 'Ana' } },
    },
  );
}

beforeEach(() => {
  api.getOwnPropertyPreview.mockReset();
});

describe('Vista previa de una propiedad propia', () => {
  it('muestra la ficha como la verían los compradores, con su estado', async () => {
    api.getOwnPropertyPreview.mockResolvedValue({ property: PROPERTY, notes: {} });
    renderPage();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Casa con terraza en Versalles' }),
    ).toBeInTheDocument();
    expect(api.getOwnPropertyPreview).toHaveBeenCalledWith('7');
    expect(screen.getByText('Vista previa de tu publicación')).toBeInTheDocument();
    expect(screen.getByText(/Es un borrador/)).toBeInTheDocument();
    expect(screen.getByText('de terreno')).toBeInTheDocument();
    expect(screen.getAllByText('240 m²').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Contactar vendedor' })).toBeDisabled();
    expect(screen.getByRole('link', { name: /Volver a Mis propiedades/ })).toHaveAttribute(
      'href',
      '/mis-propiedades',
    );
  });

  it('si la propiedad es de otro usuario lo dice sin botón de reintentar', async () => {
    api.getOwnPropertyPreview.mockRejectedValue(
      Object.assign(new Error('Solo puedes ver la vista previa de tus propias propiedades.'), {
        status: 403,
      }),
    );
    renderPage();

    expect(await screen.findByText('Esta propiedad no es tuya')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reintentar/i })).not.toBeInTheDocument();
  });
});
