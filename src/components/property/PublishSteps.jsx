import { NavLink } from 'react-router-dom';
import Button from '@/components/ui/Button';
import {
  buildPropertyDimensionsPath,
  buildPropertyEditPath,
  buildPropertyEstimationPath,
  buildPropertyLocationPath,
  buildPropertyPreviewPath,
  buildPropertyServicesPath,
} from '@/utils/constants';
import { cn } from '@/utils/helpers';

/** Secciones de la ficha en el orden en que conviene llenarlas. */
const PUBLISH_STEPS = [
  { id: 'general', label: 'Datos generales', path: buildPropertyEditPath },
  { id: 'dimensions', label: 'Dimensiones', path: buildPropertyDimensionsPath },
  { id: 'services', label: 'Servicios', path: buildPropertyServicesPath },
  { id: 'location', label: 'Ubicación', path: buildPropertyLocationPath },
  { id: 'estimation', label: 'Precio', path: buildPropertyEstimationPath },
];

/**
 * Barra de pasos de la publicación: muestra en qué sección está el vendedor y permite saltar
 * a cualquiera. Con `propertyId` incluye la vista previa y el botón «Siguiente».
 *
 * @param {object} props
 * @param {'general'|'dimensions'|'services'|'location'|'estimation'} props.current
 * @param {string|number} [props.propertyId] Sin id (alta nueva) los pasos no son enlaces.
 */
export default function PublishSteps({ current, propertyId }) {
  const currentIndex = PUBLISH_STEPS.findIndex((step) => step.id === current);
  const next = PUBLISH_STEPS[currentIndex + 1];
  const hasId = propertyId !== undefined && propertyId !== null && propertyId !== '';

  return (
    <nav
      aria-label="Secciones de la publicación"
      className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <ol className="flex flex-wrap items-center gap-1 text-sm">
        {PUBLISH_STEPS.map((step, index) => {
          const isCurrent = step.id === current;
          const content = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  'font-display flex size-5 items-center justify-center rounded-full text-[0.7rem] font-semibold',
                  isCurrent ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-600',
                )}
              >
                {index + 1}
              </span>
              {step.label}
            </>
          );
          const classes = cn(
            'flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition-colors',
            isCurrent
              ? 'bg-primary-600 text-white'
              : 'text-ink-muted hover:text-primary-800 hover:bg-white',
          );
          return (
            <li key={step.id}>
              {hasId && !isCurrent ? (
                <NavLink to={step.path(propertyId)} className={classes}>
                  {content}
                </NavLink>
              ) : (
                <span className={classes} aria-current={isCurrent ? 'step' : undefined}>
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {hasId && (
        <div className="flex shrink-0 gap-2">
          <Button to={buildPropertyPreviewPath(propertyId)} variant="ghost" size="sm">
            Vista previa
          </Button>
          {next && (
            <Button to={next.path(propertyId)} variant="secondary" size="sm">
              Siguiente: {next.label}
            </Button>
          )}
        </div>
      )}
    </nav>
  );
}
