import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getOwnPropertyPreview } from '@/api';
import { Button, ErrorState } from '@/components/ui';
import { useOnlineStatus } from '@/hooks';
import ContactReminder from '@/components/property/ContactReminder';
import StatusBadge from '@/pages/MyProperties/StatusBadge';
import PropertyDetailView from '@/pages/PublicProperty/PropertyDetailView';
import { buildPropertyEditPath, ROUTES } from '@/utils/constants';

const NOT_VISIBLE = {
  draft: 'Es un borrador: los compradores todavía no la ven en el catálogo.',
  inactive: 'Está desactivada: los compradores no la ven hasta que la actives.',
  withdrawn: 'Está retirada: ya no se muestra a los compradores.',
};

/** Aviso fijo de que es una vista previa, con el estado de la publicación. */
function PreviewBanner({ property }) {
  const hidden = NOT_VISIBLE[property.status];
  return (
    <div
      role="status"
      className="border-primary-200 bg-primary-50 text-primary-900 flex flex-col gap-3 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col gap-1">
        <p className="font-display flex flex-wrap items-center gap-2 font-semibold">
          Vista previa de tu publicación
          <StatusBadge status={property.status} />
        </p>
        <p className="text-sm">{hidden ?? 'Así la ven los compradores en este momento.'}</p>
      </div>
      {property.status !== 'withdrawn' && (
        <Button to={buildPropertyEditPath(property.id)} variant="secondary" size="sm">
          Editar publicación
        </Button>
      )}
    </div>
  );
}

/** En la vista previa los botones del comprador se muestran, pero no hacen nada. */
function PreviewActions() {
  return (
    <div className="flex flex-col gap-3">
      <Button size="lg" fullWidth disabled>
        Contactar vendedor
      </Button>
      <Button variant="secondary" size="lg" fullWidth disabled>
        Guardar en favoritos
      </Button>
      <p className="text-ink-muted text-xs">
        Los compradores usan estos botones para contactarte o guardar tu propiedad.
      </p>
    </div>
  );
}

/**
 * Vista previa para el vendedor: su propiedad con el mismo diseño de la ficha pública,
 * sin importar si es borrador, está activa o inactiva.
 */
export default function PropertyPreviewPage() {
  const { id } = useParams();
  const online = useOnlineStatus();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getOwnPropertyPreview(id)
      .then((data) => active && setState({ status: 'ready', data, error: null }))
      .catch((error) => active && setState({ status: 'error', data: null, error }));
    return () => {
      active = false;
    };
  }, [id, attempt]);

  if (state.status === 'loading') {
    return (
      <p role="status" className="text-ink-muted py-16 text-center">
        Cargando la vista previa...
      </p>
    );
  }

  if (state.status === 'error') {
    const forbidden = state.error.status === 403;
    const missing = state.error.status === 404;
    return (
      <ErrorState
        title={
          forbidden
            ? 'Esta propiedad no es tuya'
            : missing
              ? 'No encontramos la propiedad'
              : 'No pudimos cargar la vista previa'
        }
        message={state.error.message}
        onRetry={forbidden || missing ? undefined : () => setAttempt((value) => value + 1)}
      />
    );
  }

  const { property, notes } = state.data;
  return (
    <PropertyDetailView
      property={property}
      notes={notes}
      online={online}
      backLink={{ to: ROUTES.MY_PROPERTIES, label: 'Volver a Mis propiedades' }}
      notice={
        <div className="flex flex-col gap-4">
          <PreviewBanner property={property} />
          <ContactReminder />
        </div>
      }
      actions={<PreviewActions />}
    />
  );
}
