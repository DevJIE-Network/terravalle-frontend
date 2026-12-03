import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '@/api';
import ContactReminder from '@/components/property/ContactReminder';

vi.mock('@/api', async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, userService: { getMyProfile: vi.fn() } };
});

function renderReminder() {
  return render(
    <MemoryRouter>
      <ContactReminder />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  api.userService.getMyProfile.mockReset();
});

describe('aviso de datos de contacto del vendedor', () => {
  it('sin teléfono ni correo de contacto, invita a agregarlos', async () => {
    api.userService.getMyProfile.mockResolvedValue({ phone: null, contactEmail: '  ' });
    renderReminder();
    expect(
      await screen.findByText('Los compradores aún no pueden contactarte'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Agregar datos de contacto' })).toHaveAttribute(
      'href',
      '/perfil',
    );
  });

  it('con teléfono no muestra nada', async () => {
    api.userService.getMyProfile.mockResolvedValue({ phone: '7731234567', contactEmail: null });
    renderReminder();
    await Promise.resolve();
    expect(screen.queryByText('Los compradores aún no pueden contactarte')).not.toBeInTheDocument();
  });

  it('si el perfil no se puede consultar, no estorba', async () => {
    api.userService.getMyProfile.mockRejectedValue(new Error('sin red'));
    renderReminder();
    await Promise.resolve();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
