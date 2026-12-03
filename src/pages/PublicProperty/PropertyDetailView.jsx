import { Link } from 'react-router-dom';
import { formatDate, formatPrice } from '@/utils/helpers';
import { galleryPhotos } from '@/utils/propertyDetail';
import { getPublicPropertyType, summarizePropertyLocation } from '@/utils/publicProperties';
import PropertyGallery from './PropertyGallery';
import {
  DetailSection,
  FeaturesSection,
  KeyFacts,
  LocationSection,
  ServicesSection,
} from './PropertySections';

/** Precio del vendedor y, aparte y rotulada como orientativa, la estimación de IA. */
function PriceCard({ property, notes }) {
  const { publicationPrice, estimate } = property;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-ink-muted text-sm">Precio de venta</p>
        <p className="font-display text-ink mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
          {publicationPrice === null || publicationPrice === undefined
            ? 'Precio a consultar'
            : `${formatPrice(publicationPrice)} MXN`}
        </p>
        <p className="text-ink-muted mt-1 text-xs">
          {notes.publicationPrice ?? 'Precio vigente definido por el vendedor.'}
        </p>
      </div>

      {estimate && (
        <aside
          aria-label="Estimación orientativa con IA"
          className="border-sage-300 bg-sage-50 rounded-2xl border border-dashed p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sage-900 text-sm font-semibold">Estimación con IA</p>
            <span className="bg-sage-200 text-sage-900 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Orientativa
            </span>
          </div>
          <p className="text-sage-900 font-display mt-2 text-lg font-semibold">
            {formatPrice(estimate.estimatedMin)} – {formatPrice(estimate.estimatedMax)}
          </p>
          <p className="text-sage-900/80 mt-2 text-xs leading-relaxed">
            {notes.estimate ??
              'Estimación orientativa generada con IA. No es el precio de venta ni un avalúo oficial.'}
            {estimate.generatedAt && ` Calculada el ${formatDate(estimate.generatedAt)}.`}
          </p>
        </aside>
      )}
    </div>
  );
}

/**
 * Contenido de la ficha de una propiedad. Lo usan la ficha pública y la vista previa del
 * vendedor, para que ambas se vean exactamente igual.
 *
 * @param {object} props
 * @param {object} props.property Ficha como la devuelve la API.
 * @param {object} props.notes Textos del backend (precio, estimación, distancias).
 * @param {boolean} props.online Sin conexión no se muestra el mapa.
 * @param {{ to: string, label: string }} props.backLink
 * @param {import('react').ReactNode} [props.notice] Aviso sobre el encabezado.
 * @param {import('react').ReactNode} [props.actions] Botones de la tarjeta de precio.
 */
export default function PropertyDetailView({ property, notes, online, backLink, notice, actions }) {
  const photos = galleryPhotos(property.photos);

  return (
    <article className="flex flex-col gap-8">
      {notice}
      <header className="flex flex-col gap-4">
        <Link
          to={backLink.to}
          className="text-primary-700 w-fit text-sm font-semibold hover:underline"
        >
          ← {backLink.label}
        </Link>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-earth-50 text-earth-800 rounded-full px-3 py-1 text-xs font-semibold">
              {getPublicPropertyType(property.propertyType)}
            </span>
            <span className="text-ink-muted text-sm">
              {summarizePropertyLocation(property.location)}
            </span>
          </div>
          <h1 className="text-ink text-3xl leading-tight sm:text-4xl">{property.title}</h1>
        </div>
        <KeyFacts property={property} />
      </header>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <PropertyGallery photos={photos} title={property.title} />

          {property.description && (
            <DetailSection id="ficha-descripcion" title="Descripción">
              <p className="text-ink max-w-prose leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </DetailSection>
          )}

          <FeaturesSection property={property} />
          <ServicesSection services={property.services} />
          <LocationSection property={property} distanceNote={notes.nearbyPlaces} showMap={online} />
        </div>

        <aside className="flex flex-col gap-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <PriceCard property={property} notes={notes} />
          {actions}
          {property.publishedAt && (
            <p className="text-ink-muted border-t border-stone-100 pt-4 text-xs">
              Publicada el {formatDate(property.publishedAt)}
            </p>
          )}
        </aside>
      </div>
    </article>
  );
}
