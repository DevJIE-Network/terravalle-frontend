import ServiceIcon from '@/pages/PropertyServices/ServiceIcon';
import {
  addressLines,
  constructionRows,
  dimensionRows,
  formatApproxDistance,
  groupNearbyPlaces,
  hasCoordinates,
  keyFacts,
  mapEmbedUrl,
  mapLinkUrl,
} from '@/utils/propertyDetail';
import { serviceIconName } from '@/utils/propertyServices';

/** Contenedor de cada bloque de la ficha. */
export function DetailSection({ id, title, children, aside }) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="text-ink text-xl sm:text-2xl">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Columna de la ficha técnica: etiqueta a la izquierda, valor a la derecha. */
function SpecList({ title, rows }) {
  return (
    <div className="min-w-0">
      <h3 className="text-primary-800 border-primary-600 mb-1 border-b-2 pb-2 text-sm font-semibold">
        {title}
      </h3>
      <dl aria-label={title}>
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-4 border-b border-stone-200 py-2.5 last:border-b-0"
          >
            <dt className="text-ink-muted text-sm">{row.label}</dt>
            <dd className="text-ink text-right text-sm font-semibold tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Datos clave bajo el título (superficies, recámaras, baños, estacionamientos).
 * Solo aparecen los que el vendedor capturó.
 */
export function KeyFacts({ property }) {
  const facts = keyFacts(property);
  if (facts.length === 0) return null;
  return (
    <dl
      aria-label="Datos principales"
      className="flex flex-wrap gap-x-6 gap-y-3 border-y border-stone-300 py-4"
    >
      {facts.map((fact) => (
        <div key={fact.label} className="flex flex-col">
          <dd className="font-display text-ink order-1 text-xl font-semibold tabular-nums sm:text-2xl">
            {fact.value}
          </dd>
          <dt className="text-ink-muted order-2 text-xs">{fact.label}</dt>
        </div>
      ))}
    </dl>
  );
}

/** Terreno y construcción como ficha técnica. Si no hay ningún dato, no se muestra. */
export function FeaturesSection({ property }) {
  const land = dimensionRows(property.dimensions);
  const built = constructionRows(property.construction);
  if (land.length === 0 && built.length === 0) return null;

  return (
    <DetailSection id="ficha-caracteristicas" title="Características">
      <div className="grid gap-8 sm:grid-cols-2">
        {land.length > 0 && <SpecList title="Terreno" rows={land} />}
        {built.length > 0 && <SpecList title="Construcción" rows={built} />}
        {land.length > 0 && !property.hasConstruction && (
          <p className="text-ink-muted text-sm sm:pt-9">
            Terreno sin construcción: listo para tu proyecto.
          </p>
        )}
      </div>
    </DetailSection>
  );
}

export function ServicesSection({ services }) {
  if (!services?.length) return null;
  return (
    <DetailSection id="ficha-servicios" title="Servicios disponibles">
      <ul
        className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Servicios disponibles"
      >
        {services.map((service) => (
          <li key={service.id} className="text-ink flex items-center gap-3 text-sm font-medium">
            <span className="bg-primary-50 text-primary-700 flex size-9 shrink-0 items-center justify-center rounded-xl">
              <ServiceIcon name={serviceIconName(service)} className="size-5" />
            </span>
            {service.name}
          </li>
        ))}
      </ul>
      <p className="text-ink-muted mt-5 text-xs">
        Información declarada por el vendedor; TerraValle no certifica la disponibilidad de los
        servicios.
      </p>
    </DetailSection>
  );
}

/** Ubicación con mapa y entorno con distancias aproximadas. */
export function LocationSection({ property, distanceNote, showMap = true }) {
  const lines = addressLines(property.location);
  const withMap = hasCoordinates(property.location);
  const groups = groupNearbyPlaces(property.nearbyPlaces);
  if (!lines && !withMap && groups.length === 0) return null;

  return (
    <DetailSection id="ficha-ubicacion" title="Ubicación y alrededores">
      <div className="flex flex-col gap-6">
        {lines && (
          <address className="text-ink not-italic">
            {lines.map((line, index) => (
              <span
                key={line}
                className={index === 0 ? 'block font-semibold' : 'text-ink-muted block'}
              >
                {line}
              </span>
            ))}
          </address>
        )}

        {withMap && !showMap && (
          <p className="bg-surface text-ink-muted rounded-2xl border border-dashed border-stone-300 px-4 py-6 text-center text-sm">
            El mapa requiere conexión a Internet.
          </p>
        )}

        {withMap && showMap && (
          <div className="overflow-hidden rounded-2xl border border-stone-200">
            <iframe
              title={`Mapa de la ubicación de ${property.title}`}
              src={mapEmbedUrl(property.location)}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full"
            />
            <p className="bg-surface text-ink-muted flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs">
              <span>© colaboradores de OpenStreetMap</span>
              <a
                href={mapLinkUrl(property.location)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-700 font-semibold hover:underline"
              >
                Abrir mapa completo
              </a>
            </p>
          </div>
        )}

        {groups.length > 0 && (
          <div>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-ink text-base">Lugares cercanos</h3>
              <p className="text-earth-800 bg-earth-50 rounded-full px-3 py-1 text-xs font-semibold">
                {distanceNote || 'Las distancias son aproximadas.'}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {groups.map((group) => (
                <div key={group.category} className="bg-surface rounded-2xl p-4">
                  <h4 className="text-primary-800 font-display mb-2 text-sm font-semibold">
                    {group.category}
                  </h4>
                  <ul className="flex flex-col gap-1.5">
                    {group.items.map((place) => (
                      <li
                        key={place.id}
                        className="flex items-baseline justify-between gap-3 text-sm"
                      >
                        <span className="text-ink min-w-0">{place.name}</span>
                        <span className="text-ink-muted shrink-0 tabular-nums">
                          {formatApproxDistance(place.approximateDistanceM)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DetailSection>
  );
}
