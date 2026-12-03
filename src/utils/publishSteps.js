import {
  buildPropertyDimensionsPath,
  buildPropertyEditPath,
  buildPropertyEstimationPath,
  buildPropertyLocationPath,
  buildPropertyServicesPath,
} from '@/utils/constants';

/** Secciones de la ficha en el orden en que conviene llenarlas. */
export const PUBLISH_STEPS = [
  { id: 'general', label: 'Datos generales', path: buildPropertyEditPath },
  { id: 'dimensions', label: 'Dimensiones', path: buildPropertyDimensionsPath },
  { id: 'services', label: 'Servicios', path: buildPropertyServicesPath },
  { id: 'location', label: 'Ubicación', path: buildPropertyLocationPath },
  { id: 'estimation', label: 'Precio', path: buildPropertyEstimationPath },
];

/** Paso que sigue a `current` (o `undefined` si es el último). */
export function nextPublishStep(current) {
  const index = PUBLISH_STEPS.findIndex((step) => step.id === current);
  return index === -1 ? undefined : PUBLISH_STEPS[index + 1];
}
