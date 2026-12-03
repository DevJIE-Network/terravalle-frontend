import { useEffect, useRef } from 'react';
import Button from '@/components/ui/Button';
import { ROUTES, buildPropertyPreviewPath } from '@/utils/constants';
import { nextPublishStep } from '@/utils/publishSteps';

/**
 * Confirmación de guardado de una sección de la publicación, con el siguiente paso a la mano.
 * Aparece junto a los botones del formulario (donde está el usuario) y se desplaza a la vista,
 * para que después de guardar nunca se quede sin saber qué hacer.
 *
 * @param {object} props
 * @param {string} props.message Qué se guardó.
 * @param {'general'|'dimensions'|'services'|'location'|'estimation'} props.current Sección actual.
 * @param {string|number} props.propertyId
 * @param {string[]} [props.warnings] Avisos que no impidieron guardar.
 */
export default function StepSaved({ message, current, propertyId, warnings = [] }) {
  const ref = useRef(null);
  const next = nextPublishStep(current);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView?.({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    node.focus({ preventScroll: true });
  }, [message]);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className="border-primary-200 bg-primary-50 text-primary-900 flex flex-col gap-4 rounded-2xl border p-5 outline-none"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="bg-primary-600 flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
        >
          ✓
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{message}</p>
          {warnings.length > 0 && (
            <div className="text-earth-900 mt-2 text-sm">
              <p>Antes de continuar, revisa (no es obligatorio):</p>
              <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 break-words">
                {warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {next ? (
          <>
            <Button to={buildPropertyPreviewPath(propertyId)} variant="secondary">
              Ver vista previa
            </Button>
            <Button to={next.path(propertyId)}>Continuar: {next.label}</Button>
          </>
        ) : (
          <>
            <Button to={ROUTES.MY_PROPERTIES} variant="secondary">
              Ir a mis propiedades
            </Button>
            <Button to={buildPropertyPreviewPath(propertyId)}>Ver vista previa</Button>
          </>
        )}
      </div>
    </div>
  );
}
