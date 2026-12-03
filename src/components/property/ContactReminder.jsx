import { useEffect, useState } from 'react';
import { userService } from '@/api';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { ROUTES } from '@/utils/constants';

/**
 * Aviso para el vendedor que aún no tiene teléfono ni correo de contacto en su perfil:
 * sin ellos, los compradores no pueden contactarlo desde la ficha. Si el perfil no se puede
 * consultar, no se muestra nada (no estorba).
 */
export default function ContactReminder() {
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => userService.getMyProfile())
      .then((profile) => {
        if (!active || !profile) return;
        setMissing(!profile.phone?.trim() && !profile.contactEmail?.trim());
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!missing) return null;

  return (
    <Alert variant="warning" title="Los compradores aún no pueden contactarte">
      <p>
        Agrega un teléfono o un correo de contacto en tu perfil. Se muestra en «Contactar vendedor»
        de tus propiedades publicadas.
      </p>
      <Button to={ROUTES.PROFILE} variant="secondary" size="sm" className="mt-3">
        Agregar datos de contacto
      </Button>
    </Alert>
  );
}
